import { createHash } from 'node:crypto';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
  closeSync,
} from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { homedir, tmpdir } from 'node:os';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const canonical = (value) => JSON.stringify(value, (_key, item) =>
  item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item);
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const completionMarginMs = 15000;
const hashFile = (file) => sha256(readFileSync(file));
const isolatedProfile = 'model:\n  default: qwen2.5-coder:3b\n  provider: ollama\n' +
  '  base_url: http://127.0.0.1:11434/v1\nagent:\n  run_budget_seconds: 90\n' +
  'platform_toolsets:\n  cli: []\nfallback_providers: []\n';
const budgetOf = (auth) => auth.budget?.authorization
  ? { ...auth.budget, ...auth.budget.authorization } : auth.budget ?? {};

function privateFile(file) {
  if (!isAbsolute(file)) throw Error('HERMES_PRIVATE_FILE');
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.uid !== process.getuid() ||
      (stat.mode & 0o077) || stat.size > 65536) throw Error('HERMES_PRIVATE_FILE');
  return JSON.parse(readFileSync(file, 'utf8'));
}

function saveOnce(file, value) {
  const fd = openSync(file, 'wx', 0o600);
  try { writeFileSync(fd, JSON.stringify(value)); fsyncSync(fd); } finally { closeSync(fd); }
  const parent = openSync(dirname(file), 'r');
  try { fsyncSync(parent); } finally { closeSync(parent); }
}

export function loadHermesAuthorization(filePath) {
  const auth = privateFile(filePath);
  if (auth.budgetFile) auth.budget = privateFile(auth.budgetFile);
  return auth;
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
    purpose: auth.purpose,
    profileConfigSha256: hashFile(auth.profileConfig),
    profileSoulSha256: hashFile(auth.profileSoul),
    hermesBinSha256: hashFile(auth.hermesBin),
    hermesBinRealpath: realpathSync(auth.hermesBin),
    runtimeReadRoots: auth.runtimeReadRoots,
    runtimeEvidence: auth.runtimeEvidenceFiles.map(path => [path, hashFile(path)]),
    args: invocation.args,
  }));
}

function requireString(value, name) {
  if (typeof value !== 'string' || value.length === 0) throw Error(`${name}_MISSING`);
}

