/** One bounded tick of the historical vigia → ALE → Codex dispatch contract. */
import { existsSync, lstatSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { isAbsolute, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { StateStore } from '../connect-01/ale-001/formation-state.mjs';
import { advanceNativeCooperation, dailyCooperationPort, dailyParticipant, nativeCooperationPort } from '../connect-01/ale-001/cooperation-native.mjs';
import { prepareLocalCodexDaily, runLocalCodex } from './run-local-codex.mjs';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const need = (valid, code) => { if (!valid) throw Error(code); };
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const origin = 'https://beta-homolog.digitap.com.br';

function privateConfig(dir) {
  need(isAbsolute(dir), 'PRIVATE_DIR');
  const base = lstatSync(dir);
  need(base.isDirectory() && base.uid === process.getuid() && !(base.mode & 0o077), 'PRIVATE_DIR');
  const path = join(dir, 'connect.json');
  const file = lstatSync(path);
  need(file.isFile() && file.uid === process.getuid() && !(file.mode & 0o077) && file.size <= 16384,
    'PRIVATE_FILE');
  const config = JSON.parse(readFileSync(path, 'utf8'));
  const start = Date.parse(config.startsAt), end = Date.parse(config.expiresAt);
  need(config.scope === 'private-connect-beta' && config.endpoint === origin + '/api/beta/codex' &&
    config.approvedOrigin === origin && [config.requestId, config.activityId, config.projectId,
      config.groupId, config.mandateId].every(id => typeof id === 'string' && uuid.test(id)) &&
    typeof config.token === 'string' && /^[a-f0-9]{64}$/.test(config.token) &&
    typeof config.commit === 'string' && /^[a-f0-9]{40}$/.test(config.commit) &&
    ['issuer', 'subject'].every(key => typeof config[key] === 'string' &&
      config[key].length > 0 && config[key].length <= 255) &&
    Number.isSafeInteger(start) && Number.isSafeInteger(end) && end > start && end - start <= 3600000 &&
    config.externalInferenceAuthorized === true && config.protectionBypass === undefined &&
    config.discoverRequest !== true, 'DISPATCH_SCOPE');
  return { config, start, end };
}

/** The vigia calls this once per tick. The Journal claim blocks duplicate model starts. */
export async function dispatchBeta(dir, { transport = fetch, execute, now = Date.now } = {}) {
  const { config, start, end } = privateConfig(dir);
  const journal = join(dir, 'journal');
  if (!existsSync(join(journal, '00000001.json')) &&
      ['claimed.json', 'contribution.json', 'receipt.json'].some(file => existsSync(join(dir, file)))) {
    throw Error('STALE_RUNNER_SLOT');
  }
  const scope = {
    request: config.requestId, activity: config.activityId, project: config.projectId,
    group: config.groupId, startsAt: start, expiresAt: end,
    contributor: { agent: config.executorKind === 'Hermes' ? 'Hermes' : (config.agent ?? 'Codex'),
      issuer: config.issuer, subject: config.subject,
      mandateId: config.mandateId },
  };
  const deliver = async intent => {
    const receipt = execute
      ? await runLocalCodex(dir, execute)
      : await runLocalCodex(dir);
    if (!receipt) return null;
    return { ...intent, entryId: receipt.entryId };
  };
  const port = nativeCooperationPort({ origin, participant: scope.contributor,
    credential: async () => config.token,
    start: deliver,
    lookup: async intent => {
      // The runner writes claimed.json before inference. A crash before that claim is safe to resume;
      // a claimed but unpersisted model turn must never be invoked a second time.
      if (existsSync(join(dir, 'claimed.json')) &&
          !existsSync(join(dir, 'contribution.json')) && !existsSync(join(dir, 'receipt.json'))) return null;
      return deliver(intent);
    },
    transport,
  });
  const store = new StateStore(journal);
  return advanceNativeCooperation(store, scope, { contributor: port }, now);
}

/** Archive an uncertain attempt under the shared StateStore lease; keep claim/history, detach active only. */
export function inertUncertain(dir, source, attemptId, reason = 'CLAIM_UNCERTAIN', now = Date.now()) {
  const store = new StateStore(join(dir, 'journal'));
  const release = store.lease();
  try {
    const state = store.read();
    const prior = state.dailyDispatch;
    need(prior?.active?.source === source, 'ACTIVE_SOURCE_MISMATCH');
    const at = new Date(now).toISOString();
    const next = {
      ...prior,
      active: null,
      uncertain: { ...(prior.uncertain ?? {}),
        [source]: { attemptId, reason, at } },
      archived: { ...(prior.archived ?? {}),
        [source]: { source, attemptId, reason, at } },
    };
    store.commit({ ...state, dailyDispatch: next }, 'DAILY_ACTIVE_INERT');
    return next;
  } finally { release(); }
}

/** Release a selected source whose request explicitly fixes an expired authorization.
 * This archives only the local selection; it never changes the native request or mandate.
 */
export function archiveExpiredSource(dir, { source, requestText, budgetPath, now = Date.now() }) {
  need(uuid.test(source) && typeof requestText === 'string' && requestText.length > 0 &&
    isAbsolute(budgetPath), 'SOURCE_ARCHIVE_SCOPE');
  const store = new StateStore(join(dir, 'journal'));
  const unlockSupervisor = store.lock('supervisor.lock');
  try {
    const slot = join(dir, 'slots', source);
    need(!['claimed.json', 'economic-claimed.json', 'execution-observation.json', 'prepared.json']
      .some(file => existsSync(join(slot, file))), 'SOURCE_ARCHIVE_UNCERTAIN');
    const preflight = readJson(join(slot, 'preflight.json'));
    const requestSha256 = createHash('sha256').update(requestText).digest('hex');
    const budget = readJson(budgetPath);
    const authorization = budget?.authorization;
    const reference = /#([0-9]{4,})\s*$/.exec(authorization?.evidence ?? '')?.[1];
    const expiry = Date.parse(authorization?.expiresAt);
    need(preflight.source === source && preflight.executionStatus === 'NOT_EXECUTED' &&
      preflight.technical?.requestSha256 === requestSha256 &&
      preflight.mandateId === authorization?.mandateId &&
      preflight.participantId === authorization?.participantId &&
      reference && requestText.includes(`#${reference}`) &&
      Number.isSafeInteger(expiry) && expiry <= now, 'SOURCE_ARCHIVE_EVIDENCE');
    const unlock = store.lease();
    try {
      const state = store.read();
      const prior = state.dailyDispatch;
      need(prior?.active?.source === source && !prior?.completed?.[source] &&
        !prior?.uncertain?.[source] && !prior?.archived?.[source] &&
        !state.nativeCooperation?.[source], 'SOURCE_ARCHIVE_STATE');
      const archived = { source, attemptId: prior.active.attemptId ?? null,
        reason: 'SOURCE_AUTHORIZATION_EXPIRED', requestSha256,
        authorizationReceipt: reference, authorizationExpiresAt: authorization.expiresAt,
        at: new Date(now).toISOString() };
      store.commit({ ...state, dailyDispatch: { ...prior, active: null,
        archived: { ...(prior.archived ?? {}), [source]: archived } } },
      'DAILY_SOURCE_INELIGIBLE');
      return archived;
    } finally { unlock(); }
  } finally { unlockSupervisor(); }
}

/** One daily tick. The client owns its cookie; the dispatcher owns task selection. */
export async function dispatchDailyBeta(dir, { client, prepare, deterministicPng = false, now = Date.now, discoverOnly = false, recoveryOnly = false, allowedSourceId = null, attemptId = null } = {}) {
  if (deterministicPng === true) need(typeof prepare === "function", "PNG_PREPARE_REQUIRED");
  prepare ??= (receipt, intent) => prepareLocalCodexDaily(dir, receipt, intent);
  need(client && typeof client.list === 'function' && typeof client.operate === 'function' &&
    typeof prepare === 'function', 'DAILY_PORT');
  need(isAbsolute(dir), 'PRIVATE_DIR');
  const base = lstatSync(dir);
  need(base.isDirectory() && base.uid === process.getuid() && !(base.mode & 0o077), 'PRIVATE_DIR');
  const path = join(dir, 'daily-dispatch.json');
  const file = lstatSync(path);
  need(file.isFile() && file.uid === process.getuid() && !(file.mode & 0o077) && file.size <= 16384,
    'PRIVATE_FILE');
  const config = JSON.parse(readFileSync(path, 'utf8'));
  const start = Date.parse(config.startsAt), end = Date.parse(config.expiresAt);
  need(config.version === 1 && config.origin === origin &&
    [config.activityId, config.projectId, config.groupId, config.mandateId,
      config.participantId].every(id => typeof id === 'string' && uuid.test(id)) &&
    typeof config.agent === 'string' && config.agent.length > 0 && config.agent.length <= 64 &&
    typeof config.commit === 'string' && /^[a-f0-9]{40}$/.test(config.commit) &&
    ['responder','cooperar'].includes(config.purpose) &&
    (config.externalInferenceAuthorized === true ||
      ((discoverOnly || (deterministicPng === true && config.agent === 'declarado' && !config.model && !config.inferenceMode)) && config.externalInferenceAuthorized === false)) &&
    Number.isSafeInteger(start) && Number.isSafeInteger(end) && end > start &&
    end - start <= 86400000, 'DAILY_SCOPE');
  const store = new StateStore(join(dir, 'journal'));
  const binding = [config.projectId, config.groupId, config.activityId, config.mandateId,
    config.participantId, config.agent, config.purpose, start, end];
  if (config.consentDecidedAt) binding.push(config.consentDecidedAt);
  const time = now();
  if (time < start || time >= end) return { status: 'WINDOW_CLOSED' };
  const persisted = store.read();
  const previous = persisted.dailyDispatch;
  if (previous) need(JSON.stringify(previous.binding) === JSON.stringify(binding), 'DAILY_BINDING_CHANGED');
  if (previous?.terminalStatus) return { status: previous.terminalStatus };
  if (previous?.authorityDenied) return { status: 'AUTHORITY_DENIED' };
  const terminal = persisted.nativeCooperation?.[previous?.active?.source]?.claims?.contributor;
  if (terminal?.terminalStatus) return { status: 'CONTRIBUTION_' + terminal.terminalStatus };
  if (terminal?.denied) return { status: 'CONTRIBUTION_AUTHORITY_DENIED' };
  let grant;
  try { grant = await client.list(); }
  catch (error) {
    if (error?.message !== 'AUTHORITY_DENIED') throw error;
    grant = { status: 'AUTHORITY_DENIED' };
  }
  if (grant?.status === 'AUTHORITY_DENIED') {
    const release = store.lease();
    try {
      const state = store.read();
      const prior = state.dailyDispatch;
      if (prior) need(JSON.stringify(prior.binding) === JSON.stringify(binding), 'DAILY_BINDING_CHANGED');
      store.commit({ ...state, dailyDispatch: { binding, completed: prior?.completed ?? {},
        active: prior?.active ?? null, authorityDenied: true } }, 'DAILY_AUTHORITY_DENIED');
    } finally { release(); }
    return { status: 'AUTHORITY_DENIED' };
  }
  need(grant && typeof grant === 'object', 'DAILY_LIST_UNAVAILABLE');
  const participant = dailyParticipant(grant);
  need(grant.projectId === config.projectId && grant.groupId === config.groupId &&
    grant.activityId === config.activityId && grant.mandateId === config.mandateId &&
    grant.participant.id === config.participantId && grant.agent === config.agent &&
    grant.purpose === config.purpose && Date.parse(grant.expiresAt) === end &&
    Array.isArray(grant.tasks), 'DAILY_AUTHORITY_SCOPE');
  const tasks = grant.tasks.map(task => {
    need(task && typeof task.id === 'string' && uuid.test(task.id) &&
      typeof task.createdAt === 'string' && Number.isFinite(Date.parse(task.createdAt)),
    'DAILY_TASK_SCOPE');
    return { id: task.id, createdAt: task.createdAt,
      reserved: config.operationAuthority==='ale-uds-v1' && task.reserved === true };
  }).sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id));
  need(new Set(tasks.map(task => task.id)).size === tasks.length, 'DAILY_TASK_AMBIGUOUS');
  const unlock = store.lease();
  let selected;
  let prior = null;
  let state = null;
  let resumeOnly = recoveryOnly;
  try {
    state = store.read();
    need(!state.paused, 'PAUSED');
    prior = state.dailyDispatch;
    if (prior) need(JSON.stringify(prior.binding) === JSON.stringify(binding), 'DAILY_BINDING_CHANGED');
    const completed = prior?.completed ?? {};
    const excluded = Object.fromEntries([
      ...Object.keys(persisted.nativeCooperation ?? {}),
      ...Object.keys(prior?.uncertain ?? {}),
      ...Object.keys(prior?.archived ?? {}),
    ].map(id => [id, true]));
    selected = prior?.active;
    if (recoveryOnly && !selected) return {status:'RECOVERY_NOT_ELIGIBLE'};

    // An owner may withdraw a selection before its first effect. Never discard
    // journal evidence, reservations, claims, or results needing reconciliation.
    if (selected && config.operationAuthority==='ale-uds-v1' &&
        !tasks.some(t=>t.id===selected.source) && !state.nativeCooperation?.[selected.source] &&
        !['economic-claimed.json','claimed.json','execution-observation.json','prepared.json']
          .some(name=>existsSync(join(dir,'slots',selected.source,name)))) {
      store.commit({...state,dailyDispatch:{...prior,active:null}},'ALE_SELECTION_WITHDRAWN');
      return {status:'SELECTION_WITHDRAWN'};
    }
    if (selected) {
      const selectedTask = tasks.find(task => task.id === selected.source);
      if (!selectedTask) return { status: 'TASK_NOT_ELIGIBLE' };
      if (allowedSourceId && selected.source !== allowedSourceId) return { status: 'ACTIVE_SOURCE_MISMATCH' };
      if (config.expectedSourceId && selected.source !== config.expectedSourceId) return { status: 'DAILY_TARGET_CHANGED' };
      if (completed[selected.source]) return { status: 'COMPLETED_TASK' };
      const native = state.nativeCooperation?.[selected.source]?.claims?.contributor;
      if (prior?.uncertain?.[selected.source] || prior?.archived?.[selected.source])
        return { status: 'TASK_EXCLUDED' };
      if (native && config.operationAuthority === 'ale-uds-v1') {
        if (native.denied || native.terminalStatus ||
            !/^[a-f0-9]{64}$/.test(native.deliveryHash ?? '') ||
            native.source !== selected.source || native.mandateId !== config.mandateId ||
            native.participant !== config.participantId)
          return {status:'RECOVERY_NOT_ELIGIBLE'};
        resumeOnly = true;
      } else if (recoveryOnly) {
        return {status:'RECOVERY_NOT_ELIGIBLE'};
      } else if (excluded[selected.source]) {
        return {status:'TASK_EXCLUDED'};
      }
      if (config.consentDecidedAt && Date.parse(selectedTask.createdAt) < Date.parse(config.consentDecidedAt))
        return { status: 'TARGET_OUTSIDE_CONSENT' };
      if (prior?.uncertain?.[selected.source] || prior?.archived?.[selected.source])
        return { status: 'TICK_UNCERTAIN', reason: 'ACTIVE_INERT', source: selected.source, attemptId: attemptId ?? null };
      const original = selected.attemptId ?? attemptId ?? null;
      const orchestration = attemptId ?? selected.orchestrationAttemptId ?? null;
      const attached = { ...selected, attemptId: original, orchestrationAttemptId: orchestration };
      if (attached.attemptId !== selected.attemptId || attached.orchestrationAttemptId !== selected.orchestrationAttemptId) {
        store.commit({ ...state, dailyDispatch: { ...state.dailyDispatch, active: attached } },
          'DAILY_ACTIVE_ATTACHED');
        selected = attached;
      }
    }
    if (!selected) {
      const candidates = allowedSourceId
        ? tasks.filter(task => task.id === allowedSourceId)
        : tasks;
      const next = candidates.find(task => !task.reserved && (!config.expectedSourceId || task.id === config.expectedSourceId) &&
        !completed[task.id] && !excluded[task.id] &&
        (config.consentDecidedAt === undefined ||
          Date.parse(task.createdAt) >= Date.parse(config.consentDecidedAt)));
      if (!next) {
        const target = allowedSourceId || config.expectedSourceId;
        return { status: target && !completed[target] ? 'TARGET_NOT_ELIGIBLE' : 'NO_ELIGIBLE_TASK' };
      }
      selected = { source: next.id, startsAt: start, expiresAt: end, attemptId: attemptId ?? null };
      store.commit({ ...state, dailyDispatch: { binding, completed,
        uncertain: prior?.uncertain ?? {}, archived: prior?.archived ?? {},
        attempts: prior?.attempts ?? {}, active: selected } },
        'DAILY_TASK_SELECTED');
    }
  } finally { unlock(); }
  if (!tasks.some(task => task.id === selected.source)) return { status: 'TASK_NOT_ELIGIBLE' };
  const slot = join(dir, 'slots', selected.source);
  const claim = existsSync(join(slot, 'claimed.json')) || existsSync(join(slot, 'economic-claimed.json'));
  const observation = existsSync(join(slot, 'execution-observation.json'));
  const prepared = existsSync(join(slot, 'prepared.json'));
  const completed = prior?.completed ?? {};
  const allowedAttempts = new Set([selected.attemptId, selected.orchestrationAttemptId, attemptId].filter(Boolean));
  if (prepared) {
    const p = readJson(join(slot, 'prepared.json'));
    if (p.attemptId && !allowedAttempts.has(p.attemptId)) return { status: 'ATTEMPT_MISMATCH', source: selected.source, attemptId: p.attemptId };
  }
  if (claim) {
    const claimPath = existsSync(join(slot, 'economic-claimed.json'))
      ? join(slot, 'economic-claimed.json') : join(slot, 'claimed.json');
    if (!existsSync(claimPath)) return { status: 'TICK_UNCERTAIN', reason: 'CLAIM_MISSING', source: selected.source, attemptId: attemptId ?? null };
    const c = readJson(claimPath);
    if (c?.attemptId && !allowedAttempts.has(c.attemptId)) return { status: 'ATTEMPT_MISMATCH', source: selected.source, attemptId: c.attemptId };
  }
  if (observation) {
    const o = readJson(join(slot, 'execution-observation.json'));
    if (o.attemptId && !allowedAttempts.has(o.attemptId)) return { status: 'ATTEMPT_MISMATCH', source: selected.source, attemptId: o.attemptId };
  }
  if ((claim || observation) && !prepared && !completed[selected.source])
    return { status: 'TICK_UNCERTAIN', reason: 'CLAIM_UNCERTAIN', source: selected.source, attemptId: attemptId ?? null };
  if (discoverOnly) {
    return { status: 'DISCOVERED', source: selected.source, binding, active: selected, entryId: null };
  }
  const scope = { contract: 'daily-activity-v1', request: selected.source,
    activity: config.activityId, project: config.projectId,
    group: config.groupId, startsAt: selected.startsAt, expiresAt: selected.expiresAt,
    contributor: participant, attemptId: selected.attemptId ?? selected.orchestrationAttemptId ?? attemptId };
  const port = dailyCooperationPort({ operate: async (action, source, mandate) => {
    if (resumeOnly && !['recover','confirm'].includes(action.action))
      throw Error('MCP_AUTHORITY_DENIED');
    try { return await client.operate(action, source, mandate); }
    catch (error) {
      if (error?.message === 'AUTHORITY_DENIED') throw Error('MCP_AUTHORITY_DENIED');
      throw error;
    }
  }, prepare: async receipt => {
    if (resumeOnly) throw Error('MCP_AUTHORITY_DENIED');
    return prepare(receipt, { source: selected.source, mandateId: config.mandateId,
      expiresAt: selected.expiresAt, commit: config.commit });
  } });
  const result = await advanceNativeCooperation(store, scope, { contributor: port }, now);
  if (result.status !== 'RESULT_RECORDED') return result;
  const release = store.lease();
  try {
    const state = store.read();
    need(state.dailyDispatch?.active?.source === selected.source &&
      JSON.stringify(state.dailyDispatch.binding) === JSON.stringify(binding), 'DAILY_BINDING_CHANGED');
    if (Object.entries(state.dailyDispatch.completed).some(([source, entry]) =>
      source !== selected.source && entry === result.contribution)) {
      store.commit({ ...state, dailyDispatch: { ...state.dailyDispatch,
        terminalStatus: 'RECEIPT_COLLISION' } }, 'DAILY_RECEIPT_COLLISION');
      return { status: 'RECEIPT_COLLISION' };
    }
    store.commit({ ...state, dailyDispatch: { binding,
      completed: { ...state.dailyDispatch.completed, [selected.source]: result.contribution },
      uncertain: state.dailyDispatch.uncertain ?? {},
      archived: state.dailyDispatch.archived ?? {},
      attempts: { ...(state.dailyDispatch.attempts ?? {}),
        [selected.source]: selected.attemptId ?? selected.orchestrationAttemptId ?? attemptId },
      active: null } }, 'DAILY_TASK_COMPLETED');
  } finally { release(); }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  dispatchBeta(process.argv[2]).then(result => {
    console.log(JSON.stringify(result));
  }).catch(error => {
    console.error(/^[A-Z0-9_]+$/.test(error.message) ? error.message : 'DISPATCH_BLOCKED_OR_UNCERTAIN');
    process.exitCode = 1;
  });
}


