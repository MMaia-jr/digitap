import { observationReporter } from './ale-observation-reporter.mjs';
import { StateStore } from '../connect-01/ale-001/formation-state.mjs';
import { validateProfile, authorizedClient } from './ale-uds.mjs';
import { appendFileSync, chmodSync, closeSync, existsSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { authorizedSource } from './hermes-discovery.mjs';
import { createHermesClient } from './coop-daily-port-adapter.mjs';
import { journalResultSource } from './ale-journal-source.mjs';
import { dispatchDailyBeta, dispatchDailyPng } from './coop46-dispatch-beta.mjs';
import { preflightLocalCodexDaily, preflightLlamaUnitDaily } from './run-local-codex.mjs';
import { preflightCoder, validateCoderPrepared } from './coder-executor.mjs';
import { assertHermesDailyScope, loadHermesAuthorization, preflightHermesIsolation,
  validateHermesPrepared } from './hermes-executor-contract.mjs';

const HERMES_ROUTE_RECONCILIATION = 'READY_FOR_EXECUTION_WITH_ROUTE_RECONCILIATION';

function arg(name, fallback = null) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function readPrivateBudget(path) {
  if (!isAbsolute(path)) throw Error('ECONOMIC_AUTHORITY_REQUIRED');
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.uid !== process.getuid() ||
      (stat.mode & 0o077) || stat.size > 16384) throw Error('ECONOMIC_AUTHORITY_REQUIRED');
  return readJson(path);
}

function writeAtomic(file, value) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(value, null, 2), { mode: 0o600 });
  renameSync(tmp, file);
}

function appendLog(file, value) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  appendFileSync(file, `${JSON.stringify(value)}\n`, { mode: 0o600 });
}

// Economic authorization is operator-controlled, independent of task authority.
// This is not a billing sandbox: only reviewed, zero-additional-cost commands
// may be pinned here. Unknown cost never enables a command.
export function preparationFingerprint(command) {
  if (!Array.isArray(command) || !command.length || command.some(x => typeof x !== 'string'))
    throw Error('ECONOMIC_AUTHORITY_REQUIRED');
  const files = command.map(x => resolve(x)).filter(x => existsSync(x));
  if (!isAbsolute(command[0]) || !files.includes(command[0])) throw Error('ECONOMIC_AUTHORITY_REQUIRED');
  const localRunner = fileURLToPath(new URL('./run-local-codex.mjs', import.meta.url));
  const localUnit = fileURLToPath(new URL('./llama-local-unit.mjs', import.meta.url));
  if (files.includes(localRunner) && !files.includes(localUnit)) files.push(localUnit);
  return createHash('sha256').update(JSON.stringify({ command, cwd: process.cwd(),
    files: files.map(path => [path, createHash('sha256').update(readFileSync(path)).digest('hex')]),
  })).digest('hex');
}