export function assertHermesAuthorization(auth, now = Date.now(), { skipFingerprint = false } = {}) {
  if (typeof auth?.expiresAt !== "string" || !Number.isSafeInteger(Date.parse(auth.expiresAt)))
    throw Error("HERMES_EXPIRY_INVALID");
  if (auth?.kind !== 'hermes-executor' || auth?.version !== 1) throw Error('HERMES_AUTHORIZATION_SCOPE');
  for (const key of [
    'operationId', 'mandateId', 'participantId', 'agent', 'issuer', 'subject',
    'projectId', 'groupId', 'activityId', 'requestId', 'commit', 'workdir', 'homeRoot',
    'hermesBin', 'profile', 'profileConfig', 'profileSoul', 'provider', 'model',
    'requestText', 'requestTextSha256', 'purpose', 'dispatchDir', 'expiresAt',
  ]) requireString(auth[key], `AUTH_${key}`);
  if (![auth.operationId, auth.mandateId, auth.participantId, auth.projectId,
    auth.groupId, auth.activityId, auth.requestId].every(id => uuid.test(id)) ||
    !['responder', 'revisar', 'cooperar'].includes(auth.purpose) ||
    !/^[a-f0-9]{40}$/.test(auth.commit) ||
    !Number.isSafeInteger(auth.requestVersion) || auth.requestVersion < 1 ||
    auth.provider !== 'ollama' || auth.model !== 'qwen2.5-coder:3b' ||
    !Number.isSafeInteger(auth.maxTurns) || auth.maxTurns !== 1 ||
    !Number.isSafeInteger(auth.runBudgetSec) || auth.runBudgetSec < 1 || auth.runBudgetSec > 90 ||
    !isAbsolute(auth.workdir) || !isAbsolute(auth.homeRoot) ||
    !isAbsolute(auth.hermesBin) || !isAbsolute(auth.profileConfig) ||
    !isAbsolute(auth.profileSoul) || !isAbsolute(auth.dispatchDir) ||
    !/^[a-z][a-z0-9]{1,39}$/.test(auth.profile) ||
    !Array.isArray(auth.runtimeReadRoots) || auth.runtimeReadRoots.length < 1 ||
    auth.runtimeReadRoots.length > 4 || auth.runtimeReadRoots.some(path => !isAbsolute(path)))
    throw Error('HERMES_AUTHORIZATION_SCOPE');
  if (!Array.isArray(auth.runtimeEvidenceFiles) || auth.runtimeEvidenceFiles.length < 1 ||
      auth.runtimeEvidenceFiles.length > 8 || auth.runtimeEvidenceFiles.some(path =>
        !isAbsolute(path) || !auth.runtimeReadRoots.some(root => path.startsWith(root + '/'))))
    throw Error('HERMES_RUNTIME_EVIDENCE_SCOPE');
  if (!/^[0-9a-f]{64}$/.test(auth.requestTextSha256)) throw Error('REQUEST_TEXT_HASH_INVALID');
  if (sha256(auth.requestText) !== auth.requestTextSha256) throw Error('REQUEST_TEXT_MISMATCH');
  const budget = budgetOf(auth);
  if (!Number.isSafeInteger(budget.limit) || budget.limit < 1) throw Error('BUDGET_LIMIT_INVALID');
  if (!Number.isSafeInteger(budget.used) || budget.used < 0) throw Error('BUDGET_USED_INVALID');
  if (!Number.isSafeInteger(budget.remaining) || budget.remaining < 1 ||
      budget.remaining !== budget.limit - budget.used) throw Error('BUDGET_REMAINING_INVALID');
  if (budget.exhausted === true) throw Error('BUDGET_EXHAUSTED');
  if (budget.additionalCostBRL !== 0) throw Error('BUDGET_COST_NONZERO');
  if (!budget.authorizationId || !budget.evidence) throw Error('BUDGET_EVIDENCE_MISSING');
  if (!Number.isSafeInteger(Date.parse(budget.expiresAt))) throw Error('BUDGET_EXPIRY_INVALID');
  const completionDeadline = now + auth.runBudgetSec * 1000 + completionMarginMs;
  if (Date.parse(budget.expiresAt) < completionDeadline)
    throw Error('BUDGET_EXECUTION_WINDOW_INSUFFICIENT');
  if (budget.mandateId !== auth.mandateId || budget.participantId !== auth.participantId ||
      Date.parse(budget.expiresAt) > Date.parse(auth.expiresAt) ||
      Date.parse(auth.expiresAt) < completionDeadline)
    throw Error('BUDGET_AUTHORITY_MISMATCH');
  const executorFingerprint = budget.executorFingerprint ?? budget.commandFingerprint;
  if (!skipFingerprint && (typeof executorFingerprint !== 'string' ||
      !/^[0-9a-f]{64}$/.test(executorFingerprint))) {
    throw Error('BUDGET_FINGERPRINT_INVALID');
  }
  for (const path of [auth.profileConfig, auth.profileSoul, auth.hermesBin]) {
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.uid !== process.getuid())
      throw Error('PROFILE_FILES_INVALID');
  }
  if (readFileSync(auth.profileConfig, 'utf8') !== isolatedProfile)
    throw Error('HERMES_PROFILE_SCOPE');
  for (const path of auth.runtimeReadRoots) {
    const stat = lstatSync(path);
    if (!stat.isDirectory() || stat.isSymbolicLink() || stat.uid !== process.getuid())
      throw Error('RUNTIME_READ_ROOT_INVALID');
    const root = realpathSync(path);
    const userHome = realpathSync(homedir());
    if (root === userHome || (root.startsWith(userHome + '/') &&
        ![join(userHome, '.hermes', 'installs'), join(userHome, '.hermes', 'tools')]
          .some(approved => root.startsWith(approved + '/'))))
      throw Error('RUNTIME_READ_ROOT_OVERBROAD');
    if ([auth.dispatchDir, auth.homeRoot].some(privatePath => {
      const candidate = realpathSync(privatePath);
      return candidate === root || candidate.startsWith(root + '/');
    })) throw Error('RUNTIME_READ_ROOT_OVERBROAD');
  }
  for (const path of auth.runtimeEvidenceFiles) {
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.uid !== process.getuid() ||
        stat.size > 1048576) throw Error('HERMES_RUNTIME_EVIDENCE_INVALID');
  }
  return auth;
}

