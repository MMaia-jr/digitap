import { StateStore } from '../connect-01/ale-001/formation-state.mjs';
import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { assertHermesAuthorization, hermesInvocationFingerprint } from './hermes-executor-contract.mjs';

const sha256 = value => createHash('sha256').update(value).digest('hex');
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const fingerprint = /^[0-9a-f]{64}$/;
const privateFile = path => {
  if (!isAbsolute(path)) throw Error('ISSUER_PRIVATE_FILE');
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.uid !== process.getuid() || stat.mode & 0o077)
    throw Error('ISSUER_PRIVATE_FILE');
  return JSON.parse(readFileSync(path, 'utf8'));
};
const requireString = (value, name) => {
  if (typeof value !== 'string' || !value.trim()) throw Error(`${name}_MISSING`);
};
const uuidValue = (value, name) => {
  if (typeof value !== 'string' || !uuid.test(value)) throw Error(`${name}_INVALID`);
  return value.toLowerCase();
};
const iso = (value, name) => {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) throw Error(`${name}_INVALID`);
  return new Date(value).toISOString();
};

function deterministicUuid(namespace, parts) {
  const digest = sha256([namespace, ...parts].join('\n')).slice(0, 32);
  return `${digest.slice(0,8)}-${digest.slice(8,12)}-4${digest.slice(13,16)}-a${digest.slice(17,20)}-${digest.slice(20,32)}`;
}

function validateBudget(budget, mandateId, participantId, now, runBudgetSec) {
  if (!budget || typeof budget !== 'object') throw Error('BUDGET_REQUIRED');
  for (const key of ['limit','used','remaining','additionalCostBRL','expiresAt','authorizationId','evidence','mandateId','participantId'])
    if (!(key in budget)) throw Error(`BUDGET_${key.toUpperCase()}_MISSING`);
  if (!Number.isSafeInteger(budget.limit) || budget.limit < 1) throw Error('BUDGET_LIMIT_INVALID');
  if (!Number.isSafeInteger(budget.used) || budget.used < 0) throw Error('BUDGET_USED_INVALID');
  if (!Number.isSafeInteger(budget.remaining) || budget.remaining < 1 ||
      budget.remaining !== budget.limit - budget.used) throw Error('BUDGET_REMAINING_INVALID');
  if (budget.exhausted === true) throw Error('BUDGET_EXHAUSTED');
  if (budget.additionalCostBRL !== 0) throw Error('BUDGET_COST_NONZERO');
  if (typeof budget.authorizationId !== 'string' || !budget.authorizationId.trim()) throw Error('BUDGET_AUTHORIZATION_MISSING');
  if (typeof budget.evidence !== 'string' || !budget.evidence.trim()) throw Error('BUDGET_EVIDENCE_MISSING');
  if (budget.mandateId !== mandateId || budget.participantId !== participantId) throw Error('BUDGET_AUTHORITY_MISMATCH');
  if (!Number.isSafeInteger(Date.parse(budget.expiresAt))) throw Error('BUDGET_EXPIRY_INVALID');
  if (Date.parse(budget.expiresAt) < Date.now() + runBudgetSec * 1000 + 15000)
    throw Error('BUDGET_EXECUTION_WINDOW_INSUFFICIENT');
  return budget;
}