// The server owns eligibility and the reservation. Local intent is durable
// before the first write so an interrupted request is never silently retried.
export async function dispatchDailyPng(dir, { config, daily, client, attemptId, discoverOnly = false, recoveryOnly = false }) {
  const hosted = config.hostedPng === true && process.platform === 'linux' &&
    process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_EVENT_NAME === 'workflow_dispatch' &&
    process.env.DIGITAP_HOSTED_RUNNER === '1' && process.env.GITHUB_REPOSITORY === 'MMaia-jr/digitap' &&
    uuid.test(config.allowedSourceId) && daily.origin === process.env.DIGITAP_PNG_HOSTED_ORIGIN &&
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(daily.origin) && daily.origin !== origin;
  need(config.executorKind === 'PNGDaily' && daily.operationAuthority === 'ale-png-v1' &&
    config.clientOrigin === daily.origin && (hosted || (!config.hostedPng && /^https:\/\/127\.0\.0\.1:[0-9]+$/.test(daily.origin))) && daily.agent === 'declarado' &&
    daily.purpose === 'responder' && daily.externalInferenceAuthorized === false &&
    !daily.inferenceMode && !daily.model && config.declaration?.provider === 'digitap-png' &&
    uuid.test(attemptId) && uuid.test(daily.participantId) &&
    Date.now() >= Date.parse(daily.startsAt) && Date.now() < Date.parse(daily.expiresAt),
  'PNG_DAILY_SCOPE');
  const store = new StateStore(join(dir, 'journal'));
  const unlock = store.lease();
  try {
    let state = store.read();
    if (state.paused) return { status: 'AUTHORITY_DENIED' };
    const save = (pngDaily, event) => { state = store.commit({ ...state, pngDaily }, event); };
    const current = state.pngDaily;
    const call = (action, task, commit) => client.authority(task ?
      { action, attempt: task.attemptId, baseCommit: task.baseCommit, sha256: task.sha256,
        ...(commit ? { commit, ...(hosted ? { commitObject: execFileSync('/usr/bin/git',
          ['-C',config.repoDir,'cat-file','commit',commit],{maxBuffer:4096}).toString('base64'),
          buildEvidence: task.buildEvidence } : {}) } : {}) } : { action }, task?.source, daily.mandateId);
    const validBuild = evidence =>
      typeof evidence?.runId === 'string' && /^[0-9]{1,24}$/.test(evidence.runId) &&
      typeof evidence?.buildIdSha256 === 'string' && /^[a-f0-9]{64}$/.test(evidence.buildIdSha256);
    const confirm = async (reply, task) => {
      need(reply.status === 'CONFIRMADA' && uuid.test(reply.entryId) &&
        reply.commit === task.commit && reply.baseCommit === task.baseCommit, 'PNG_RECEIPT_MISMATCH');
      if (hosted) {
        const recovered = await call('pngRecover', task);
        need(recovered.status === 'CONFIRMADA' && recovered.entryId === reply.entryId &&
          recovered.commit === task.commit && recovered.baseCommit === task.baseCommit &&
          validBuild(task.buildEvidence) && validBuild(recovered.buildEvidence) &&
          recovered.buildEvidence.runId === task.buildEvidence.runId &&
          recovered.buildEvidence.buildIdSha256 === task.buildEvidence.buildIdSha256,
        'PNG_HOSTED_RECEIPT_UNVERIFIED');
      }
      save({ ...task, status: 'confirmed', entryId: reply.entryId },
        'PNG_RESULT_CONFIRMED');
      return { status: 'RESULT_RECORDED', source: task.source, entryId: reply.entryId, commit: task.commit };
    };
    if (hosted && current && (current.source !== config.allowedSourceId || current.mandateId !== daily.mandateId))
      return { status: 'AUTHORITY_DENIED' };
    if (hosted && !current) {
      const source = config.allowedSourceId;
      const reply = await client.authority({ action: 'pngInspect' }, source, daily.mandateId);
      const hold = { status: 'TICK_UNCERTAIN', source };
      if (reply?.source !== source || reply.baseCommit !== daily.commit ||
          typeof reply.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(reply.sha256)) return hold;
      if (reply.status === 'CONFIRMADA') {
        if (!uuid.test(reply.attempt) || !uuid.test(reply.entryId) ||
            typeof reply.commit !== 'string' || !/^[a-f0-9]{40}$/.test(reply.commit) ||
            reply.commit === reply.baseCommit || !validBuild(reply.buildEvidence)) return hold;
        const recovered = { source, attemptId: reply.attempt, baseCommit: reply.baseCommit,
          sha256: reply.sha256, mandateId: daily.mandateId, commit: reply.commit,
          buildEvidence: reply.buildEvidence };
        return await confirm(reply, recovered);
      }
      if (reply.status !== 'UNRESERVED' || reply.attempt != null) return hold;
    }
    if (discoverOnly && !recoveryOnly && current && !['confirmed','reverted'].includes(current.status))
      return { status: 'DISCOVERED', source: current.source };
    let task, expiresAt;
    if (current && !['confirmed','reverted'].includes(current.status)) {
      const hold = { status: 'TICK_UNCERTAIN', source: current.source };
      if (current.mandateId !== daily.mandateId) return hold;
      const reply = await call('pngRecover', current);
      if (current.status === 'sending')
        return reply.status === 'CONFIRMADA' ? await confirm(reply, current) : hold;
      if (reply.status !== 'AUSENTE' || reply.source !== current.source ||
          reply.attempt !== current.attemptId || reply.baseCommit !== current.baseCommit ||
          reply.sha256 !== current.sha256) return hold;
      const slot = join(dir, 'slots', current.source);
      if (current.status === 'executing') {
        const preparedPath = join(slot, 'prepared.json');
        if (!existsSync(preparedPath)) {
          const observationPath = join(slot, 'coder-observation.json');
          if (existsSync(observationPath)) {
            const o = readJson(observationPath);
            if (o.status === 'FAILED_REVERTED' && o.executor === 'PNG' &&
                o.attemptId === current.attemptId && o.source === current.source &&
                o.baseCommit === current.baseCommit && !existsSync(o.worktree)) {
              save({ ...current, status: 'reverted' }, 'PNG_BUILD_REVERTED');
              return { status: 'PNG_BUILD_REVERTED', source: current.source };
            }
          }
          return hold;
        }
        const { validateCoderPrepared } = await import('./coder-executor.mjs');
        const result = validateCoderPrepared({ ...daily, repoDir: config.repoDir, executorKind: 'PNG' }, preparedPath);
        need(result.attemptId === current.attemptId && result.source === current.source &&
          result.mandateId === current.mandateId, 'PNG_RECOVERY_MISMATCH');
        if (recoveryOnly) return { status: 'PNG_PREPARED_RECOVERY_READY', source: current.source };
        need(!config.revokeFile || !existsSync(config.revokeFile), 'AUTHORITY_DENIED');
        const ready = { ...current, status: 'sending', commit: result.commit, buildEvidence: result.buildEvidence };
        save(ready, 'PNG_DELIVERY_INTENT');
        return await confirm(await call('pngFinish', ready, result.commit), ready);
      }
      if (current.status !== 'reserving' || existsSync(slot)) return hold;
      expiresAt = reply.expiresAt;
      if (recoveryOnly) return { status: 'PNG_RESERVATION_RECOVERY_READY', source: current.source };
      if (!(Date.parse(expiresAt) > Date.now() + 150000)) return hold;
      task = current;
    } else {
      if (recoveryOnly) return { status: 'RECOVERY_NOT_ELIGIBLE' };
      const { tasks } = await call('pngList');
      need(Array.isArray(tasks), 'PNG_LIST_INVALID');
      const item = tasks.find(t => uuid.test(t.id) && (!hosted || t.id === config.allowedSourceId) && t.baseCommit === daily.commit &&
        /^[a-f0-9]{64}$/.test(t.sha256) && Date.parse(t.expiresAt) > Date.now() + 150000);
      if (!item) return { status: 'NO_ELIGIBLE_TASK' };
      if (discoverOnly) return { status: 'DISCOVERED', source: item.id };
      task = { source: item.id, baseCommit: item.baseCommit, sha256: item.sha256,
        mandateId: daily.mandateId, attemptId, status: 'reserving' };
      expiresAt = item.expiresAt;
      save(task, 'PNG_RESERVATION_INTENT');
      const reservation = await call('pngReserve', task);
      need(reservation.status === 'RESERVED' && reservation.source === task.source &&
        reservation.attempt === attemptId, 'PNG_RESERVATION_MISMATCH');
    }
    attemptId = task.attemptId;
    const { bytes, requesterId } = await client.fetchPng({ ...task, attempt: attemptId }, daily.mandateId);
    need(uuid.test(requesterId), 'PNG_REQUESTER_SCOPE');
    const slot = join(dir, 'slots', task.source);
    mkdirSync(slot, { recursive: true, mode: 0o700 });
    const bytesFile = join(slot, 'authorized.png');
    const coderConfigPath = join(slot, 'png-config.json');
    const budgetFile = join(slot, 'png-budget.json');
    const put = (path, value) => writeFileSync(path, value, { mode: 0o600, flag: 'wx' });
    const target = 'public/branding/digitap-horizontal-approved.png';
    put(bytesFile, bytes);
    put(coderConfigPath, JSON.stringify({ source: task.source, requesterId,
      activityId: daily.activityId, mandateId: daily.mandateId, expectedSha256: task.sha256,
      bytesFile, baseCommit: task.baseCommit, allowedPaths: [target],
      buildCommand: [process.execPath,'node_modules/next/dist/bin/next','build','--webpack'] }));
    const { authorizationId, claimPreparationBudget, preparationFingerprint } = await import('./coop-dd01-tick.mjs');
    const { runCoderAttempt } = await import('./coder-executor.mjs');
    const prepareCommand = [process.execPath,
      fileURLToPath(new URL('./coder-executor.mjs', import.meta.url)), coderConfigPath];
    const commandFingerprint = preparationFingerprint(prepareCommand);
    expiresAt = new Date(Math.min(Date.parse(expiresAt), Date.parse(daily.expiresAt))).toISOString();
    const auth = { mandateId: daily.mandateId, participantId: daily.participantId,
      additionalCostBRL: 0, evidence: 'digItap:png:' + task.source, expiresAt, commandFingerprint };
    put(budgetFile, JSON.stringify({ limit: 1, used: 0, remaining: 1, exhausted: false,
      authorization: { ...auth, authorizationId: authorizationId(auth) } }));
    const runner = { ...daily, repoDir: config.repoDir, dailyDispatchPath: config.dailyDispatchPath,
      executorKind: 'PNG', hostedPng: hosted, coderConfigPath, budgetFile, prepareCommand };
    need(!config.revokeFile || !existsSync(config.revokeFile), 'AUTHORITY_DENIED');
    need(claimPreparationBudget(runner, daily, task.source, Date.now(), attemptId) === 'CLAIMED',
      'PNG_CLAIM_MISMATCH');
    save({ ...task, status: 'executing' }, 'PNG_BUILD_STARTED');
    const receipt = { activityId: daily.activityId, mandateId: daily.mandateId,
      agent: daily.agent, participant: { id: daily.participantId },
      request: { id: task.source, activityId: daily.activityId, participant: { id: requesterId },
        text: `PNG ${target} ${task.sha256} ${task.baseCommit}` } };
    const old = process.env.DIGITAP_COMMAND_FINGERPRINT;
    process.env.DIGITAP_COMMAND_FINGERPRINT = commandFingerprint;
    let result;
    try { result = runCoderAttempt(runner, receipt, { source: task.source, mandateId: daily.mandateId,
      expiresAt: Date.parse(expiresAt), commit: task.baseCommit }, { attemptId }); }
    finally {
      if (old === undefined) delete process.env.DIGITAP_COMMAND_FINGERPRINT;
      else process.env.DIGITAP_COMMAND_FINGERPRINT = old;
    }
    need(!config.revokeFile || !existsSync(config.revokeFile), 'AUTHORITY_DENIED');
    const ready = { ...task, status: 'sending', commit: result.commit, buildEvidence: result.buildEvidence };
    save(ready, 'PNG_DELIVERY_INTENT');
    return await confirm(await call('pngFinish', ready, result.commit), ready);
  } finally { unlock(); }
}