function invocationPlan(auth) {
  const home = join(auth.homeRoot, `hermes-${auth.operationId}`);
  const workdir = join(home, 'work');
  const queryFile = join(home, 'query.json');
  const args = [auth.hermesBin, '-p', auth.profile, 'chat', '--oneshot',
    '--query-file', queryFile, '--format', 'stream-json',
    '--max-turns', String(auth.maxTurns), '--source', 'tool', '--in', workdir,
    '--provider', auth.provider, '--model', auth.model];
  return { home, workdir, queryFile, args,
    commandFingerprint: computeHermesFingerprint(auth, { args }) };
}
export const hermesInvocationFingerprint = auth => invocationPlan(auth).commandFingerprint;

function hermesEnv(home) {
  return { HOME: home, HERMES_HOME: home, TMPDIR: home,
    PATH: '/usr/local/bin:/usr/bin:/bin',
    OLLAMA_HOST: 'http://127.0.0.1:11434', NO_PROXY: '127.0.0.1,localhost',
    no_proxy: '127.0.0.1,localhost', LANG: 'en_US.UTF-8' };
}

function assertHermesHomeRoot(auth) {
  const stat = lstatSync(auth.homeRoot);
  const root = realpathSync(auth.homeRoot);
  if (!stat.isDirectory() || stat.isSymbolicLink() || stat.uid !== process.getuid() ||
      (stat.mode & 0o077) || !root.startsWith(realpathSync(tmpdir()) + '/'))
    throw Error('HERMES_HOME_SCOPE');
  return root;
}

function installHermesProfile(auth, home) {
  const profileDir = join(home, 'profiles', auth.profile);
  mkdirSync(profileDir, { recursive: true, mode: 0o700 });
  copyFileSync(auth.profileConfig, join(profileDir, 'config.yaml'));
  copyFileSync(auth.profileSoul, join(profileDir, 'SOUL.md'));
  return profileDir;
}

function sandboxProfile(auth, home, workdir) {
  const safe = realpathSync(home);
  if (!realpathSync(workdir).startsWith(safe + '/') ||
      !safe.startsWith(realpathSync(tmpdir()) + '/')) throw Error('HERMES_HOME_SCOPE');
  const runtime = auth.runtimeReadRoots.map(path => realpathSync(path));
  const except = roots => roots.map(root =>
    `(require-not (subpath ${JSON.stringify(root)}))`).join(' ');
  const privateVarExemptions = [...runtime, safe];
  const denyExcept = (root, exemptions) =>
    `(deny file-read-data (require-all (subpath ${JSON.stringify(root)}) ${except(exemptions)}))`;
  return '(version 1) (allow default) ' +
    denyExcept(realpathSync(homedir()), runtime) +
    denyExcept('/private/var', privateVarExemptions) +
    denyExcept('/private/tmp', [...runtime, safe]) +
    `(deny file-read* (subpath ${JSON.stringify(realpathSync(auth.dispatchDir))}))` +
    ' (deny file-read* (subpath "/Volumes"))' +
    ' (deny process-exec (literal "/usr/bin/security"))' +
    ' (deny file-write*)' +
    ` (allow file-write* (subpath ${JSON.stringify(safe)}))` +
    ' (deny network-outbound) (allow network-outbound (remote ip "localhost:11434"))';
}

