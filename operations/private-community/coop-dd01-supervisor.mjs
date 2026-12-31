/** launchd invokes this bounded gate; the existing tick owns discovery and execution. */
import { existsSync, lstatSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { dirname, isAbsolute, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { StateStore, digest } from '../connect-01/ale-001/formation-state.mjs';
import { assertPreparationBudget, countPreparationClaims } from './coop-dd01-tick.mjs';
import { inertUncertain } from './coop46-dispatch-beta.mjs';

const need = (ok, code) => { if (!ok) throw Error(code); };
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export function reserveWakeSignal(store, scope) {
  need([scope.activityId, scope.sourceId, scope.recipientId, scope.receiptId]
    .every(id => uuid.test(id)) && /^[a-z-]{1,64}$/.test(scope.intent) &&
    Number.isSafeInteger(scope.generation) && scope.generation > 0, 'WAKE_SIGNAL_SCOPE');
  const key = digest([scope.activityId, scope.sourceId, scope.recipientId,
    scope.intent, scope.generation]);
  const unlock = store.lease();
  try {
    const state = store.read();
    const prior = state.wakeSignals?.[key];
    if (prior) {
      need(prior.receiptId === scope.receiptId, 'WAKE_SIGNAL_CONFLICT');
      return { key, status: prior.commentId ? 'DELIVERED' : 'RESERVED' };
    }
    store.commit({ ...state, wakeSignals: { ...state.wakeSignals,
      [key]: { sourceId: scope.sourceId, recipientId: scope.recipientId,
        receiptId: scope.receiptId, commentId: null } } }, 'WAKE_SIGNAL_RESERVED');
    return { key, status: 'RESERVED' };
  } finally { unlock(); }
}

export function confirmWakeSignal(store, key, commentId) {
  need(/^[a-f0-9]{64}$/.test(key) && Number.isSafeInteger(commentId) && commentId > 0,
    'WAKE_SIGNAL_RECEIPT');
  const unlock = store.lease();
  try {
    const state = store.read();
    const prior = state.wakeSignals?.[key];
    need(prior, 'WAKE_SIGNAL_NOT_RESERVED');
    if (prior.commentId) {
      need(prior.commentId === commentId, 'WAKE_SIGNAL_CONFLICT');
      return 'DELIVERED';
    }
    store.commit({ ...state, wakeSignals: { ...state.wakeSignals,
      [key]: { ...prior, commentId } } }, 'WAKE_SIGNAL_DELIVERED');
    return 'DELIVERED';
  } finally { unlock(); }
}
function privateJson(path) {
  need(isAbsolute(path), 'SUPERVISOR_PATH');
  const stat = lstatSync(path);
  need(stat.isFile() && !stat.isSymbolicLink() && stat.uid === process.getuid() &&
    !(stat.mode & 0o077) && stat.size <= 16384, 'SUPERVISOR_PRIVATE_FILE');
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function supervisorDecision({ now, daily, budget, state, claimed, executorQualified }) {
  const expiry = Date.parse(daily?.expiresAt);
  if (!Number.isSafeInteger(expiry) || now >= expiry) return 'MANDATE_EXPIRED';
  if (state.paused || state.dailyDispatch?.terminalStatus || state.dailyDispatch?.authorityDenied)
    return 'DORMANT_TERMINAL';
  const source = daily.expectedSourceId;
  if (state.dailyDispatch?.completed?.[source]) return 'DORMANT_COMPLETED';
  const budgetReady = Boolean(budget && budget.exhausted !== true && budget.remaining > 0 &&
    Number.isSafeInteger(budget.remaining));
  const executorReady = executorQualified === true;
  if (claimed || state.dailyDispatch?.active) {
    if (budgetReady && executorReady) return 'READY_RESERVED';
    return 'DORMANT_RESERVED';
  }
  if (!budgetReady) return 'DORMANT_NO_BUDGET';
  if (Object.keys(state.cognitiveActivations ?? {}).length >= budget.remaining ||
      (state.preparationClaims ?? 0) >= budget.remaining)
    return 'DORMANT_NO_BUDGET';
  if (!executorReady) return 'DORMANT_EXECUTOR_UNQUALIFIED';
  return 'READY';
}

function record(path, status, extra = {}) {
  const temp = path + '.' + randomUUID() + '.tmp';
  writeFileSync(temp, JSON.stringify({ status, at: new Date().toISOString(), ...extra }),
    { flag: 'wx', mode: 0o600 });
  renameSync(temp, path);
}
function slotUncertain(dir, source, completed) {
  if (!source) return false;
  const slot = join(dir, 'slots', source);
  const claim = existsSync(join(slot, 'claimed.json')) || existsSync(join(slot, 'economic-claimed.json'));
  const observation = existsSync(join(slot, 'execution-observation.json'));
  const prepared = existsSync(join(slot, 'prepared.json'));
  return (claim || observation) && !prepared && !completed?.[source];
}

export function supervise(configPath, now = Date.now()) {
  const config = privateJson(configPath);
  need(config.version === 1 && isAbsolute(config.dailyDispatchPath) &&
    isAbsolute(config.tickConfigPath) && isAbsolute(config.budgetFile) &&
    isAbsolute(config.statusFile) && typeof config.label === 'string' &&
    /^br\.digitap\.astra-dd01-[a-z0-9-]+$/.test(config.label), 'SUPERVISOR_SCOPE');
  const daily = privateJson(config.dailyDispatchPath);
  need((uuid.test(daily.expectedSourceId) ||
    (daily.expectedSourceId === undefined &&
      Number.isSafeInteger(Date.parse(daily.consentDecidedAt)))) &&
    dirname(config.dailyDispatchPath) === dirname(config.statusFile), 'SUPERVISOR_SOURCE');
  const dir = dirname(config.dailyDispatchPath);
  const store = new StateStore(join(dir, 'journal'));
  const attemptId = randomUUID();
  const supervisorPid = process.pid;
  const supervisorPpid = process.ppid;
  const startedAt = new Date().toISOString();
  let status;
  const unlock = store.lock('supervisor.lock');
  try {
    const budget = existsSync(config.budgetFile) ? privateJson(config.budgetFile) : null;
    const state = store.read();
    const activeSource = daily.expectedSourceId ?? state.dailyDispatch?.active?.source;
    const claimed = daily.expectedSourceId !== undefined &&
      existsSync(join(dir, 'slots', daily.expectedSourceId, 'claimed.json'));
    if ((claimed || state.dailyDispatch?.active) &&
        slotUncertain(dir, activeSource, state.dailyDispatch?.completed)) {
      inertUncertain(dir, activeSource, attemptId, 'CLAIM_UNCERTAIN', Date.parse(startedAt));
      status = 'DORMANT_UNCERTAIN';
    } else {
      status = supervisorDecision({ now, daily, budget,
        state: { ...state, preparationClaims: countPreparationClaims(dir, budget) },
        executorQualified: config.executorQualified,
        claimed });
    }
    if (status === 'READY' || status === 'READY_RESERVED') {
      try { assertPreparationBudget(privateJson(config.tickConfigPath), daily, now); }
      catch { status = 'DORMANT_NO_BUDGET'; }
    }
    if (status === 'READY' || status === 'READY_RESERVED') {
      const tick = spawnSync('/usr/local/bin/node', [
        new URL('./coop-dd01-tick.mjs', import.meta.url).pathname,
        '--config', config.tickConfigPath,
        '--attempt-id', attemptId,
        '--supervisor-pid', String(supervisorPid),
        '--supervisor-ppid', String(supervisorPpid),
        '--job-label', config.label], { timeout: 180000, encoding: 'utf8', maxBuffer: 65536,
        env: { ...process.env, DIGITAP_ATTEMPT_ID: attemptId,
          DIGITAP_SUPERVISOR_PID: String(supervisorPid),
          DIGITAP_SUPERVISOR_PPID: String(supervisorPpid),
          DIGITAP_JOB_LABEL: config.label } });
      if (tick.status !== 0) status = 'TICK_UNCERTAIN';
      else {
        const resultPath = privateJson(config.tickConfigPath).resultFile;
        const result = existsSync(resultPath) ? JSON.parse(readFileSync(resultPath, 'utf8')) : null;
        if (!result?.attemptId || result.attemptId !== attemptId) status = 'DORMANT_UNCERTAIN';
        else if (result?.status === 'TICK_UNCERTAIN' || result?.status === 'ERROR') status = 'DORMANT_UNCERTAIN';
        else if (result?.status === 'DISCOVERED') status = 'DISCOVERY_FINISHED';
        else if (result?.status === 'RESULT_RECORDED') status = 'TICK_FINISHED';
        else status = 'TICK_ERROR';
      }
    } else if (status !== 'MANDATE_EXPIRED' && status !== 'DORMANT_TERMINAL' && status !== 'DORMANT_UNCERTAIN') {
      const tick = spawnSync('/usr/local/bin/node', [
        new URL('./coop-dd01-tick.mjs', import.meta.url).pathname,
        '--config', config.tickConfigPath, '--discover-only',
        '--attempt-id', attemptId,
        '--supervisor-pid', String(supervisorPid),
        '--supervisor-ppid', String(supervisorPpid),
        '--job-label', config.label], { timeout: 180000, encoding: 'utf8', maxBuffer: 65536,
        env: { ...process.env, DIGITAP_ATTEMPT_ID: attemptId,
          DIGITAP_SUPERVISOR_PID: String(supervisorPid),
          DIGITAP_SUPERVISOR_PPID: String(supervisorPpid),
          DIGITAP_JOB_LABEL: config.label } });
      if (tick.status === 0) {
        const resultPath = privateJson(config.tickConfigPath).resultFile;
        const result = existsSync(resultPath) ? JSON.parse(readFileSync(resultPath, 'utf8')) : null;
        if (!result?.attemptId || result.attemptId !== attemptId) status = 'DORMANT_DISCOVERY_UNCERTAIN';
        else if (result?.status === 'TICK_UNCERTAIN' || result?.status === 'ERROR') status = 'DORMANT_UNCERTAIN';
        else if (result?.status === 'DISCOVERED') status = 'DISCOVERY_FINISHED';
        else if (result?.status === 'RESULT_RECORDED') status = 'TICK_FINISHED';
        else status = 'TICK_ERROR';
      } else status = 'DORMANT_DISCOVERY_UNCERTAIN';
    }
    const resultPath = privateJson(config.tickConfigPath).resultFile;
    const result = existsSync(resultPath) ? JSON.parse(readFileSync(resultPath, 'utf8')) : null;
    record(config.statusFile, status, {
      attemptId, supervisorPid, supervisorPpid, label: config.label, startedAt,
      pidSource: 'observed', jobLabelSource: 'supervisor-config', launchdVerified: false,
      resultStatus: result?.attemptId === attemptId ? result.status ?? null : null,
    });
  } finally { unlock(); }
  if (status === 'MANDATE_EXPIRED') {
    spawnSync('/bin/launchctl', ['bootout', `gui/${process.getuid()}/${config.label}`],
      { timeout: 3000 });
  }
  return status;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { supervise(process.argv[2]); }
  catch (error) {
    console.error(/^[A-Z0-9_]+$/.test(error.message) ? error.message : 'SUPERVISOR_BLOCKED');
    process.exitCode = 1;
  }
}
