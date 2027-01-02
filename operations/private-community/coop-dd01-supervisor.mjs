import {validateProfile} from './ale-uds.mjs';
/** launchd invokes this bounded gate; the existing tick owns discovery and execution. */
import { existsSync, lstatSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { StateStore, digest } from '../connect-01/ale-001/formation-state.mjs';
import { assertPreparationBudget, countPreparationClaims, preparationFingerprint } from './coop-dd01-tick.mjs';
import {backupInputs, betaCustody, backupScope, betaRecoveryPreflight} from './ale-beta-backup.mjs';
import { dispatchBetaRecovery, inertUncertain } from './coop46-dispatch-beta.mjs';

const need = (ok, code) => { if (!ok) throw Error(code); };
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function wakeScope(scope) {
  return { activityId: scope.activityId, sourceId: scope.sourceId,
    recipientId: scope.recipientId, receiptId: scope.receiptId,
    intent: scope.intent, generation: scope.generation };
}

function wakeStatus(signal) {
  if (!signal) return 'UNKNOWN';
  if (signal.recipientReceipt) return 'RECEIVED';
  // Historical WAKE_SIGNAL_DELIVERED events stored only a commentId.
  return signal.commentId ? 'PUBLISHED' : 'RESERVED';
}

/** Historical delivery status; RECEIVED does not mean currently running. */
export function readWakeSignal(store, key) {
  need(/^[a-f0-9]{64}$/.test(key), 'WAKE_SIGNAL_SCOPE');
  const signal = store.read().wakeSignals?.[key];
  return { key, status: wakeStatus(signal), commentId: signal?.commentId ?? null,
    recipientReceipt: signal?.recipientReceipt ?? null };
}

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
      // Restore missing scope on old journal entries using the original key.
      // Do not republish or turn their historical comment into an ACK.
      if (!prior.activityId) {
        need(prior.sourceId === scope.sourceId && prior.recipientId === scope.recipientId,
          'WAKE_SIGNAL_CONFLICT');
        store.commit({ ...state, wakeSignals: { ...state.wakeSignals,
          [key]: { ...prior, ...wakeScope(scope) } } }, 'WAKE_SIGNAL_SCOPE_RECONCILED');
      }
      return { key, status: wakeStatus(prior) };
    }
    store.commit({ ...state, wakeSignals: { ...state.wakeSignals,
      [key]: { ...wakeScope(scope), commentId: null } } }, 'WAKE_SIGNAL_RESERVED');
    return { key, status: 'RESERVED' };
  } finally { unlock(); }
}

// Compatibility name: this confirms publisher-side transport only.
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
      return 'PUBLISHED';
    }
    store.commit({ ...state, wakeSignals: { ...state.wakeSignals,
      [key]: { ...prior, commentId } } }, 'WAKE_SIGNAL_PUBLISHED');
    return 'PUBLISHED';
  } finally { unlock(); }
}
/** Only a trusted, recipient-authenticated adapter may supply this read port.
 * No default, caller JSON, or publisher comment substitutes for independent
 * receipt verification. This records no execution authority.
 */
export async function confirmRecipientWake(store, key, readVerifiedReceipt) {
  need(/^[a-f0-9]{64}$/.test(key) && typeof readVerifiedReceipt === 'function',
    'WAKE_RECIPIENT_VERIFIER_REQUIRED');
  const prior = store.read().wakeSignals?.[key];
  need(prior?.commentId && prior.activityId, 'WAKE_PUBLICATION_SCOPE_REQUIRED');
  const scope = wakeScope(prior);
  const expected = { ...scope, signalKey: key, commentId: prior.commentId };
  const proof = await readVerifiedReceipt(Object.freeze(expected));
  need(proof && Object.entries(expected).every(([name, value]) => proof[name] === value) &&
    uuid.test(proof.attemptId ?? '') && typeof proof.observedAt === 'string' &&
    Number.isFinite(Date.parse(proof.observedAt)) && Date.parse(proof.observedAt) <= Date.now(),
    'WAKE_RECIPIENT_RECEIPT_MISMATCH');
  const receipt = { attemptId: proof.attemptId, observedAt: new Date(proof.observedAt).toISOString() };
  const unlock = store.lease();
  try {
    const state = store.read();
    const current = state.wakeSignals?.[key];
    need(current?.commentId === expected.commentId &&
      Object.entries(scope).every(([name, value]) => current[name] === value),
      'WAKE_SIGNAL_CONFLICT');
    if (current.recipientReceipt) {
      need(current.recipientReceipt.attemptId === receipt.attemptId &&
        current.recipientReceipt.observedAt === receipt.observedAt, 'WAKE_SIGNAL_CONFLICT');
      return 'RECEIVED';
    }
    store.commit({ ...state, wakeSignals: { ...state.wakeSignals,
      [key]: { ...current, recipientReceipt: receipt } } }, 'WAKE_SIGNAL_RECEIVED');
    return 'RECEIVED';
  } finally { unlock(); }
}