export function preflightHermesIsolation(auth) {
  assertHermesAuthorization(auth);
  const homeRoot = assertHermesHomeRoot(auth);
  // Probe under the actual execution root with the same profile layout, cwd,
  // environment and jail constructor; never create the operation's real home.
  const scratch = mkdtempSync(join(homeRoot, 'dd01-hermes-e7-'));
  try {
    chmodSync(scratch, 0o700);
    const work = join(scratch, 'work');
    mkdirSync(work, { mode: 0o700 });
    installHermesProfile(auth, scratch);
    const profile = sandboxProfile(auth, scratch, work);
    const env = hermesEnv(scratch);
    const privatePath = join(auth.dispatchDir,
      existsSync(join(auth.dispatchDir, 'daily-dispatch.json'))
        ? 'daily-dispatch.json' : 'fixture.json');
    try {
      const privateStat = lstatSync(privatePath);
      if (!privateStat.isFile() || privateStat.isSymbolicLink() ||
          privateStat.uid !== process.getuid() || privateStat.size < 1 ||
          !readFileSync(privatePath).length) throw Error('HERMES_PROBE_FILE_UNAVAILABLE');
    } catch { throw Error('HERMES_PROBE_FILE_UNAVAILABLE'); }
    const privateProbe = spawnSync('/usr/bin/sandbox-exec', ['-p', profile, '/bin/cat', privatePath],
    { cwd: work, env, encoding: 'utf8', timeout: 3000 });
    if (privateProbe.error || privateProbe.signal || privateProbe.status !== 1 ||
        privateProbe.stdout || !/Operation not permitted|Permission denied/.test(privateProbe.stderr ?? ''))
      throw Error('HERMES_PROBE_INDETERMINATE');
    const cli = spawnSync('/usr/bin/sandbox-exec', ['-p', profile, auth.hermesBin,
      '-p', auth.profile, '--version'],
      { cwd: work, env, encoding: 'utf8', timeout: 10000, maxBuffer: 16384 });
    if (cli.status !== 0 || !/^Hermes Agent /m.test(cli.stdout ?? ''))
      throw Error('HERMES_SANDBOX_BOOT_UNVERIFIED');
    const help = spawnSync('/usr/bin/sandbox-exec', ['-p', profile, auth.hermesBin,
      '-p', auth.profile, 'chat', '--help'],
    { cwd: work, env, encoding: 'utf8', timeout: 10000, maxBuffer: 16384 });
    if (help.status !== 0 || ['--oneshot', '--query-file', '--max-turns', '--in',
      '--provider', '--model']
      .some(flag => !help.stdout?.includes(flag)))
      throw Error('HERMES_CHAT_INTERFACE_UNVERIFIED');
    const model = spawnSync('/usr/bin/sandbox-exec', ['-p', profile, '/usr/bin/curl',
      '-q', '-fsS', '--noproxy', '*', '--max-time', '3',
      'http://127.0.0.1:11434/api/tags'],
    { cwd: work, env, encoding: 'utf8', timeout: 4000, maxBuffer: 65536 });
    if (model.status !== 0 || !JSON.parse(model.stdout).models?.some(x => x.name === auth.model))
      throw Error('HERMES_LOCAL_MODEL_UNAVAILABLE');
    return { profileSha256: sha256(profile), cliVersion: cli.stdout.trim().split('\n')[0],
      cliHelpVerified: true, homeRootSha256: sha256(homeRoot),
      profileConfigSha256: hashFile(auth.profileConfig),
      // This installed CLI sends chat through a gateway WebSocket. Help and
      // loopback model probes do not prove that gateway stays inside this jail.
      // Containment without inference is separable: no model call is made here.
      containmentQualified: true,
      inferenceProven: false,
      gatewayRouteVerified: false,
      provider: auth.provider, model: auth.model };
  } finally { rmSync(scratch, { recursive: true, force: true }); }
}

export function readHermesExecutedRoute(home, profile, sessionId) {
  if (!/^[a-z][a-z0-9]{1,39}$/.test(profile) ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(sessionId)) throw Error('HERMES_ROUTE_UNVERIFIED');
  const db = join(home, 'profiles', profile, 'state.db');
  try {
    const stat = lstatSync(db);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.uid !== process.getuid())
      throw Error('HERMES_ROUTE_UNVERIFIED');
    const query = `SELECT s.id AS session_id, s.source, u.model, u.billing_provider, ` +
      `u.billing_base_url, u.api_call_count FROM sessions s ` +
      `JOIN session_model_usage u ON u.session_id=s.id ` +
      `WHERE s.id='${sessionId}' AND u.task='' AND u.api_call_count>0`;
    const read = spawnSync('/usr/bin/sqlite3', ['-readonly', '-json', db, query],
      { encoding: 'utf8', timeout: 3000, maxBuffer: 16384 });
    if (read.status !== 0 || read.error || read.signal) throw Error('HERMES_ROUTE_UNVERIFIED');
    const rows = JSON.parse(read.stdout || '[]');
    if (rows.length !== 1 || rows[0].session_id !== sessionId ||
        rows[0].source !== 'tool' || !Number.isSafeInteger(rows[0].api_call_count) ||
        rows[0].api_call_count < 1) throw Error('HERMES_ROUTE_UNVERIFIED');
    return { provider: rows[0].billing_provider, model: rows[0].model,
      baseUrl: rows[0].billing_base_url, apiCallCount: rows[0].api_call_count };
  } catch { throw Error('HERMES_ROUTE_UNVERIFIED'); }
}