function authorizationEvidenceId(evidence) {
  const match = String(evidence ?? '').match(/#([0-9]{4,})\s*$/);
  return match?.[1] ?? String(evidence ?? '');
}
export function authorizationId(authorization = null) {
  if (!authorization) return null;
  // Canonical identity: mandate/participant/cost + authorization reference.
  // Expiry, command fingerprint and prompt text deliberately do NOT create identity.
  return createHash('sha256').update(JSON.stringify({
    mandateId: authorization.mandateId, participantId: authorization.participantId,
    additionalCostBRL: authorization.additionalCostBRL,
    evidenceId: authorizationEvidenceId(authorization.evidence),
  })).digest('hex');
}
export function coderWindowMs(config) {
  if (!['Aider', 'PNG'].includes(config.executorKind)) return 0;
  let coder;
  try { coder = readPrivateBudget(config.coderConfigPath); }
  catch { throw Error('ECONOMIC_AUTHORITY_REQUIRED'); }
  const inference = coder.timeoutMs ?? 90000;
  const build = coder.buildTimeoutMs ?? 120000;
  if (!Number.isSafeInteger(inference) || inference < 1000 || inference > 90000 ||
      !Number.isSafeInteger(build) || build < 1000 || build > 120000)
    throw Error('ECONOMIC_AUTHORITY_REQUIRED');
  return (config.executorKind === 'PNG' ? 0 : inference) + build + 30000;
}
export function assertPreparationBudget(config, daily, now = Date.now()) {
  if (!config.prepareCommand) return; // built-in static text has no model invocation
  let budget;
  try { budget = readPrivateBudget(config.budgetFile); } catch { throw Error('ECONOMIC_AUTHORITY_REQUIRED'); }
  const a = budget?.authorization;
  const authId = authorizationId(a);
  if (a?.authorizationId && a.authorizationId !== authId) throw Error('ECONOMIC_AUTHORITY_REQUIRED');
  const dailyEnd = Date.parse(daily.expiresAt);
  if (!Number.isFinite(dailyEnd) || dailyEnd <= now ||
      !Number.isSafeInteger(budget?.limit) || !Number.isSafeInteger(budget?.used) ||
      budget.limit < 0 || budget.used < 0 || budget.used > budget.limit ||
      budget.remaining !== budget.limit - budget.used ||
      !a || a.additionalCostBRL !== 0 || typeof a.evidence !== 'string' || !a.evidence.trim() ||
      a.mandateId !== daily.mandateId || a.participantId !== daily.participantId ||
      !Number.isFinite(Date.parse(a.expiresAt)) || Date.parse(a.expiresAt) <= now ||
      Date.parse(a.expiresAt) > dailyEnd ||
      (!a.authorizationId || a.authorizationId === authId) &&
      a.commandFingerprint !== preparationFingerprint(config.prepareCommand) ||
      typeof budget.remaining !== 'number' || !Number.isFinite(budget.remaining) ||
      budget.remaining <= 0 || budget.exhausted !== false) throw Error('ECONOMIC_AUTHORITY_REQUIRED');
  if (Math.min(Date.parse(a.expiresAt), dailyEnd) - now < coderWindowMs(config))
    throw Error('ECONOMIC_WINDOW_TOO_SHORT');
  return budget;
}

export function countPreparationClaims(dir, budget = null) {
  const slots = join(dir, 'slots');
  if (!existsSync(slots)) return 0;
  const auth = budget?.authorization ?? null;
  const id = authorizationId(auth);
  const legacyOld = /#8237940715/.test(auth?.evidence ?? '');
  const matches = claim => !auth || (id && (claim.authorizationId === id ||
    (legacyOld && !claim.authorizationId && claim.mandateId === auth.mandateId &&
      claim.participantId === auth.participantId &&
      claim.commandFingerprint === auth.commandFingerprint &&
      claim.source === '74cbca06-0449-4b28-83a4-af7c5fbac79a')));
  return readdirSync(slots, { withFileTypes: true }).filter(entry => {
    if (!entry.isDirectory() || !(existsSync(join(slots, entry.name, 'economic-claimed.json')) ||
      existsSync(join(slots, entry.name, 'claimed.json')))) return false;
    for (const file of ['economic-claimed.json', 'claimed.json']) {
      const p = join(slots, entry.name, file);
      if (!existsSync(p)) continue;
      const claim = readJson(p);
      if (matches(claim)) return true;
    }
    return false;
  }).length;
}

export function preflightClaimState(sourceSlot) {
  const priorClaim = existsSync(join(sourceSlot, 'economic-claimed.json')) ||
    existsSync(join(sourceSlot, 'claimed.json'));
  const prepared = existsSync(join(sourceSlot, 'prepared.json'));
  if (priorClaim !== prepared)
    throw Error('COGNITIVE_RESULT_UNCERTAIN');
  return priorClaim ? 'PREPARED_RECOVERY' : 'NO_COGNITIVE_CLAIM';
}

export function claimPreparationBudget(config, daily, source, now = Date.now(), attemptId = null, jobLabel = null) {
  const dir = dirname(config.dailyDispatchPath);
  const release = new StateStore(dir).lock('economic.lock');
  try {
    if (existsSync(join(dir, 'publishing.json'))) throw Error('PUBLICATION_UNCERTAIN');
    return reservePreparation(config, daily, source, now, attemptId, jobLabel);
  } finally { release(); }
}

function reservePreparation(config, daily, source, now, attemptId, jobLabel) {
  const budget = assertPreparationBudget(config, daily, now);
  if (daily.inferenceMode === 'llama-uds' &&
      Math.min(Date.parse(daily.expiresAt), Date.parse(budget.authorization.expiresAt)) - now < 125000)
    throw Error('ECONOMIC_WINDOW_TOO_SHORT');
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(daily.activityId))
    throw Error('ECONOMIC_ACTIVITY_INVALID');
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(source))
    throw Error('ECONOMIC_SOURCE_INVALID');
  const slots = join(dirname(config.dailyDispatchPath), 'slots');
  const newSlots = !existsSync(slots);
  mkdirSync(slots, { recursive: true, mode: 0o700 });
  const slot = join(slots, source);
  const newSlot = !existsSync(slot);
  mkdirSync(slot, { recursive: true, mode: 0o700 });
  for (const path of [slots, slot]) {
    const stat = lstatSync(path);
    if (!stat.isDirectory() || stat.isSymbolicLink() || stat.uid !== process.getuid() ||
        (stat.mode & 0o077)) throw Error('ECONOMIC_SLOT_SCOPE');
  }
  for (const path of [newSlots && dirname(slots), newSlot && slots].filter(Boolean)) {
    const fd = openSync(path, 'r');
    try { fsyncSync(fd); } finally { closeSync(fd); }
  }
  const claim = join(slot, 'economic-claimed.json');
  const fingerprint = preparationFingerprint(config.prepareCommand);
  if (existsSync(claim)) {
    const prior = readJson(claim);
    if (prior.source !== source || prior.activityId !== daily.activityId ||
        prior.mandateId !== daily.mandateId || prior.participantId !== daily.participantId ||
        prior.commandFingerprint !== fingerprint ||
        prior.authorizationId !== authorizationId(budget.authorization)) throw Error('ECONOMIC_CLAIM_CHANGED');
    if (!existsSync(join(slot, 'prepared.json'))) throw Error('COGNITIVE_RESULT_UNCERTAIN');
    return 'REUSE_PREPARED';
  }
  if (existsSync(join(slot, 'claimed.json'))) throw Error('COGNITIVE_RESULT_UNCERTAIN');
  const used = countPreparationClaims(dirname(config.dailyDispatchPath), budget);
  if (used >= budget.remaining) throw Error('COGNITIVE_BUDGET_EXHAUSTED');
  const fd = openSync(claim, 'wx', 0o600);
  try {
    writeFileSync(fd, JSON.stringify({ source, activityId: daily.activityId,
      mandateId: daily.mandateId,
      participantId: daily.participantId, commandFingerprint: fingerprint,
      attemptId: attemptId ?? null, jobLabel: jobLabel ?? null,
      authorizationId: authorizationId(budget.authorization),
      claimedAt: new Date(now).toISOString() }));
    fsyncSync(fd);
  } finally { closeSync(fd); }
  const dirFd = openSync(slot, 'r');
  try { fsyncSync(dirFd); } finally { closeSync(dirFd); }
  return 'CLAIMED';
}