/** Bridge the existing authenticated daily recovery port to the wake Journal.
 * Passing a client configured for another identity is not a grant.
 */
export async function reconcileNativeWake(store, key, client, observerMandateId, recipient) {
  need(typeof client?.wakeReceiptReader === 'function' && uuid.test(observerMandateId ?? ''),
    'WAKE_RECIPIENT_VERIFIER_REQUIRED');
  return confirmRecipientWake(store, key,
    client.wakeReceiptReader({ mandateId: observerMandateId, recipient }));
}

function privateJson(path) {
  need(isAbsolute(path), 'SUPERVISOR_PATH');
  const stat = lstatSync(path);
  need(stat.isFile() && !stat.isSymbolicLink() && stat.uid === process.getuid() &&
    !(stat.mode & 0o077) && stat.size <= 16384, 'SUPERVISOR_PRIVATE_FILE');
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function supervisorDecision({ now, daily, budget, state, claimed, executorQualified, discoveryQualified = false }) {
  const start = Date.parse(daily?.startsAt);
  const expiry = Date.parse(daily?.expiresAt);
  if (!Number.isSafeInteger(start) || now < start) return 'MANDATE_NOT_STARTED';
  if (!Number.isSafeInteger(expiry) || now >= expiry) return 'MANDATE_EXPIRED';
  if (state.paused || state.dailyDispatch?.terminalStatus || state.dailyDispatch?.authorityDenied)
    return 'DORMANT_TERMINAL';
  const source = state.dailyDispatch?.active?.source ?? daily.expectedSourceId;
  const native = state.nativeCooperation?.[source]?.claims?.contributor;
  if (daily.operationAuthority === 'ale-uds-v1' && executorQualified === true &&
      state.dailyDispatch?.active?.source === source && native &&
      !native.denied && !native.terminalStatus &&
      /^[a-f0-9]{64}$/.test(native.deliveryHash ?? '') &&
      native.source === source && native.mandateId === daily.mandateId &&
      native.participant === daily.participantId &&
      !state.dailyDispatch?.completed?.[source] &&
      !state.dailyDispatch?.uncertain?.[source] && !state.dailyDispatch?.archived?.[source])
    return 'RECOVERY_ONLY';
  if (state.dailyDispatch?.completed?.[source]) return 'DORMANT_COMPLETED';
  const budgetReady = Boolean(budget && budget.exhausted !== true && budget.remaining > 0 &&
    Number.isSafeInteger(budget.remaining));
  const unitAvailable = budgetReady &&
    Object.keys(state.cognitiveActivations ?? {}).length < budget.remaining &&
    (state.preparationClaims ?? 0) < budget.remaining;
  const executorReady = executorQualified === true;
  if (claimed || state.dailyDispatch?.active) {
    if (unitAvailable && executorReady) return 'READY_RESERVED';
    return 'DORMANT_RESERVED';
  }
  // Discovery only lists under the daily mandate and persists a source selection.
  // A separate later tick must pass economic and executor gates before preparation.
  if (discoveryQualified) return 'DISCOVER_ONLY';
  if (!unitAvailable) return 'DORMANT_NO_BUDGET';
  if (!executorReady) return 'DORMANT_EXECUTOR_UNQUALIFIED';
  return 'READY';
}

function record(path, status, extra = {}) {
  const temp = path + '.' + randomUUID() + '.tmp';
  writeFileSync(temp, JSON.stringify({ status, at: new Date().toISOString(), ...extra }),
    { flag: 'wx', mode: 0o600 });
  renameSync(temp, path);
}
// Local readback only. A previous status, a PID or a GitHub comment is not
// evidence that a remote executor is currently running.
export function observeExecutor(configPath, now = Date.now(), processPresent = pid => {
  try { process.kill(pid, 0); return true; }
  catch { return false; }
}) {
  try { return observeLocal(configPath, now, processPresent); }
  catch { return { presence: 'UNKNOWN', phase: 'UNKNOWN', reason: 'OBSERVATION_UNAVAILABLE' }; }
}
function observeLocal(configPath, now, processPresent) {
  const config = privateJson(configPath);
  const daily = privateJson(config.dailyDispatchPath);
  const tick = privateJson(config.tickConfigPath);
  const unknown = reason => ({ presence: 'UNKNOWN', phase: 'UNKNOWN', reason });
  if (dirname(config.statusFile) !== dirname(config.dailyDispatchPath) ||
      tick.dailyDispatchPath !== config.dailyDispatchPath) return unknown('SCOPE_MISMATCH');
  if (!existsSync(config.statusFile)) return unknown('NO_OBSERVATION');
  const status = privateJson(config.statusFile);
  if (!uuid.test(status.attemptId ?? '') ||
      status.activityId !== daily.activityId || status.participantId !== daily.participantId ||
      status.mandateId !== daily.mandateId) return unknown('SCOPE_MISMATCH');
  const at = Date.parse(status.at);
  if (!Number.isFinite(at) || at > now) return unknown('CLOCK_INVALID');
  const observation = { presence: 'UNKNOWN', phase: status.executorPhase?.state ?? 'UNKNOWN',
    attemptId: status.attemptId, source: status.executorPhase?.source ?? null,
    observedAt: status.at, status: status.status,
    retryAfter: status.retryAfter ?? null };
  if (status.status !== 'TICK_DISPATCHING') return {
    ...observation, presence: 'LAST_OBSERVED',
    freshness: now - at <= 300000 ? 'RECENT' : 'STALE' };
  if (now - at > 180000) return { ...observation, phase: 'UNCERTAIN',
    freshness: 'STALE', reason: 'TICK_DEADLINE_ELAPSED' };
  const progressPath = tick.resultFile && tick.resultFile + '.progress';
  const result = progressPath && existsSync(progressPath) ? privateJson(progressPath) : null;
  const stages = new Set(['TICK_ENTERED','DEMAND_RECEIVED','PREPARATION_REQUESTED','PREPARED']);
  const progressAt = Date.parse(result?.observedAt);
  const matching = result?.status === 'TICK_PROGRESS' && result.attemptId === status.attemptId &&
    result.activityId === daily.activityId && result.participantId === daily.participantId &&
    result.mandateId === daily.mandateId && Number(result.supervisorPid) === status.supervisorPid &&
    Number(result.tickPpid) === status.supervisorPid && stages.has(result.stage) &&
    Number.isFinite(progressAt) && progressAt >= at && progressAt <= now &&
    (result.source === null || uuid.test(result.source ?? '')) &&
    (!daily.expectedSourceId || !result.source || result.source === daily.expectedSourceId);
  if (!matching) return { ...observation, phase: 'DISPATCH_REQUESTED', freshness: 'RECENT' };
  const pid = result.tickPid;
  const alive = Number.isSafeInteger(pid) && pid > 0 && processPresent(pid) &&
    Number.isSafeInteger(status.supervisorPid) && status.supervisorPid > 0 && processPresent(status.supervisorPid);
  return { ...observation, presence: alive ? 'LOCAL_PROCESS_PRESENT' : 'UNKNOWN',
    phase: alive ? result.stage : 'UNCERTAIN', source: result.source,
    observedAt: result.observedAt, freshness: 'RECENT',
    ...(alive ? {} : { reason: 'PROCESS_NOT_OBSERVED' }) };
}

function slotUncertain(dir, source, completed) {
  if (!source) return false;
  const slot = join(dir, 'slots', source);
  const claim = existsSync(join(slot, 'claimed.json')) || existsSync(join(slot, 'economic-claimed.json'));
  const observation = existsSync(join(slot, 'execution-observation.json'));
  const prepared = existsSync(join(slot, 'prepared.json'));
  return (claim || observation) && !prepared && !completed?.[source];
}

/** Read-only lifecycle projection from the existing Journal and per-source slot. */
export function executorPhase(dir, state, status, result = null) {
  if (status === 'TICK_FINISHED' && result?.status === 'RESULT_RECORDED') {
    if (!uuid.test(result.contribution ?? ''))
      return { state: 'RECONCILIATION_REQUIRED', source: null };
    const matches = Object.entries(state.dailyDispatch?.completed ?? {})
      .filter(([, entry]) => entry === result.contribution);
    return { state: matches.length === 1 ? 'CONFIRMED' : 'RECONCILIATION_REQUIRED',
      source: matches.length === 1 ? matches[0][0] : null };
  }
  if (['DORMANT_UNCERTAIN', 'TICK_UNCERTAIN', 'DORMANT_DISCOVERY_UNCERTAIN'].includes(status))
    return { state: 'UNCERTAIN', source: state.dailyDispatch?.active?.source ?? null };
  if (status === 'MANDATE_EXPIRED') {
    const source = state.dailyDispatch?.active?.source;
    if (!uuid.test(source ?? '')) return { state: 'IDLE', source: null, reason: status };
    const slot = join(dir, 'slots', source);
    const witnessed = state.nativeCooperation?.[source] || state.dailyDispatch?.uncertain?.[source] ||
      ['economic-claimed.json', 'claimed.json', 'execution-observation.json', 'prepared.json']
        .some(name => existsSync(join(slot, name)));
    return { state: witnessed ? 'RECONCILIATION_REQUIRED' : 'HOLD', source, reason: status };
  }
  if (status === 'DORMANT_TERMINAL')
    return { state: 'TERMINAL', source: state.dailyDispatch?.active?.source ?? null };
  if (status === 'TICK_ERROR')
    return { state: 'FAILED_REQUIRES_REVIEW', source: state.dailyDispatch?.active?.source ?? null };
  const source = state.dailyDispatch?.active?.source;
  if (!uuid.test(source ?? '')) return { state: 'IDLE', source: null };
  if (['DORMANT_PREFLIGHT_HOLD', 'DORMANT_NO_BUDGET', 'DORMANT_EXECUTOR_UNQUALIFIED'].includes(status))
    return { state: 'HOLD', source };
  const slot = join(dir, 'slots', source);
  const claim = existsSync(join(slot, 'economic-claimed.json')) || existsSync(join(slot, 'claimed.json'));
  const prepared = existsSync(join(slot, 'prepared.json'));
  const observed = existsSync(join(slot, 'execution-observation.json'));
  if ((claim || observed) && !prepared) return { state: 'STARTED_UNCERTAIN', source };
  if (prepared && !claim) return { state: 'RECONCILIATION_REQUIRED', source };
  if (prepared) return { state: 'PREPARED', source };
  if (status === 'PREFLIGHT_READY') return { state: 'PREFLIGHT_READY', source };
  return { state: 'SELECTED', source };
}

export function reservedPreflightStatus(status, preflight, source, workKey) {
  if (!preflight || preflight.source !== source || preflight.workKey !== workKey)
    return 'PREFLIGHT_ONLY';
  if (preflight.economicStatus !== 'READY' ||
      (preflight.technicalReadiness && preflight.technicalReadiness !== 'READY'))
    return 'DORMANT_PREFLIGHT_HOLD';
  return status;
}

export function shouldBackoff(status, priorStatus, workKey, now) {
  if (!['READY', 'READY_PNG', 'READY_RESERVED', 'DISCOVER_ONLY', 'PREFLIGHT_ONLY', 'RECOVERY_ONLY'].includes(status) ||
      priorStatus?.workKey !== workKey || !(Date.parse(priorStatus.retryAfter) > now)) return false;
  // A no-work observation is not a lease on future work: the same mandate and
  // configuration can receive a new task without changing workKey. Probe again.
  if (priorStatus.status === 'DORMANT_NO_WORK') return false;
  return ['DORMANT_DISCOVERY_UNCERTAIN', 'TICK_UNCERTAIN'].includes(priorStatus.status);
}

export function supervise(configPath, now = Date.now()) {
  const config = privateJson(configPath);
  need(config.version === 1 && isAbsolute(config.dailyDispatchPath) &&
    isAbsolute(config.tickConfigPath) && isAbsolute(config.budgetFile) &&
    isAbsolute(config.statusFile) && typeof config.label === 'string' &&
    /^br\.digitap\.astra-dd01-[a-z0-9-]+$/.test(config.label), 'SUPERVISOR_SCOPE');
  const daily = privateJson(config.dailyDispatchPath);
  const tickConfig = privateJson(config.tickConfigPath);
  if (process.env.DIGITAP_ALE_UDS === '1' || tickConfig.executorKind === 'LocalUDS' || daily.operationAuthority === 'ale-uds-v1') {
    need(process.env.DIGITAP_ALE_UDS === '1' && config.executorQualified === true &&
      config.discoveryQualified === true && tickConfig.dailyDispatchPath === config.dailyDispatchPath &&
      tickConfig.budgetFile === config.budgetFile, 'ALE_UDS_PROFILE');
    validateProfile(tickConfig,daily);
  }
  if (process.env.DIGITAP_HERMES_DISCOVERY === '1')
    need(config.executorQualified === false && config.discoveryQualified === true &&
      tickConfig.executorKind === 'Hermes' && tickConfig.dailyDispatchPath === config.dailyDispatchPath &&
      tickConfig.budgetFile === config.budgetFile, 'HERMES_DISCOVERY_PROFILE');
  need((uuid.test(daily.expectedSourceId) ||
    (daily.expectedSourceId === undefined &&
      config.discoveryQualified === true && tickConfig.allowedSourceId === undefined &&
      Number.isSafeInteger(Date.parse(daily.consentDecidedAt)))) &&
    dirname(config.dailyDispatchPath) === dirname(config.statusFile), 'SUPERVISOR_SOURCE');
  const dir = dirname(config.dailyDispatchPath);
  const store = new StateStore(join(dir, 'journal'));
  const priorStatus = existsSync(config.statusFile) ? privateJson(config.statusFile) : null;
  const attemptId = randomUUID();
  const supervisorPid = process.pid;
  const supervisorPpid = process.ppid;
  const startedAt = new Date().toISOString();
  let status;
  let idleCount = 0, retryAfter = null, workKey = null, tickFailureCode = null;
  let tickExitCode = null, tickSignal = null, tickStderrBytes = null;
  const unlock = store.lock('supervisor.lock');
  try {
    const budget = existsSync(config.budgetFile) ? privateJson(config.budgetFile) : null;
    workKey = digest([daily.mandateId, daily.expectedSourceId ?? null, daily.commit,
      daily.expiresAt, budget?.authorization?.evidence ?? null,
      budget?.authorization?.commandFingerprint ?? null,
      budget?.authorization?.expiresAt ?? null,
      budget?.limit ?? null, budget?.used ?? null, budget?.remaining ?? null,
      budget?.exhausted ?? null, tickConfig.prepareCommand ?? null,
      ...(tickConfig.executorKind === 'LocalUDS' ? [digest(tickConfig), digest(daily)] : []),
      ...(process.env.DIGITAP_HERMES_DISCOVERY === '1'
        ? [digest(privateJson(tickConfig.hermesAuthorizationFile))] : []),
      config.executorQualified, config.discoveryQualified === true,
      digest(readFileSync(new URL('./coop-dd01-tick.mjs', import.meta.url), 'utf8')),
      digest(readFileSync(new URL('./run-local-codex.mjs', import.meta.url), 'utf8')),
      digest(readFileSync(new URL('./llama-local-unit.mjs', import.meta.url), 'utf8'))]);
    const state = store.read();
    const activeSource = state.dailyDispatch?.active?.source ?? daily.expectedSourceId;
    const claimed = daily.expectedSourceId !== undefined &&
      existsSync(join(dir, 'slots', daily.expectedSourceId, 'claimed.json'));
    if (now >= Date.parse(daily.expiresAt)) {
      status = 'MANDATE_EXPIRED';
    } else if (tickConfig.executorKind === 'PNGDaily') {
      status = state.paused || !config.executorQualified || daily.operationAuthority !== 'ale-png-v1' ||
        tickConfig.dailyDispatchPath !== config.dailyDispatchPath
        ? 'DORMANT_EXECUTOR_UNQUALIFIED' : 'READY_PNG';
    } else if ((claimed || state.dailyDispatch?.active) &&
        slotUncertain(dir, activeSource, state.dailyDispatch?.completed)) {
      if (state.dailyDispatch?.active?.source === activeSource)
        inertUncertain(dir, activeSource,
          state.dailyDispatch.active.orchestrationAttemptId ??
          state.dailyDispatch.active.attemptId ?? attemptId,
          'CLAIM_UNCERTAIN', Date.parse(startedAt));
      status = 'DORMANT_UNCERTAIN';
    } else {
      status = supervisorDecision({ now, daily, budget,
        state: { ...state, preparationClaims: countPreparationClaims(dir, budget) },
        executorQualified: config.executorQualified,
        discoveryQualified: config.discoveryQualified === true, claimed });
    }
    if (config.discoveryQualified === true && state.dailyDispatch?.active &&
        ['READY_RESERVED', 'DORMANT_RESERVED'].includes(status)) {
      const source = state.dailyDispatch.active.source;
      const preflightPath = join(dir, 'slots', source, 'preflight.json');
      const preflight = existsSync(preflightPath) ? privateJson(preflightPath) : null;
      // Hermes technical preflight is bound to its own economic authorization.
      // Keep the selected source in HOLD when that authorization is absent/expired;
      // do not run a Codex preflight or classify this as transport uncertainty.
      if (tickConfig.executorKind === 'Hermes') {
        try { assertPreparationBudget(tickConfig, daily, now); }
        catch { status = 'DORMANT_PREFLIGHT_HOLD'; }
      }
      if (status !== 'DORMANT_PREFLIGHT_HOLD')
        status = reservedPreflightStatus(status, preflight, source, workKey);
    }
    if (shouldBackoff(status, priorStatus, workKey, now)) {
      status = priorStatus.status;
      idleCount = priorStatus.idleCount;
      retryAfter = priorStatus.retryAfter;
    }
    if (status === 'READY' || status === 'READY_RESERVED') {
      try { assertPreparationBudget(privateJson(config.tickConfigPath), daily, now); }
      catch { status = 'DORMANT_NO_BUDGET'; }
    }
    if (['READY', 'READY_PNG', 'READY_RESERVED', 'DISCOVER_ONLY', 'PREFLIGHT_ONLY', 'RECOVERY_ONLY'].includes(status)) {
      record(config.statusFile, 'TICK_DISPATCHING', {
        attemptId, supervisorPid, supervisorPpid, label: config.label, startedAt,
        activityId: daily.activityId, participantId: daily.participantId, mandateId: daily.mandateId,
        executorPhase: { state: 'DISPATCH_REQUESTED', source: activeSource ?? null },
        tickMode: status, retryAfter: null,
      });
      const tick = spawnSync('/usr/local/bin/node', [
        fileURLToPath(new URL('./coop-dd01-tick.mjs', import.meta.url)),
        '--config', config.tickConfigPath,
        ...(status === 'DISCOVER_ONLY' ? ['--discover-only'] : []),
        ...(status === 'RECOVERY_ONLY' ? ['--recovery-only'] : []),
        ...(status === 'PREFLIGHT_ONLY' ? ['--preflight-only', '--work-key', workKey] : []),
        '--attempt-id', attemptId,
        '--supervisor-pid', String(supervisorPid),
        '--supervisor-ppid', String(supervisorPpid),
        '--job-label', config.label], { timeout: 180000, encoding: 'utf8', maxBuffer: 65536,
        env: { ...process.env, DIGITAP_ATTEMPT_ID: attemptId,
          DIGITAP_SUPERVISOR_PID: String(supervisorPid),
          DIGITAP_SUPERVISOR_PPID: String(supervisorPpid),
          ...(process.env.DIGITAP_HERMES_DISCOVERY === '1' ? { DIGITAP_HERMES_DISCOVERY: '1' } : {}),
          ...(tickConfig.executorKind === 'LocalUDS' ? {DIGITAP_ALE_UDS:'1'} : {}),
          DIGITAP_JOB_LABEL: config.label } });
      if (tick.status !== 0) {
        status = 'TICK_UNCERTAIN';
        tickExitCode = tick.status;
        tickSignal = tick.signal;
        tickStderrBytes = Buffer.byteLength(tick.stderr ?? '');
        tickFailureCode = tick.error?.code ??
          /\b([A-Z][A-Z0-9_]{4,})\b/.exec(tick.stderr ?? '')?.[1] ??
          'TICK_EXIT_NONZERO';
      }
      else {
        const resultPath = privateJson(config.tickConfigPath).resultFile;
        const result = existsSync(resultPath) ? JSON.parse(readFileSync(resultPath, 'utf8')) : null;
        if (!result?.attemptId || result.attemptId !== attemptId) status = 'DORMANT_UNCERTAIN';
        else if (result?.status === 'ERROR' && result?.reason === 'TRANSPORT_UNAVAILABLE')
          status = 'DORMANT_DISCOVERY_UNCERTAIN';
        else if (result?.status === 'TICK_UNCERTAIN' || result?.status === 'ERROR') status = 'DORMANT_UNCERTAIN';
        else if (result?.status === 'SELECTION_WITHDRAWN') status = 'SELECTION_WITHDRAWN';
        else if (result?.status === 'DISCOVERED') status = 'DISCOVERY_FINISHED';
        else if (result?.status === 'PREFLIGHT_HOLD') status = 'DORMANT_PREFLIGHT_HOLD';
        else if (result?.status === 'PREFLIGHT_READY') status = 'PREFLIGHT_READY';
        else if (result?.status === 'AUTHORITY_DENIED') status = 'DORMANT_TERMINAL';
        else if (result?.status === 'PNG_BUILD_REVERTED') status = 'PNG_BUILD_REVERTED';
        else if (result?.status === 'RESULT_RECORDED') status = 'TICK_FINISHED';
        else if (result?.status === 'AWAITING_CONTRIBUTION_RECEIPT') status = 'DORMANT_DISCOVERY_UNCERTAIN';
        else if (result?.status === 'NO_ELIGIBLE_TASK' || result?.status === 'TARGET_NOT_ELIGIBLE')
          status = 'DORMANT_NO_WORK';
        else status = 'TICK_ERROR';
      }
    }
    if (['DORMANT_NO_WORK', 'DORMANT_DISCOVERY_UNCERTAIN', 'TICK_UNCERTAIN'].includes(status) && !retryAfter) {
      idleCount = priorStatus?.status === status && priorStatus.workKey === workKey
        ? Math.min((priorStatus.idleCount ?? 0) + 1, 5) : 1;
      const wait = tickConfig.executorKind === 'LocalUDS' && status === 'DORMANT_NO_WORK'
        ? 300000 : Math.min(300000 * (2 ** (idleCount - 1)), 3600000);
      retryAfter = new Date(now + wait).toISOString();
    }
    const resultPath = privateJson(config.tickConfigPath).resultFile;
    const result = existsSync(resultPath) ? JSON.parse(readFileSync(resultPath, 'utf8')) : null;
    const currentResult = result?.attemptId === attemptId ? result : null;
    const budgetView = budget?.authorization ?? null;
    const sourceId = daily.expectedSourceId ?? activeSource ?? null;
    const observability = {
      executor: tickConfig.executorKind ?? null,
      model: tickConfig.model ?? tickConfig.hermesModel ?? null,
      demand: { activityId: daily.activityId, sourceId, mandateId: daily.mandateId,
        participantId: daily.participantId, purpose: daily.purpose, commit: daily.commit },
      availability: status === 'MANDATE_EXPIRED' ? 'UNAVAILABLE_AUTHORITY' :
        status === 'DORMANT_NO_BUDGET' ? 'UNAVAILABLE_BUDGET' :
        config.executorQualified === true ? 'CONFIGURED_PRESENCE_UNKNOWN' : 'UNAVAILABLE_CONFIGURATION',
      budget: budget ? {
        limit: Number.isSafeInteger(budget.limit) ? budget.limit : null,
        used: Number.isSafeInteger(budget.used) ? budget.used : null,
        remaining: Number.isSafeInteger(budget.remaining) ? budget.remaining : null,
        exhausted: typeof budget.exhausted === 'boolean' ? budget.exhausted : null,
        expiresAt: budgetView?.expiresAt ?? null,
      } : null,
      lastProgressAt: currentResult?.status === 'RESULT_RECORDED' ? new Date().toISOString() : null,
      nextAction: nextActionFor(status, tickFailureCode),
      recovery: { retryAfter, workKey, resultStatus: currentResult?.status ?? null,
        executorPhase: executorPhase(dir, store.read(), status, currentResult) },
      result: currentResult ? {
        attemptId: currentResult.attemptId, status: currentResult.status,
        entryId: currentResult.entryId ?? currentResult.contribution ?? null,
        contribution: currentResult.contribution ?? null,
        writeUncertain: currentResult.writeUncertain ?? null,
        reason: currentResult.reason ?? null,
      } : null,
    };
    record(config.statusFile, status, {
      attemptId, supervisorPid, supervisorPpid, label: config.label, startedAt,
      activityId: daily.activityId, participantId: daily.participantId, mandateId: daily.mandateId,
      sourceId, workKey, idleCount, retryAfter, tickFailureCode, tickExitCode, tickSignal, tickStderrBytes,
      pidSource: 'observed', jobLabelSource: 'supervisor-config', launchdVerified: false,
      executorPhase: executorPhase(dir, store.read(), status, currentResult),
      resultStatus: currentResult?.status ?? null,
      observability,
    });
  } finally { unlock(); }
  return status;
}

function nextActionFor(status, tickFailureCode) {
  if (status === 'READY' || status === 'READY_RESERVED' || status === 'PREFLIGHT_READY') return 'DISPATCH';
  if (status === 'DISCOVERY_FINISHED' || status === 'TICK_DISPATCHING') return 'WAIT_FOR_EXECUTOR';
  if (status === 'TICK_FINISHED') return 'RECOVER_RECEIPT';
  if (status === 'MANDATE_EXPIRED') return 'RECONCILE';
  if (status === 'DORMANT_TERMINAL') return 'REVIEW_DENIAL';
  if (status === 'DORMANT_NO_WORK') return 'WAIT';
  if (status === 'DORMANT_DISCOVERY_UNCERTAIN' || status === 'DORMANT_UNCERTAIN' ||
      status === 'TICK_UNCERTAIN' || status === 'TICK_ERROR') return 'RECONCILE';
  if (status === 'DORMANT_PREFLIGHT_HOLD') return 'WAIT_FOR_AUTHORIZATION';
  return 'OBSERVE';
}

/** Read-only projection of the persisted supervisor state for Despachante/ALE. */
export function readExecutionStatus(configPath, now = Date.now()) {
  // Bind the projection to the same current scope and freshness as the observer.
  // A missing/invalid or old observation must not advertise availability.
  const observed = observeExecutor(configPath, now);
  if (!observed.attemptId || observed.freshness === 'STALE')
    return { status: 'UNKNOWN', at: null, observability: null, observed };
  try {
    const config = privateJson(configPath);
    const status = privateJson(config.statusFile);
    if (status.attemptId !== observed.attemptId || status.at !== observed.observedAt &&
        status.status !== 'TICK_DISPATCHING')
      return { status: 'UNKNOWN', at: null, observability: null, observed: {presence:'UNKNOWN',phase:'UNKNOWN'} };
    const raw = status.observability;
    // Whitelist fields, never export evidence text, raw errors or local paths.
    const view = raw ? {
      executor: raw.executor ?? null, model: raw.model ?? null,
      availability: raw.availability ?? 'UNKNOWN',
      budget: raw.budget ? {
        limit: raw.budget.limit ?? null, used: raw.budget.used ?? null,
        remaining: raw.budget.remaining ?? null, exhausted: raw.budget.exhausted ?? null,
        expiresAt: raw.budget.expiresAt ?? null,
      } : null,
      lastProgressAt: raw.lastProgressAt ?? null, nextAction: raw.nextAction ?? 'OBSERVE',
    } : null;
    return { status: status.status, at: status.at, observability: view, observed };
  } catch { return { status: 'UNKNOWN', at: null, observability: null, observed: {presence:'UNKNOWN',phase:'UNKNOWN'} }; }
}

// Each transition reopens the persisted state and revalidates authority.
export function superviseCycle(configPath, step = supervise) {
  const progress = new Set(['PNG_BUILD_REVERTED', 'SELECTION_WITHDRAWN', 'DISCOVERY_FINISHED', 'PREFLIGHT_READY', 'TICK_FINISHED']);
  let status;
  for (let transition = 0; transition < 8; transition++) {
    status = step(configPath);
    if (!progress.has(status)) break;
  }
  return status;
}

// A separate, fixed native scope. Never inherit a daily responder's credentials,
// execution budget, free-form tick configuration, commands or caller-supplied paths.
export function betaRecoveryScope(mandate,budget,now){
  need(mandate?.operationAuthority===backupScope && mandate.purpose==='backup-restore' &&
    mandate.generation==='dd01-v12' && mandate.status==='granted' && mandate.revoked===false &&
    mandate.origin==='https://beta-homolog.digitap.com.br' &&
    mandate.externalInferenceAuthorized===false && mandate.additionalCostBRL===0 &&
    [mandate.mandateId,mandate.participantId,mandate.activityId].every(x=>typeof x==='string'&&uuid.test(x)) &&
    typeof mandate.grantedBy==='string' && uuid.test(mandate.grantedBy) &&
    mandate.grantedBy!==mandate.participantId && mandate.executorQualified===true &&
    mandate.cutoverReconciled===true && mandate.privateEncryptedWorkspace===true &&
    mandate.costVerified===true && mandate.evidence===budget?.authorization?.evidence &&
    typeof mandate.evidence==='string' && mandate.evidence.trim().length>0 &&
    !Object.keys(mandate).some(k=>/command|script|token|password|endpoint|cookie|key|model/i.test(k)),
    'BETA_RECOVERY_SCOPE');
  const from=Date.parse(mandate.startsAt),to=Date.parse(mandate.expiresAt);
  need(Number.isSafeInteger(from)&&Number.isSafeInteger(to)&&now>=from&&to-now>=1200000&&
    to-from<=86400000,'BETA_RECOVERY_WINDOW');
  need(budget.limit===1 && budget.used===0 && budget.remaining===1 && budget.exhausted===false &&
    budget.authorization.additionalCostBRL===0 &&
    budget.authorization.participantId===mandate.participantId &&
    budget.authorization.mandateId===mandate.mandateId &&
    Date.parse(budget.authorization.expiresAt)>=now+1200000 &&
    Date.parse(budget.authorization.expiresAt)<=to,'BETA_RECOVERY_BUDGET');
  return digest([mandate,budget]);
}

export function superviseBetaRecovery(){
  const verify=()=>{
    const daily=privateJson(join(betaCustody,'daily-dispatch.json'));
    const budgetFile=join(betaCustody,'budget.json');
    const budget=privateJson(budgetFile);
    const now=Date.now();
    const scope=betaRecoveryScope(daily,budget,now);
    const verified=assertPreparationBudget({prepareCommand:backupInputs(),budgetFile},daily,now);
    need(digest(verified)===digest(budget),'BETA_BUDGET_CHANGED');
    return scope;
  };
  const custody=lstatSync(betaCustody);
  need(custody.isDirectory()&&custody.uid===process.getuid()&&!(custody.mode&0o077),'BETA_CUSTODY_DIRECTORY');
  if(!existsSync(join(betaCustody,'daily-dispatch.json'))||
    !existsSync(join(betaCustody,'budget.json')))return {status:'HOLD_NO_MAINTENANCE_PROFILE'};
  verify();
  return dispatchBetaRecovery(new StateStore(join(betaCustody,'journal')),verify);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[2]==='--beta-v12-fingerprint') {
      need(process.argv.length===3,'BETA_NO_ARGUMENTS');
      console.log(JSON.stringify({operationAuthority:backupScope,commandFingerprint:preparationFingerprint(backupInputs())}));
    } else if (process.argv[2]==='--beta-v12-check' || process.argv[2]==='--beta-v12') {
      need(process.argv.length===3,'BETA_NO_ARGUMENTS');
      const receipt=process.argv[2]==='--beta-v12-check'
        ? {status:betaRecoveryPreflight()} : superviseBetaRecovery();
      console.log(JSON.stringify(receipt));
      if(!['PREFLIGHT_READY','RESTORE_VERIFIED'].includes(receipt.status))process.exitCode=2;
    } else if (process.argv[2] === '--observe') console.log(JSON.stringify(observeExecutor(process.argv[3])));
    else superviseCycle(process.argv[2]);
  }
  catch (error) {
    console.error(/^[A-Z0-9_]+$/.test(error.message) ? error.message : 'SUPERVISOR_BLOCKED');
    process.exitCode = 1;
  }
}