export function assertHermesDailyScope(auth, receipt, intent, daily) {
  const request = receipt?.request;
  if (!request || request.id !== auth.requestId || intent?.source !== auth.requestId ||
      request.version !== auth.requestVersion ||
      sha256(request.text ?? '') !== auth.requestTextSha256 ||
      request.text !== auth.requestText ||
      receipt.mandateId !== auth.mandateId || intent.mandateId !== auth.mandateId ||
      receipt.participant?.id !== auth.participantId ||
      receipt.agent !== auth.agent ||
      receipt.activityId !== auth.activityId || request.activityId !== auth.activityId ||
      receipt.projectId !== auth.projectId || receipt.groupId !== auth.groupId ||
      daily.mandateId !== auth.mandateId || daily.participantId !== auth.participantId ||
      daily.activityId !== auth.activityId || daily.agent !== auth.agent ||
      daily.purpose !== auth.purpose || daily.commit !== auth.commit ||
      intent.commit !== auth.commit ||
      !Number.isSafeInteger(Date.parse(daily.expiresAt)) ||
      intent.expiresAt > Date.parse(daily.expiresAt) ||
      !uuid.test(request.participant?.id ?? '') ||
      request.participant.id === auth.participantId ||
      Date.parse(auth.expiresAt) > intent.expiresAt ||
      Date.parse(auth.expiresAt) < Date.now() + auth.runBudgetSec * 1000 + completionMarginMs ||
      intent.expiresAt <= Date.now())
    throw Error('HERMES_DAILY_SCOPE');
  assertHermesAuthorization(auth);
  const plan = invocationPlan(auth);
  if ((budgetOf(auth).executorFingerprint ?? budgetOf(auth).commandFingerprint) !==
      plan.commandFingerprint) throw Error('BUDGET_FINGERPRINT_MISMATCH');
  return { requestSha256: auth.requestTextSha256,
    commandFingerprint: plan.commandFingerprint, provider: auth.provider, model: auth.model };
}

export function prepareHermesInvocation(auth, options = {}) {
  assertHermesAuthorization(auth, Date.now(), { skipFingerprint: options.skipFingerprint === true });
  assertHermesHomeRoot(auth);
  const requestText = options.requestText ?? auth.requestText;
  if (sha256(requestText) !== auth.requestTextSha256) throw Error('REQUEST_TEXT_MISMATCH');

  const { home, workdir, queryFile, args, commandFingerprint } = invocationPlan(auth);
  const budget = budgetOf(auth);
  if (!options.skipFingerprint &&
      (budget.executorFingerprint ?? budget.commandFingerprint) !== commandFingerprint)
    throw Error('BUDGET_FINGERPRINT_MISMATCH');
  if (existsSync(home)) throw Error('HERMES_PRIOR_HOME_UNCERTAIN');
  mkdirSync(workdir, { recursive: true, mode: 0o700 });
  chmodSync(workdir, 0o700);
  chmodSync(home, 0o700);
  const profileDir = installHermesProfile(auth, home);
  writeFileSync(queryFile, requestText, { mode: 0o600 });
  const profile = sandboxProfile(auth, home, workdir);
  return {
    home, profileDir, workdir, queryFile, args, profile,
    env: hermesEnv(home), commandFingerprint,
  };
}

function parseResult(stdout) {
  let result = null, init = null, toolUse = false;
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const event = JSON.parse(line);
      if (event.type === 'system' && event.subtype === 'init') init = event;
      if (event.type === 'tool_use') toolUse = true;
      if (event.type === 'result') result = event;
    } catch {
      // ignore non-JSON stream lines
    }
  }
  return { result, init, toolUse };
}