export function staticPreparation(config, daily) {
  if (config.deterministicFixture !== true || daily.agent !== 'declarado' ||
      daily.inferenceMode !== undefined || config.executorKind)
    throw Error('COGNITIVE_STATIC_PREPARATION_DENIED');
  if (config.prepareText && config.prepareCommit)
    return { text: config.prepareText, commit: config.prepareCommit };
  throw Error('PREPARE_NOT_CONFIGURED');
}

async function main() {
const configPath = arg('config');
const discoverOnly = process.argv.includes('--discover-only');
const preflightOnly = process.argv.includes('--preflight-only');
const recoveryOnly = process.argv.includes('--recovery-only');
if (!configPath || !isAbsolute(configPath)) {
  console.error('TICK_CONFIG_REQUIRED');
  process.exit(2);
}

const config = readJson(configPath);
const isHermesExecutor = config.executorKind === 'Hermes' || config.executor === 'Hermes';
const attemptId = arg('attempt-id') ?? process.env.DIGITAP_ATTEMPT_ID ?? randomUUID();
const supervisorPid = process.env.DIGITAP_SUPERVISOR_PID ?? null;
const supervisorPpid = process.env.DIGITAP_SUPERVISOR_PPID ?? null;
const jobLabel = process.env.DIGITAP_JOB_LABEL ?? arg('job-label') ?? null;
const at = new Date().toISOString();
const cycleId = process.env.DD01_CYCLE_ID || null;
const daily = readJson(config.dailyDispatchPath);
if (config.executorKind === 'PNG') {
  if (daily.agent !== 'declarado' || daily.externalInferenceAuthorized !== false ||
      daily.inferenceMode || daily.model || config.prepareStdin !== true ||
      config.prepareCommand?.length !== 4 || config.prepareCommand[0] !== process.execPath ||
      config.prepareCommand[1] !== fileURLToPath(new URL('./coder-executor.mjs', import.meta.url)) ||
      config.prepareCommand[2] !== configPath || config.prepareCommand[3] !== config.coderConfigPath ||
      ['agent', 'participantId', 'activityId', 'mandateId', 'purpose', 'commit', 'expiresAt',
        'externalInferenceAuthorized'].some(key => config[key] !== daily[key]) ||
      !config.allowedSourceId || readPrivateBudget(config.coderConfigPath).source !== config.allowedSourceId)
    throw Error('PNG_DISPATCH_SCOPE');
}
const window = {
  startsAt: daily.startsAt ?? null,
  expiresAt: daily.expiresAt ?? null,
  mandateId: daily.mandateId ?? null,
};
const budget = config.budgetFile && existsSync(config.budgetFile) ? readJson(config.budgetFile) : null;
const budgetExhausted = Boolean(budget && (budget.exhausted === true || Number(budget.remaining) <= 0));
const revoked = Boolean(config.revokeFile && existsSync(config.revokeFile));
const noveltySeen = Boolean(config.noveltyFile && existsSync(config.noveltyFile));
const budgetInfo = budget ? {
  exhausted: budget.exhausted === true,
  remaining: budget.remaining ?? null,
} : null;
const base = {
  at,
  tick: 'dd01-wake',
  attemptId,
  tickPid: process.pid,
  tickPpid: process.ppid,
  supervisorPid,
  supervisorPpid,
  jobLabel,
  jobLabelSource: 'declared-config',
  pidProvenance: { tick: 'observed', supervisor: 'declared-env' },
  launchdJob: { label: jobLabel, verified: false },
  cycleId,
  window,
  budget: budgetInfo,
  dailyDispatchPath: config.dailyDispatchPath,
  noveltySeen,
  budgetExhausted,
  revoked,
};

// Sidecar in the existing result directory. Progress never replaces the
// terminal receipt, and an observation failure cannot stop execution.
let observationSource = null;
const progress = (stage, source = null) => {
  try {
    if (!isAbsolute(config.resultFile)) return;
    writeAtomic(config.resultFile + '.progress', { status: 'TICK_PROGRESS', stage, source, attemptId,
      observedAt: new Date().toISOString(), tickPid: process.pid, tickPpid: process.ppid,
      supervisorPid, activityId: daily.activityId, participantId: daily.participantId,
      mandateId: daily.mandateId });
  } catch { /* Best-effort telemetry; terminal persistence remains mandatory. */ }
};
progress('TICK_ENTERED');

const finish = (result) => {
  writeAtomic(config.resultFile, result);
  appendLog(config.logFile, result);
  if (result.status === 'RESULT_RECORDED' || result.status === 'RECEIPT_COLLISION') {
    console.log(JSON.stringify(result));
  }
  process.exit(0);
};

if (config.executorKind !== 'PNGDaily' && budgetExhausted && !discoverOnly && !preflightOnly && !recoveryOnly) {
  finish({
    ...base,
    status: 'BUDGET_EXHAUSTED',
    contribution: null,
    entryId: null,
    repeated: null,
    observedEntryId: null,
    writeUncertain: null,
    reason: null,
  });
}

mkdirSync(config.workdir, { recursive: true, mode: 0o700 });
chmodSync(config.workdir, 0o700);

// The Journal is part of the private dispatch directory; create it with the
// same restrictive mode before the dispatcher reads it.
const dailyDir = dirname(config.dailyDispatchPath);
const journalDir = join(dailyDir, 'journal');
mkdirSync(journalDir, { recursive: true, mode: 0o700 });
chmodSync(journalDir, 0o700);

const hermes = createHermesClient({
  clientOrigin: config.clientOrigin,
  agent: daily.agent,
  declaration: config.declaration,
  purpose: config.purpose || 'responder',
  workdir: config.workdir,
  clientScript: config.clientScript,
  python: config.python,
  deadlineSeconds: config.deadlineSeconds || 3600,
});

if (config.executorKind === 'PNGDaily') {
  if (revoked) return finish({ ...base, status: 'AUTHORITY_DENIED' });
  try {
    return finish({ ...base, ...await dispatchDailyPng(dailyDir, { config, daily, client: hermes,
      attemptId, recoveryOnly, discoverOnly: discoverOnly || preflightOnly }) });
  } catch (error) {
    const reason = /^[A-Z0-9_]+$/.test(error.message) ? error.message : 'PNG_DAILY_BLOCKED';
    return finish({ ...base, status: 'ERROR', reason });
  }
}

// The tick never treats a GitHub novelty as authority. The only eligibility
// source is client.list() under the daily mandate; a revoke file makes the
// same list surface return AUTHORITY_DENIED so the dispatcher records it.
const dynamic = config.executorKind === 'LocalUDS' || daily.operationAuthority === 'ale-uds-v1';
if (dynamic !== (process.env.DIGITAP_ALE_UDS === '1')) throw Error('UDS_PROFILE_MISMATCH');
if (dynamic) validateProfile(config, daily);
if (recoveryOnly && !dynamic) throw Error('RECOVERY_SCOPE');
const responseExecutor = config.responseExecutor ?? 'llama-uds';
if (dynamic && isHermesExecutor && responseExecutor === 'llama-uds') throw Error('EXECUTOR_SELECTOR_REQUIRED');
const authority = dynamic ? authorizedClient(hermes,daily,responseExecutor) : null;
const client = {
  ...hermes,
  async operate(action,source,mandate) {
    if (authority && action.action==='contribute') {
      if (config.revokeFile && existsSync(config.revokeFile)) throw Error('AUTHORITY_DENIED');
      const claim=readPrivateBudget(join(dailyDir,'slots',source,'economic-claimed.json'));
      if (claim.source!==source || claim.mandateId!==mandate || !claim.attemptId)
        throw Error('ALE_CLAIM_MISSING');
      action={...action,aleAttempt:claim.attemptId,
        ...(responseExecutor==='llama-uds'?{}:{aleExecutor:responseExecutor})};
    }
    return hermes.operate(action,source,mandate);
  },
  async list() {
    if (revoked) return { status: 'AUTHORITY_DENIED' };
    return authority ? authority.list() : hermes.list();
  },
};

// Opt-in only. Bound the telemetry request; failure cannot stop work.
const reportObservation = observationReporter(
  (event, source) => hermes.reportObservation(event,source,daily.mandateId), attemptId, source =>
    config.remoteObservability === true && !!source && !revoked &&
    !(config.revokeFile && existsSync(config.revokeFile)) &&
    Date.parse(daily.expiresAt)-Date.now() >= 5000);
const report = (phase, source) => {
  observationSource = source;
  reportObservation(phase, source);
};
const prepare = async (receipt, intent) => {
  progress('DEMAND_RECEIVED', intent.source);
  report('RECEIVED', intent.source);
  if (config.prepareCommand) {
    const hermesExecutor = isHermesExecutor;
    const coderExecutor = ['Aider', 'PNG'].includes(config.executorKind);
    const hermesAuth = hermesExecutor ? { ...loadHermesAuthorization(config.hermesAuthorizationFile),
      requestText: receipt?.request?.text } : null;
    if (hermesExecutor) {
      if (config.prepareStdin !== true ||
          hermesAuth.budgetFile !== config.budgetFile ||
          hermesAuth.dispatchDir !== dailyDir) throw Error('HERMES_COMMAND_SCOPE');
      assertHermesDailyScope(hermesAuth, receipt, intent, daily);
      const priorPreflight = readJson(join(dailyDir, 'slots', intent.source, 'preflight.json'));
      if (priorPreflight.gates?.E7 !== 'SANDBOX_PROBES_PASS_NO_INFERENCE' ||
          priorPreflight.technicalReadiness !== HERMES_ROUTE_RECONCILIATION ||
          priorPreflight.source !== intent.source ||
          priorPreflight.technical?.commandFingerprint !==
            (hermesAuth.budget.authorization?.executorFingerprint ??
              hermesAuth.budget.executorFingerprint)) throw Error('HERMES_E7_UNQUALIFIED');
    } else if (!existsSync(join(dailyDir, 'slots', intent.source, 'prepared.json'))) {
      const localPreflight = coderExecutor
        ? preflightCoder({ ...daily, ...config }, receipt, intent)
        : daily.inferenceMode === 'llama-uds'
        ? await preflightLlamaUnitDaily(dailyDir, receipt, intent)
        : preflightLocalCodexDaily(dailyDir, receipt, intent);
      if (config.executorKind !== 'PNG' && localPreflight.serverContainment !== 'QUALIFIED' &&
          !(daily.inferenceMode === 'llama-uds' &&
            localPreflight.serverContainment === 'STATIC_UDS_PROBES_NO_INFERENCE'))
        throw Error('OLLAMA_SERVER_E7_UNVERIFIED');
    }
    if (authority && !existsSync(join(dailyDir,'slots',intent.source,'economic-claimed.json'))) {
      assertPreparationBudget(config,daily);
      if (config.revokeFile && existsSync(config.revokeFile)) throw Error('AUTHORITY_DENIED');
      await authority.reserve(receipt,attemptId);
      if (config.revokeFile && existsSync(config.revokeFile)) throw Error('AUTHORITY_DENIED');
    }
    const claim = claimPreparationBudget(config, daily, intent.source, Date.now(), attemptId, jobLabel);
    if (claim === 'REUSE_PREPARED') {
      const preparedPath = join(dailyDir, 'slots', intent.source, 'prepared.json');
      const prepared = hermesExecutor
        ? validateHermesPrepared(hermesAuth, preparedPath)
        : coderExecutor ? validateCoderPrepared({ ...daily, ...config }, preparedPath)
          : readJson(preparedPath);
      if (!prepared?.text || !prepared?.commit) throw Error('COGNITIVE_RESULT_UNCERTAIN');
      return { text: prepared.text, commit: prepared.commit };
    }
    if (claim !== 'CLAIMED') throw Error('COGNITIVE_CLAIM_STATE');
    progress('PREPARATION_REQUESTED', intent.source);
    report('PREPARATION_REQUESTED', intent.source);
    const invoked = spawnSync(config.prepareCommand[0], [
      ...config.prepareCommand.slice(1),
      ...(config.prepareStdin === true ? [] : [JSON.stringify({ receipt, intent })]),
    ], { encoding: 'utf8', timeout: 120000, env: {
      ...process.env,
      DIGITAP_ATTEMPT_ID: attemptId,
      DIGITAP_SUPERVISOR_PID: supervisorPid ?? '',
      DIGITAP_SUPERVISOR_PPID: supervisorPpid ?? '',
      DIGITAP_JOB_LABEL: jobLabel ?? '',
      DIGITAP_BUDGET_FILE: config.budgetFile ?? '',
      ...(dynamic ? {DIGITAP_ALE_TICK_CONFIG: configPath} : {}),
      ...(config.prepareCommand ? { DIGITAP_COMMAND_FINGERPRINT: preparationFingerprint(config.prepareCommand) } : {}),
    },
      ...(config.prepareStdin === true ? { input: JSON.stringify({ receipt, intent }) } : {}) });
    if (invoked.error || invoked.status !== 0) {
      throw Error(invoked.error?.message || invoked.stderr?.trim() || 'PREPARE_FAILED');
    }
    const out = JSON.parse(invoked.stdout);
    if (!out?.text || !out?.commit) throw Error('PREPARE_OUTPUT_INVALID');
    progress('PREPARED', intent.source);
    report('PREPARED', intent.source);
    return { text: out.text, commit: out.commit };
  }
  return staticPreparation(config, daily);
};

let result;
try {
  const discoveryProfile = process.env.DIGITAP_HERMES_DISCOVERY === '1';
  if (discoveryProfile && (config.executorKind !== 'Hermes' || !(discoverOnly || preflightOnly)))
    throw Error('HERMES_DISCOVERY_ONLY');
  const allowedSourceId = discoveryProfile
    ? authorizedSource(config, daily, loadHermesAuthorization(config.hermesAuthorizationFile))
    : config.allowedSourceId;
  if (preflightOnly) {
    const selected = await dispatchDailyBeta(dailyDir, { client, prepare, deterministicPng: config.executorKind === 'PNG' && !!config.prepareCommand, now: () => Date.now(),
      discoverOnly: true, allowedSourceId, attemptId: null,
      executor: config.executor ?? config.executorKind });
    if (selected.status !== 'DISCOVERED') result = selected;
    else {
      const receipt = await client.operate({ action: 'read' }, selected.source, daily.mandateId);
      const intent = { source: selected.source, mandateId: daily.mandateId,
        expiresAt: Date.parse(daily.expiresAt), commit: daily.commit };
      const hermesAuth = isHermesExecutor
        ? { ...loadHermesAuthorization(config.hermesAuthorizationFile),
          requestText: receipt?.request?.text } : null;
      const technical = hermesAuth
        ? { ...assertHermesDailyScope(hermesAuth, receipt, intent, daily),
          ...preflightHermesIsolation(hermesAuth) }
        : ['Aider', 'PNG'].includes(config.executorKind)
          ? preflightCoder({ ...daily, ...config }, receipt, intent)
        : daily.inferenceMode === 'llama-uds'
          ? await preflightLlamaUnitDaily(dailyDir, receipt, intent)
          : preflightLocalCodexDaily(dailyDir, receipt, intent);
      let economicStatus = 'READY';
      try {
        const budget = assertPreparationBudget(config, daily);
        if (daily.inferenceMode === 'llama-uds' &&
            Math.min(Date.parse(daily.expiresAt), Date.parse(budget.authorization.expiresAt)) - Date.now() < 125000)
          throw Error('ECONOMIC_WINDOW_TOO_SHORT');
      }
      catch { economicStatus = 'HOLD_NO_CURRENT_AUTHORIZATION'; }
      const hermesRouteReconciliation = hermesAuth && technical.gatewayRouteVerified !== true;
      const technicalReadiness = config.executorKind === 'PNG' ? 'READY' : config.executorKind === 'Aider'
        ? 'HOLD_CODER_SERVER_E7_UNVERIFIED'
        : hermesRouteReconciliation
        ? HERMES_ROUTE_RECONCILIATION
        : !hermesAuth && technical.serverContainment !== 'QUALIFIED' &&
            !(daily.inferenceMode === 'llama-uds' &&
              technical.serverContainment === 'STATIC_UDS_PROBES_NO_INFERENCE')
          ? 'HOLD_OLLAMA_SERVER_E7_UNVERIFIED' : 'READY';
      const workKey = arg('work-key');
      if (!/^[a-f0-9]{64}$/.test(workKey ?? '')) throw Error('PREFLIGHT_KEY_INVALID');
      const sourceSlot = join(dailyDir, 'slots', selected.source);
      const claimState = preflightClaimState(sourceSlot);
      writeAtomic(join(dailyDir, 'slots', selected.source, 'preflight.json'), {
        source: selected.source, activityId: daily.activityId, mandateId: daily.mandateId,
        participantId: daily.participantId, purpose: daily.purpose, workKey,
        at: new Date().toISOString(), technical, economicStatus, technicalReadiness,
        executionStatus: 'NOT_EXECUTED',
        gates: {
          E1: 'AUTHENTICATED_LIST_READ', E2: 'SOURCE_ACTIVITY_MATCH',
          E3: 'DISTINCT_PARTICIPANT', E4: 'MANDATE_PURPOSE_SCOPE_VALID',
          E5: 'ELIGIBLE_SELECTED_UNCLAIMED', E6: config.executorKind === 'PNG' ? 'DETERMINISTIC_PNG' : 'LOCAL_MODEL_READY_STATIC',
          E7: config.executorKind === 'PNG' ? 'DETERMINISTIC_BUILD_JAIL' : config.executorKind === 'Aider'
            ? 'CODER_CLIENT_ONLY_SERVER_UNVERIFIED'
            : hermesAuth
            ? 'SANDBOX_PROBES_PASS_NO_INFERENCE'
            : !hermesAuth && technical.serverContainment !== 'QUALIFIED'
              ? daily.inferenceMode === 'llama-uds'
                ? 'LLAMA_UDS_STATIC_NO_INFERENCE'
                : 'OLLAMA_CLIENT_ONLY_SERVER_UNVERIFIED'
              : 'SANDBOX_PROBES_PASS_NO_INFERENCE',
          E8: economicStatus,
          E9: 'READ_ALLOWED_NO_GATE_CHANGE', E10: claimState,
        },
      });
      const preflightReady = economicStatus === 'READY' &&
        (technicalReadiness === 'READY' || technicalReadiness === HERMES_ROUTE_RECONCILIATION);
      result = { status: preflightReady
        ? (technicalReadiness === HERMES_ROUTE_RECONCILIATION
          ? 'PREFLIGHT_READY_WITH_ROUTE_RECONCILIATION' : 'PREFLIGHT_READY')
        : 'PREFLIGHT_HOLD',
        source: selected.source, workKey, economicStatus, technicalReadiness };
    }
  } else result = await dispatchDailyBeta(dailyDir, { client, prepare, deterministicPng: config.executorKind === 'PNG' && !!config.prepareCommand, now: () => Date.now(),
    discoverOnly, recoveryOnly, allowedSourceId, attemptId,
    executor: config.executor ?? config.executorKind });
  result = journalResultSource(result, new StateStore(dailyDir).read(), observationSource);
} catch (error) {
  const denied = /^(PARTICIPANT_SCOPE|AUTHORITY_DENIED|PROVENANCE_DENIED|MCP_AUTHORITY_DENIED|READ_DENIED|RECOVER_DENIED|DAILY_AUTHORITY_SCOPE|DAILY_TASK_SCOPE)$/.test(error?.message || '');
  const failed = {
    ...base,
    status: denied ? 'AUTHORITY_DENIED' : 'ERROR',
    reason: error?.message || String(error),
    contribution: null,
    entryId: null,
    repeated: null,
    observedEntryId: null,
    writeUncertain: null,
  };
  if (observationSource) report('BLOCKED', observationSource);
  writeAtomic(config.resultFile, failed);
  appendLog(config.logFile, failed);
  if (denied) {
    console.log(JSON.stringify(failed));
    process.exit(0);
  }
  console.error(`${failed.status}: ${failed.reason}`);
  process.exit(1);
}

if (observationSource && result.source === observationSource) {
  report(result.status === 'RESULT_RECORDED' ? 'FINISHED' : 'BLOCKED', observationSource);
}
finish({
  ...base,
  status: result.status,
  contribution: result.contribution ?? null,
  entryId: result.entryId ?? result.contribution ?? null,
  repeated: result.repeated ?? null,
  observedEntryId: result.observedEntryId ?? null,
  writeUncertain: result.writeUncertain ?? null,
  reason: result.reason ?? null,
  ...(result.source ? { source: result.source } : {}),
  ...(preflightOnly ? { workKey: result.workKey ?? null,
    economicStatus: result.economicStatus ?? null } : {}),
});
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