function buildAuthorization(input, { now = new Date() } = {}) {
  if (!input || typeof input !== 'object') throw Error('ISSUER_INPUT_REQUIRED');
  const mandateId = uuidValue(input.mandateId, 'MANDATE_ID');
  const participantId = uuidValue(input.participantId, 'PARTICIPANT_ID');
  const requestId = uuidValue(input.requestId, 'REQUEST_ID');
  const projectId = uuidValue(input.projectId, 'PROJECT_ID');
  const groupId = uuidValue(input.groupId, 'GROUP_ID');
  const activityId = uuidValue(input.activityId, 'ACTIVITY_ID');
  if (input.agent !== 'declarado') throw Error('HERMES_AGENT_SCOPE');
  if (!['responder','revisar','cooperar'].includes(input.purpose)) throw Error('HERMES_PURPOSE_SCOPE');
  requireString(input.requestText, 'REQUEST_TEXT');
  if (input.requestVersion !== 1) throw Error('REQUEST_VERSION_INVALID');
  if (!/^[a-f0-9]{40}$/.test(input.commit)) throw Error('COMMIT_INVALID');
  const dispatchDir = input.dispatchDir;
  if (!isAbsolute(dispatchDir)) throw Error('DISPATCH_DIR_INVALID');
  const workdir = input.workdir;
  if (!isAbsolute(workdir)) throw Error('WORKDIR_INVALID');
  const homeRoot = input.homeRoot;
  if (!isAbsolute(homeRoot)) throw Error('HOME_ROOT_INVALID');
  const profileConfig = input.profileConfig;
  const profileSoul = input.profileSoul;
  const hermesBin = input.hermesBin;
  for (const path of [profileConfig, profileSoul, hermesBin])
    if (!isAbsolute(path)) throw Error('PROFILE_PATH_INVALID');
  if (!Array.isArray(input.runtimeReadRoots) || input.runtimeReadRoots.length < 1 ||
      input.runtimeReadRoots.length > 4 || input.runtimeReadRoots.some(p => !isAbsolute(p)))
    throw Error('RUNTIME_ROOTS_INVALID');
  if (!Array.isArray(input.runtimeEvidenceFiles) || input.runtimeEvidenceFiles.length < 1 ||
      input.runtimeEvidenceFiles.length > 8 ||
      input.runtimeEvidenceFiles.some(p => !isAbsolute(p)))
    throw Error('RUNTIME_EVIDENCE_INVALID');
  if (!input.profile) throw Error('PROFILE_REQUIRED');
  const authExpiresAt = iso(input.expiresAt ?? new Date(now.getTime() + 3600000).toISOString(), 'AUTH_EXPIRES_AT');
  if (input.maxTurns !== 1) throw Error('MAX_TURNS_INVALID');
  if (input.externalInferenceAuthorized !== true) throw Error('EXTERNAL_INFERENCE_REQUIRED');
  if (!input.authority || typeof input.authority !== 'object') throw Error('AUTHORITY_REQUIRED');
  const authority = input.authority;
  for (const key of ['grantedBy','grantedAt','expiresAt','mandateId','participantId','purpose'])
    if (!(key in authority)) throw Error(`AUTHORITY_${key.toUpperCase()}_MISSING`);
  if (authority.revoked === true) throw Error('AUTHORITY_REVOKED');
  if (authority.status !== 'granted') throw Error('AUTHORITY_NOT_GRANTED');
  if (authority.mandateId !== mandateId || authority.participantId !== participantId ||
      authority.purpose !== input.purpose) throw Error('AUTHORITY_SCOPE_MISMATCH');
  if (authority.externalInferenceAuthorized !== true) throw Error('AUTHORITY_INFERENCE_MISSING');
  if (authority.authorizationId !== input.budget?.authorizationId) throw Error('AUTHORITY_BUDGET_MISMATCH');
  if (authority.grantedBy === input.executor) throw Error('ISSUER_EXECUTOR_COLLAPSE');
  if (Number.isNaN(Date.parse(authority.expiresAt)) || Date.parse(authority.expiresAt) < now.getTime())
    throw Error('AUTHORITY_EXPIRED');
  if (Date.parse(authority.expiresAt) < Date.parse(authExpiresAt))
    throw Error('AUTHORITY_WINDOW_MISMATCH');
  if (input.provider !== 'ollama' || input.model !== 'qwen2.5-coder:3b') throw Error('HERMES_PROVIDER_SCOPE');
  const runBudgetSec = input.runBudgetSec ?? 30;
  if (!Number.isSafeInteger(runBudgetSec) || runBudgetSec < 1 || runBudgetSec > 90)
    throw Error('RUN_BUDGET_SEC_INVALID');
  if (Date.parse(authExpiresAt) < now.getTime() + runBudgetSec * 1000 + 15000)
    throw Error('AUTH_EXECUTION_WINDOW_INSUFFICIENT');
  const budget = validateBudget(input.budget, mandateId, participantId, now, runBudgetSec);
  if (Date.parse(budget.expiresAt) > Date.parse(authExpiresAt))
    throw Error('BUDGET_AUTHORITY_MISMATCH');
  const operationId = input.operationId ? uuidValue(input.operationId, 'OPERATION_ID')
    : deterministicUuid('dd01-ale-authorization',
        [mandateId, participantId, requestId, input.commit, authExpiresAt]);
  const authorization = {
    additionalCostBRL: 0,
    evidence: budget.evidence,
    mandateId, participantId,
    expiresAt: new Date(budget.expiresAt).toISOString(),
    commandFingerprint: budget.commandFingerprint ?? '0'.repeat(64),
    executorFingerprint: budget.executorFingerprint ?? '0'.repeat(64),
    authorizationId: budget.authorizationId,
  };
  const budgetTemplate = {
    ...budget,
    mandateId, participantId, authorizationId: budget.authorizationId,
    evidence: budget.evidence, expiresAt: new Date(budget.expiresAt).toISOString(),
    authorization,
  };
  const auth = {
    kind: 'hermes-executor', version: 1, operationId,
    mandateId, participantId, agent: input.agent,
    issuer: input.issuer ?? 'Marcos Maia',
    subject: input.subject ?? input.executor,
    projectId, groupId, activityId,
    requestId, requestVersion: 1, purpose: input.purpose,
    requestText: input.requestText,
    requestTextSha256: sha256(input.requestText),
    commit: input.commit,
    workdir, homeRoot, dispatchDir, hermesBin,
    profile: input.profile ?? 'dd01-hermes',
    profileConfig, profileSoul,
    runtimeReadRoots: input.runtimeReadRoots,
    runtimeEvidenceFiles: input.runtimeEvidenceFiles,
    maxTurns: 1, runBudgetSec, provider: 'ollama',
    model: 'qwen2.5-coder:3b',
    expiresAt: authExpiresAt,
    budgetFile: join(dispatchDir, 'budget.json'),
    budget: budgetTemplate,
  };
  const fingerprint = hermesInvocationFingerprint(auth);
  const inputFingerprint = {
    command: budget.commandFingerprint ?? budget.authorization?.commandFingerprint,
    executor: budget.executorFingerprint ?? budget.authorization?.executorFingerprint,
  };
  budgetTemplate.commandFingerprint = fingerprint;
  budgetTemplate.executorFingerprint = fingerprint;
  auth.budget = budgetTemplate;
  return { auth, budgetTemplate, operationId, fingerprint, inputFingerprint };
}