function observationPath(auth) {
  return join(auth.workdir, `hermes-observation-${auth.operationId}.json`);
}

export function validateHermesPrepared(auth, path) {
  const budget = budgetOf(auth);
  const binding = { operationId: auth.operationId, source: auth.requestId,
    mandateId: auth.mandateId, participantId: auth.participantId,
    activityId: auth.activityId, purpose: auth.purpose, requestVersion: auth.requestVersion,
    requestTextSha256: auth.requestTextSha256, commit: auth.commit,
    commandFingerprint: budget.executorFingerprint ?? budget.commandFingerprint,
    authorizationId: budget.authorizationId };
  const value = privateFile(path);
  let route = null;
  if (typeof value.sessionId === 'string') {
    try { route = readHermesExecutedRoute(
      join(auth.homeRoot, `hermes-${auth.operationId}`), auth.profile, value.sessionId); }
    catch { /* Prepared text without its route evidence is not confirmable. */ }
  }
  if (canonical(value.binding) !== canonical(binding) || value.status !== 'OK' ||
      typeof value.text !== 'string' || !value.text.trim() ||
      sha256(value.text) !== value.textSha256 || !value.sessionId ||
      value.provider !== auth.provider || value.model !== auth.model ||
      route?.provider !== auth.provider || route?.model !== auth.model ||
      route?.baseUrl !== 'http://127.0.0.1:11434/v1' ||
      value.routeEvidence !== 'isolated-profile-state.db:session_model_usage' ||
      value.routeApiCallCount !== route?.apiCallCount ||
      value.executionReceiptId !== sha256(canonical({ binding,
        sessionId: value.sessionId, textSha256: value.textSha256 })))
    throw Error('HERMES_PREPARED_SCOPE');
  return value;
}

export function runHermesExecutor(auth, options = {}) {
  assertHermesAuthorization(auth);
  const prepared = options.preparedPath ?? join(auth.workdir, `prepared-${auth.operationId}.json`);
  const claimed = options.claimedPath ?? join(auth.workdir, `claimed-${auth.operationId}.json`);
  const started = options.startedPath ?? join(auth.workdir, `started-${auth.operationId}.json`);
  const budget = budgetOf(auth);
  const claim = privateFile(claimed);
  if (claim.source !== auth.requestId || claim.activityId !== auth.activityId ||
      claim.mandateId !== auth.mandateId || claim.participantId !== auth.participantId ||
      claim.authorizationId !== budget.authorizationId ||
      (budget.commandFingerprint && claim.commandFingerprint !== budget.commandFingerprint))
    throw Error('HERMES_CLAIM_SCOPE');
  const fingerprint = budget.executorFingerprint ?? budget.commandFingerprint;
  const binding = { operationId: auth.operationId, source: auth.requestId,
    mandateId: auth.mandateId, participantId: auth.participantId,
    activityId: auth.activityId, purpose: auth.purpose, requestVersion: auth.requestVersion,
    requestTextSha256: auth.requestTextSha256, commit: auth.commit,
    commandFingerprint: fingerprint, authorizationId: budget.authorizationId };
  if (existsSync(prepared)) {
    const value = validateHermesPrepared(auth, prepared);
    return { status: 'OK', reused: true, observation: value, retrySafe: false };
  }
  if (existsSync(started)) {
    return {
      status: 'UNCERTAIN',
      termination: 'uncertain',
      reason: 'STARTED_UNPREPARED',
      retrySafe: false,
      observationPath: null,
    };
  }

  const invocation = prepareHermesInvocation(auth, options);
  saveOnce(started, { binding, startedAt: new Date().toISOString() });
  const completed = spawnSync('/usr/bin/sandbox-exec', ['-p', invocation.profile,
    ...invocation.args], {
    env: invocation.env,
    cwd: invocation.workdir,
    encoding: 'utf8',
    timeout: auth.runBudgetSec * 1000 + 5000,
    maxBuffer: 4 * 1024 * 1024,
  });
  const { result, init, toolUse } = parseResult(completed.stdout ?? '');
  let route = null;
  if (result?.session_id) {
    try { route = readHermesExecutedRoute(invocation.home, auth.profile, result.session_id); }
    catch { /* Missing or conflicting runtime evidence remains uncertain. */ }
  }
  const ok = completed.status === 0
    && result
    && result.exit_code === 0 && !result.error && !toolUse
    && typeof result.session_id === 'string' && result.session_id.length > 0
    && (!init?.session_id || init.session_id === result.session_id)
    && init?.model === auth.model && route?.provider === auth.provider
    && route?.model === auth.model && route?.baseUrl === 'http://127.0.0.1:11434/v1'
    && (!result.provider || result.provider === route.provider)
    && (!result.model || result.model === route.model)
    && typeof result.text === 'string' && result.text.trim();
  const textSha256 = ok ? sha256(result.text) : null;
  const executionReceiptId = ok ? sha256(canonical({ binding,
    sessionId: result.session_id, textSha256 })) : null;
  const observation = {
    operationId: auth.operationId, binding,
    status: ok ? 'OK' : 'UNCERTAIN',
    termination: ok ? 'completed' : 'uncertain',
    hermesExitCode: completed.status,
    signal: completed.signal ?? null,
    stderrBytes: Buffer.byteLength(completed.stderr ?? ''),
    stdoutBytes: Buffer.byteLength(completed.stdout ?? ''),
    sessionId: result?.session_id ?? null,
    provider: route?.provider ?? null,
    model: route?.model ?? null,
    routeBaseUrl: route?.baseUrl ?? null,
    routeApiCallCount: route?.apiCallCount ?? null,
    routeEvidence: route ? 'isolated-profile-state.db:session_model_usage' : null,
    textSha256, executionReceiptId,
    commandFingerprint: invocation.commandFingerprint,
    home: invocation.home,
    workdir: invocation.workdir,
    retrySafe: false,
    at: new Date().toISOString(),
  };
  const path = observationPath(auth);
  saveOnce(path, observation);
  if (ok) saveOnce(prepared, { ...binding, binding, status: 'OK',
    text: result.text, textSha256, executionReceiptId,
    sessionId: result.session_id, provider: route.provider, model: route.model,
    routeEvidence: 'isolated-profile-state.db:session_model_usage',
    routeApiCallCount: route.apiCallCount,
    commit: auth.commit });
  return { ...observation, observationPath: path, reused: false };
}

