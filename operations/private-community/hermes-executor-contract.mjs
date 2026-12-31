import { createHash } from 'node:crypto';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const canonical = (value) => JSON.stringify(value, Object.keys(value).sort());

export function loadHermesAuthorization(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

export function computeHermesFingerprint(auth, invocation) {
  return sha256(canonical({
    operationId: auth.operationId,
    mandateId: auth.mandateId,
    participantId: auth.participantId,
    agent: auth.agent,
    issuer: auth.issuer,
    subject: auth.subject,
    projectId: auth.projectId,
    groupId: auth.groupId,
    activityId: auth.activityId,
    requestId: auth.requestId,
    requestVersion: auth.requestVersion,
    requestTextSha256: auth.requestTextSha256,
    commit: auth.commit,
    workdir: auth.workdir,
    homeRoot: auth.homeRoot,
    profile: auth.profile,
    hermesBin: auth.hermesBin,
    provider: auth.provider,
    model: auth.model,
    maxTurns: auth.maxTurns,
    runBudgetSec: auth.runBudgetSec,
    args: invocation.args,
  }));
}

function requireString(value, name) {
  if (typeof value !== 'string' || value.length === 0) throw Error(`${name}_MISSING`);
}

export function assertHermesAuthorization(auth, now = Date.now(), { skipFingerprint = false } = {}) {
  if (auth?.kind !== 'hermes-executor' || auth?.version !== 1) throw Error('HERMES_AUTHORIZATION_SCOPE');
  for (const key of [
    'operationId', 'mandateId', 'participantId', 'agent', 'issuer', 'subject',
    'projectId', 'groupId', 'activityId', 'requestId', 'commit', 'workdir', 'homeRoot',
    'hermesBin', 'profile', 'profileConfig', 'profileSoul', 'provider', 'model',
    'requestText', 'requestTextSha256',
  ]) requireString(auth[key], `AUTH_${key}`);
  if (!/^[0-9a-f]{64}$/.test(auth.requestTextSha256)) throw Error('REQUEST_TEXT_HASH_INVALID');
  if (sha256(auth.requestText) !== auth.requestTextSha256) throw Error('REQUEST_TEXT_MISMATCH');
  const budget = auth.budget ?? {};
  if (!Number.isSafeInteger(budget.limit) || budget.limit < 1) throw Error('BUDGET_LIMIT_INVALID');
  if (!Number.isSafeInteger(budget.used) || budget.used < 0) throw Error('BUDGET_USED_INVALID');
  if (!Number.isSafeInteger(budget.remaining) || budget.remaining < 1) throw Error('BUDGET_REMAINING_INVALID');
  if (budget.exhausted === true) throw Error('BUDGET_EXHAUSTED');
  if (budget.additionalCostBRL !== 0) throw Error('BUDGET_COST_NONZERO');
  if (!budget.authorizationId || !budget.evidence) throw Error('BUDGET_EVIDENCE_MISSING');
  if (!Number.isSafeInteger(Date.parse(budget.expiresAt))) throw Error('BUDGET_EXPIRY_INVALID');
  if (Date.parse(budget.expiresAt) <= now) throw Error('BUDGET_EXPIRED');
  if (!skipFingerprint && (typeof budget.commandFingerprint !== 'string' || !/^[0-9a-f]{64}$/.test(budget.commandFingerprint))) {
    throw Error('BUDGET_FINGERPRINT_INVALID');
  }
  if (!existsSync(auth.profileConfig) || !existsSync(auth.profileSoul)) throw Error('PROFILE_FILES_MISSING');
  return auth;
}

export function prepareHermesInvocation(auth, options = {}) {
  assertHermesAuthorization(auth, Date.now(), { skipFingerprint: options.skipFingerprint === true });
  const requestText = options.requestText ?? auth.requestText;
  if (sha256(requestText) !== auth.requestTextSha256) throw Error('REQUEST_TEXT_MISMATCH');

  const workdir = join(auth.workdir, `work-${auth.operationId}`);
  const home = join(auth.workdir, `hermes-${auth.operationId}`);
  if (existsSync(workdir)) rmSync(workdir, { recursive: true, force: true });
  if (existsSync(home)) rmSync(home, { recursive: true, force: true });
  mkdirSync(workdir, { recursive: true, mode: 0o700 });
  chmodSync(workdir, 0o700);
  mkdirSync(home, { recursive: true, mode: 0o700 });
  chmodSync(home, 0o700);
  const profileDir = join(home, 'profiles', auth.profile);
  mkdirSync(profileDir, { recursive: true, mode: 0o700 });
  copyFileSync(auth.profileConfig, join(profileDir, 'config.yaml'));
  copyFileSync(auth.profileSoul, join(profileDir, 'SOUL.md'));

  const queryFile = join(home, 'query.json');
  writeFileSync(queryFile, requestText, { mode: 0o600 });
  const args = [
    auth.hermesBin, '-p', auth.profile, 'chat',
    '--query-file', queryFile,
    '--format', 'stream-json',
    '--max-turns', String(auth.maxTurns),
    '--source', 'tool',
    '--in', workdir,
    '--run-budget', String(auth.runBudgetSec),
    '--provider', auth.provider,
    '--model', auth.model,
    '--no-restore-cwd',
  ];
  const commandFingerprint = computeHermesFingerprint(auth, { args });
  if (!options.skipFingerprint && auth.budget.commandFingerprint !== commandFingerprint) {
    rmSync(home, { recursive: true, force: true });
    rmSync(workdir, { recursive: true, force: true });
    throw Error('BUDGET_FINGERPRINT_MISMATCH');
  }
  return {
    home, profileDir, workdir, queryFile, args,
    env: { ...process.env, HERMES_HOME: home },
    commandFingerprint,
  };
}

function parseResult(stdout) {
  let result = null;
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const event = JSON.parse(line);
      if (event.type === 'result' || event.isError === false) result = event;
    } catch {
      // ignore non-JSON stream lines
    }
  }
  return result;
}