export function deriveHermesFingerprint(input, { now = new Date() } = {}) {
  return buildAuthorization(input, { now }).fingerprint;
}

export function issueHermesAuthorization(input, { now = new Date() } = {}) {
  const built = buildAuthorization(input, { now });
  if (built.inputFingerprint.command !== built.fingerprint ||
      built.inputFingerprint.executor !== built.fingerprint)
    throw Error('BUDGET_FINGERPRINT_MISMATCH');
  const { auth, budgetTemplate, operationId } = built;
  assertHermesAuthorization(auth, now.getTime());
  return { auth, budget: budgetTemplate, operationId };
}

export function stageHermesAuthorization(input, { now = new Date(), outputDir } = {}) {
  if (!isAbsolute(outputDir)) throw Error('OUTPUT_DIR_INVALID');
  if (input.executor !== 'hermes') throw Error('UNSUPPORTED_EXECUTOR');
  mkdirSync(outputDir, { recursive: true, mode: 0o700 });
  if (lstatSync(outputDir).isSymbolicLink() || !realpathSync(outputDir).startsWith(realpathSync(tmpdir()) + '/'))
    throw Error('OUTPUT_DIR_UNTRUSTED');
  const release = new StateStore(realpathSync(outputDir)).lock('economic.lock');
  try {
    if (existsSync(join(outputDir, 'publishing.json'))) throw Error('PUBLICATION_UNCERTAIN');
    return publishGeneration(input, now, outputDir);
  } finally { release(); }
}