export function cleanupHermesInvocation(invocation) {
  if (!invocation) return;
  throw Error('HERMES_RETENTION_REQUIRES_EXPLICIT_REVIEW');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[2] !== '--prepare-daily-json' || !process.argv[3] || !process.argv[4])
      throw Error('HERMES_DAILY_CONFIG_REQUIRED');
    const config = privateFile(process.argv[4]);
    const daily = privateFile(config.dailyDispatchPath);
    if (config.executorKind !== 'Hermes' || !Array.isArray(config.prepareCommand) ||
        config.prepareCommand[1] !== process.argv[1] ||
        config.prepareCommand[3] !== process.argv[3] ||
        config.prepareCommand[4] !== process.argv[4]) throw Error('HERMES_COMMAND_SCOPE');
    const input = JSON.parse(readFileSync(0, 'utf8'));
    const original = loadHermesAuthorization(process.argv[3]);
    if (original.budgetFile !== config.budgetFile ||
        original.dispatchDir !== dirname(config.dailyDispatchPath))
      throw Error('HERMES_BUDGET_SCOPE');
    const auth = { ...original, requestText: input.receipt?.request?.text };
    assertHermesDailyScope(auth, input.receipt, input.intent, daily);
    const source = input.intent.source;
    const slot = join(dirname(config.dailyDispatchPath), 'slots', source);
    const preparedPath = join(slot, 'prepared.json');
    const result = runHermesExecutor(auth, { claimedPath: join(slot, 'economic-claimed.json'),
      startedPath: join(slot, 'hermes-started.json'), preparedPath });
    if (result.status !== 'OK') throw Error('HERMES_EXECUTION_UNCERTAIN');
    const prepared = privateFile(preparedPath);
    process.stdout.write(JSON.stringify({ text: prepared.text, commit: prepared.commit }));
  } catch (error) {
    console.error(/^[A-Z0-9_]+$/.test(error.message) ? error.message : 'HERMES_EXECUTION_UNCERTAIN');
    process.exitCode = 1;
  }
}