function observationPath(auth) {
  return join(auth.workdir, `hermes-observation-${auth.operationId}.json`);
}

export function runHermesExecutor(auth, options = {}) {
  assertHermesAuthorization(auth);
  const prepared = options.preparedPath ?? join(auth.workdir, `prepared-${auth.operationId}.json`);
  const claimed = options.claimedPath ?? join(auth.workdir, `claimed-${auth.operationId}.json`);
  if (existsSync(prepared)) {
    try {
      const value = JSON.parse(readFileSync(prepared, 'utf8'));
      if (value.operationId === auth.operationId) {
        return { status: 'OK', reused: true, observation: value, retrySafe: false };
      }
    } catch {
      // fall through to the deterministic uncertainty guard below
    }
  }
  if (existsSync(claimed) && !existsSync(prepared)) {
    return {
      status: 'UNCERTAIN',
      termination: 'uncertain',
      reason: 'CLAIM_UNPREPARED',
      retrySafe: false,
      observationPath: null,
    };
  }

  const invocation = prepareHermesInvocation(auth, options);
  const completed = spawnSync(invocation.args[0], invocation.args.slice(1), {
    env: invocation.env,
    encoding: 'utf8',
    timeout: auth.runBudgetSec * 1000 + 5000,
    maxBuffer: 4 * 1024 * 1024,
  });
  const result = parseResult(completed.stdout ?? '');
  const ok = completed.status === 0
    && result
    && typeof result.sessionId === 'string' && result.sessionId.length > 0
    && typeof result.provider === 'string' && result.provider.length > 0
    && typeof result.model === 'string' && result.model.length > 0
    && typeof result.text === 'string';
  const observation = {
    operationId: auth.operationId,
    status: ok ? 'OK' : 'UNCERTAIN',
    termination: ok ? 'completed' : 'uncertain',
    hermesExitCode: completed.status,
    signal: completed.signal ?? null,
    stderrBytes: Buffer.byteLength(completed.stderr ?? ''),
    stdoutBytes: Buffer.byteLength(completed.stdout ?? ''),
    sessionId: result?.sessionId ?? null,
    provider: result?.provider ?? null,
    model: result?.model ?? null,
    text: ok ? result.text : null,
    commandFingerprint: invocation.commandFingerprint,
    home: invocation.home,
    workdir: invocation.workdir,
    retrySafe: false,
    at: new Date().toISOString(),
  };
  const path = observationPath(auth);
  writeFileSync(path, JSON.stringify(observation, null, 2), { mode: 0o600 });
  if (!ok) rmSync(invocation.home, { recursive: true, force: true });
  return { ...observation, observationPath: path, reused: false };
}

export function cleanupHermesInvocation(invocation) {
  if (!invocation) return;
  rmSync(invocation.home, { recursive: true, force: true });
  rmSync(invocation.workdir, { recursive: true, force: true });
}