function publishGeneration(input, now, outputDir) {
  let budget = input.budget;
  const existingBudgetPath = join(outputDir, 'budget.json');
  if (existsSync(existingBudgetPath)) {
    const existing = JSON.parse(readFileSync(existingBudgetPath, 'utf8'));
    const existingAuthorization = existing.authorization ?? existing;
    if (existingAuthorization.authorizationId !== budget.authorizationId ||
        existingAuthorization.mandateId !== budget.mandateId ||
        existingAuthorization.participantId !== budget.participantId)
      throw Error('BUDGET_AUTHORIZATION_MISMATCH');
    if (!Number.isSafeInteger(existing.limit) || existing.limit < 1 ||
        !Number.isSafeInteger(existing.used) || existing.used < 0 ||
        existing.remaining !== existing.limit - existing.used || existing.exhausted !== false ||
        !Number.isFinite(Date.parse(existing.expiresAt)) ||
        budget.limit > existing.limit || Date.parse(budget.expiresAt) > Date.parse(existing.expiresAt))
      throw Error('BUDGET_REISSUE_SCOPE');
    budget = { ...budget, used: Math.max(existing.used, budget.used) };
    budget.remaining = budget.limit - budget.used;
    budget.exhausted = budget.used >= budget.limit;
    budget.authorization = existing.authorization ?? budget.authorization;
  }
  if (input.responseExecutor !== undefined &&
      (typeof input.responseExecutor !== 'string' || !/^response:[a-z0-9][a-z0-9-]{0,47}$/.test(input.responseExecutor) ||
       input.operationAuthority !== 'ale-uds-v1' ||
       !['provider','model','version','environment'].every(key =>
         typeof input.declaration?.[key] === 'string' && input.declaration[key].trim())))
    throw Error('RESPONSE_PROFILE_INVALID');
  const stagedInput = { ...input, dispatchDir: outputDir, budget };
  const issued = issueHermesAuthorization(stagedInput, { now });
  const dispatchDir = outputDir;
  const daily = {
    version: 1, origin: input.origin ?? 'https://beta-homolog.digitap.com.br',
    agent: input.agent, mandateId: issued.auth.mandateId,
    participantId: issued.auth.participantId, activityId: issued.auth.activityId,
    projectId: issued.auth.projectId, groupId: issued.auth.groupId,
    purpose: issued.auth.purpose, commit: issued.auth.commit,
    externalInferenceAuthorized: true, startsAt: input.startsAt ?? new Date(now.getTime()).toISOString(),
    expiresAt: issued.auth.expiresAt, expectedSourceId: issued.auth.requestId,
    ...(input.operationAuthority ? { operationAuthority: input.operationAuthority } : {}),
    ...(input.consentDecidedAt ? { consentDecidedAt: input.consentDecidedAt } : {}),
  };
  const tick = {
    executorKind: 'Hermes',
    ...(input.responseExecutor ? { responseExecutor: input.responseExecutor, declaration: input.declaration } : {}),
    dailyDispatchPath: join(dispatchDir, 'daily-dispatch.json'),
    budgetFile: join(dispatchDir, 'budget.json'), hermesAuthorizationFile: join(dispatchDir, 'hermes-auth.json'),
    workdir: input.workdir, clientOrigin: daily.origin,
    prepareStdin: true,
    prepareCommand: [process.execPath, join(dirname(fileURLToPath(import.meta.url)), 'hermes-executor-contract.mjs'),
      '--prepare-daily-json', join(dispatchDir, 'hermes-auth.json'), join(dispatchDir, 'tick.json')],
    allowedSourceId: issued.auth.requestId,
  };
  const stagedBudget = issued.budget;
  const writeAtomic = (name, value) => {
    const target = join(dispatchDir, name);
    const tmp = `${target}.tmp-${process.pid}-${Date.now()}`;
    writeFileSync(tmp, JSON.stringify(value, null, 2), { mode: 0o600 });
    renameSync(tmp, target);
    chmodSync(target, 0o600);
  };
  const marker = join(dispatchDir, 'publishing.json');
  writeFileSync(marker, '{}', { flag: 'wx', mode: 0o600, flush: true });
  writeAtomic('daily-dispatch.json', daily);
  writeAtomic('tick.json', tick);
  writeAtomic('budget.json', stagedBudget);
  writeAtomic('hermes-auth.json', issued.auth);
  for (const path of [join(dispatchDir, 'daily-dispatch.json'), join(dispatchDir, 'tick.json'),
    join(dispatchDir, 'budget.json'), join(dispatchDir, 'hermes-auth.json')]) chmodSync(path, 0o600);
  rmSync(marker);
  return { ...issued, daily, tick, dispatchDir };
}

export function reconcileExecutor(input, { now = new Date(), outputDir } = {}) {
  if (input.executor !== 'hermes') throw Error('UNSUPPORTED_EXECUTOR');
  return stageHermesAuthorization(input, { now, outputDir });
}

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  try {
    const [command, inputPath, outputDir] = process.argv.slice(2);
    if (command !== 'stage' || !inputPath || !outputDir) throw Error('ISSUER_USAGE');
    const input = privateFile(inputPath);
    if (input.executor !== 'hermes') throw Error('UNSUPPORTED_EXECUTOR');
    const result = reconcileExecutor(input, { now: new Date(), outputDir });
    process.stdout.write(JSON.stringify({ status: 'STAGED', dispatchDir: result.dispatchDir,
      operationId: result.operationId }, null, 2));
  } catch (error) {
    process.stderr.write(/^[A-Z0-9_]+$/.test(error.message) ? error.message : 'ISSUER_UNCERTAIN');
    process.exitCode = 1;
  }
}
