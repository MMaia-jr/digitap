import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync,
  rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { assertHermesAuthorization, hermesInvocationFingerprint, prepareHermesInvocation,
  preflightHermesIsolation, readHermesExecutedRoute,
  runHermesExecutor, validateHermesPrepared } from '../../operations/private-community/hermes-executor-contract.mjs';

const hash = text => createHash('sha256').update(text).digest('hex');
const profile = 'model:\n  default: qwen2.5-coder:3b\n  provider: ollama\n' +
  '  base_url: http://127.0.0.1:11434/v1\nagent:\n  run_budget_seconds: 90\n' +
  'platform_toolsets:\n  cli: []\nfallback_providers: []\n';
const operationId = '11111111-1111-4111-8111-111111111111';
const requestId = '22222222-2222-4222-8222-222222222222';

function harness({ failure = false, returnedProvider = 'ollama', storedProvider = 'ollama',
  storedModel = 'qwen2.5-coder:3b', omitRoute = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'dd01-hermes-contract-'));
  chmodSync(root, 0o700);
  const runtime = join(root, 'runtime');
  const dispatchDir = join(root, 'dispatch');
  const workdir = join(root, 'output');
  for (const dir of [runtime, dispatchDir, workdir]) mkdirSync(dir, { mode: 0o700 });
  writeFileSync(join(dispatchDir, 'fixture.json'), '{}', { mode: 0o600 });
  const hermesBin = join(runtime, 'fake-hermes.mjs');
  writeFileSync(hermesBin, `#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const args = process.argv.slice(2);
if (args.includes('--version')) { process.stdout.write('Hermes Agent fixture\\n'); process.exit(0); }
if (args.includes('--help')) {
  const home = process.env.HERMES_HOME;
  const selected = args[args.indexOf('-p') + 1];
  if (home !== process.env.HOME || home !== process.env.TMPDIR ||
      !process.cwd().startsWith(home + '/') ||
      !readFileSync(join(home, 'profiles', selected, 'config.yaml'), 'utf8').includes('provider: ollama') ||
      process.env.OLLAMA_HOST !== 'http://127.0.0.1:11434') process.exit(3);
  process.stdout.write('--oneshot --query-file --max-turns --in --provider --model\\n');
  process.exit(0);
}
const work = args[args.indexOf('--in') + 1];
const input = readFileSync(args[args.indexOf('--query-file') + 1], 'utf8');
writeFileSync(join(work, 'invocation.json'), JSON.stringify({ args,
  home: process.env.HERMES_HOME, secret: process.env.PRIVATE_TEST_SECRET ?? null,
  inputLength: input.length }));
const dbDir = join(process.env.HERMES_HOME, 'profiles', 'dd01fixture');
mkdirSync(dbDir, { recursive: true });
const sql = "CREATE TABLE sessions (id TEXT, source TEXT);" +
  "CREATE TABLE session_model_usage (session_id TEXT, task TEXT, model TEXT, billing_provider TEXT, billing_base_url TEXT, api_call_count INTEGER);" +
  "INSERT INTO sessions VALUES ('session-fixture','tool');" +
  ${omitRoute ? "''" : `"INSERT INTO session_model_usage VALUES ('session-fixture','','${storedModel}','${storedProvider}','http://127.0.0.1:11434/v1',1);"`};
const stored = spawnSync('/usr/bin/sqlite3', [join(dbDir, 'state.db'), sql]);
if (stored.status !== 0) process.exit(2);
process.stdout.write(JSON.stringify({ type: 'system', subtype: 'init',
  model: 'qwen2.5-coder:3b', session_id: 'session-fixture' }) + '\\n');
process.stdout.write(JSON.stringify({ type: 'result', session_id: 'session-fixture',
  exit_code: ${failure ? 1 : 0}, provider: '${returnedProvider}',
  model: 'qwen2.5-coder:3b', text: '${failure ? '' : 'contribuição fixture'}' }) + '\\n');
process.exit(${failure ? 1 : 0});
`, { mode: 0o755 });
  const profileConfig = join(root, 'config.yaml');
  const profileSoul = join(root, 'SOUL.md');
  writeFileSync(profileConfig, profile, { mode: 0o600 });
  writeFileSync(profileSoul, 'Fixture sem ferramentas.\n', { mode: 0o600 });
  const requestText = 'Revisar o Cartão Vivo com evidência.';
  const auth = { kind: 'hermes-executor', version: 1, operationId,
    mandateId: '33333333-3333-4333-8333-333333333333',
    participantId: '44444444-4444-4444-8444-444444444444',
    agent: 'Hermes', issuer: 'fixture', subject: 'fixture',
    projectId: '55555555-5555-4555-8555-555555555555',
    groupId: '66666666-6666-4666-8666-666666666666',
    activityId: '77777777-7777-4777-8777-777777777777',
    requestId, requestVersion: 1, purpose: 'revisar',
    requestText, requestTextSha256: hash(requestText),
    commit: 'a'.repeat(40), expiresAt: new Date(Date.now() + 3600000).toISOString(),
    dispatchDir, workdir, homeRoot: workdir, hermesBin, profile: 'dd01fixture',
    profileConfig, profileSoul, runtimeReadRoots: [runtime],
    runtimeEvidenceFiles: [hermesBin], maxTurns: 1,
    runBudgetSec: 30, provider: 'ollama', model: 'qwen2.5-coder:3b',
    budget: { limit: 1, used: 0, remaining: 1, exhausted: false,
      additionalCostBRL: 0, evidence: 'fixture', authorizationId: 'auth-fixture',
      mandateId: '33333333-3333-4333-8333-333333333333',
      participantId: '44444444-4444-4444-8444-444444444444',
      expiresAt: new Date(Date.now() + 1800000).toISOString(),
      commandFingerprint: 'f'.repeat(64) } };
  auth.budget.executorFingerprint = hermesInvocationFingerprint(auth);
  const claimPath = join(workdir, `claimed-${operationId}.json`);
  writeFileSync(claimPath, JSON.stringify({ source: auth.requestId,
    activityId: auth.activityId, mandateId: auth.mandateId,
    participantId: auth.participantId, authorizationId: auth.budget.authorizationId,
    commandFingerprint: auth.budget.commandFingerprint }), { mode: 0o600 });
  return { root, auth, claimPath, preparedPath: join(workdir, `prepared-${operationId}.json`) };
}

test('fresh isolated execution requires prior durable claim and excludes inherited secrets', () => {
  const { root, auth, claimPath, preparedPath } = harness();
  try {
    process.env.PRIVATE_TEST_SECRET = 'must-not-pass';
    const result = runHermesExecutor(auth);
    delete process.env.PRIVATE_TEST_SECRET;
    assert.equal(result.status, 'OK', JSON.stringify({ exit: result.hermesExitCode,
      signal: result.signal, stderrBytes: result.stderrBytes,
      sessionId: result.sessionId, provider: result.provider, model: result.model }));
    const prepared = validateHermesPrepared(auth, preparedPath);
    assert.equal(prepared.text, 'contribuição fixture');
    const invocation = JSON.parse(readFileSync(join(result.workdir, 'invocation.json')));
    assert.equal(invocation.secret, null);
    assert.equal(invocation.home, result.home);
    assert.ok(invocation.args.includes('--oneshot'));
    assert.ok(!invocation.args.includes('--run-budget'));
    assert.ok(!invocation.args.includes('--no-restore-cwd'));
    assert.equal(runHermesExecutor(auth).reused, true);
    assert.equal(existsSync(claimPath), true);
  } finally { delete process.env.PRIVATE_TEST_SECRET; rmSync(root, { recursive: true, force: true }); }
});

test('prepared reuse rejects changed mandate, participant, purpose, version, text and fingerprint', () => {
  const { root, auth, preparedPath } = harness();
  try {
    assert.equal(runHermesExecutor(auth).status, 'OK');
    for (const field of ['mandateId', 'participantId', 'purpose', 'requestVersion',
      'requestTextSha256', 'commandFingerprint']) {
      const value = JSON.parse(readFileSync(preparedPath));
      value.binding[field] = 'changed';
      writeFileSync(preparedPath, JSON.stringify(value), { mode: 0o600 });
      assert.throws(() => validateHermesPrepared(auth, preparedPath), /HERMES_PREPARED_SCOPE/);
      writeFileSync(preparedPath, JSON.stringify({ ...value,
        binding: { ...value.binding, [field]: field === 'commandFingerprint'
          ? auth.budget.executorFingerprint : auth[field] } }), { mode: 0o600 });
    }
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('started without prepared and mismatched claim never re-invoke', () => {
  const { root, auth, claimPath } = harness();
  try {
    writeFileSync(join(auth.workdir, `started-${operationId}.json`), '{}', { mode: 0o600 });
    assert.equal(runHermesExecutor(auth).reason, 'STARTED_UNPREPARED');
    const claim = JSON.parse(readFileSync(claimPath));
    claim.participantId = '88888888-8888-4888-8888-888888888888';
    writeFileSync(claimPath, JSON.stringify(claim), { mode: 0o600 });
    assert.throws(() => runHermesExecutor(auth), /HERMES_CLAIM_SCOPE/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('profile or binary bytes and budget expiry fail before execution', () => {
  const { root, auth } = harness();
  try {
    assert.throws(() => runHermesExecutor({ ...auth,
      budget: { ...auth.budget, expiresAt: new Date(Date.now() - 1000).toISOString() } }),
    /BUDGET_EXECUTION_WINDOW_INSUFFICIENT/);
    writeFileSync(auth.profileSoul, 'changed\n', { mode: 0o600 });
    assert.throws(() => prepareHermesInvocation(auth), /BUDGET_FINGERPRINT_MISMATCH/);
    assert.equal(existsSync(join(auth.homeRoot, `hermes-${operationId}`)), false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('failed run or divergent provider remains uncertain without prepared result', () => {
  for (const options of [{ failure: true }, { returnedProvider: 'other' }]) {
    const { root, auth, preparedPath } = harness(options);
    try {
      const result = runHermesExecutor(auth);
      assert.equal(result.status, 'UNCERTAIN');
      assert.equal(existsSync(preparedPath), false);
      assert.equal(runHermesExecutor(auth).reason, 'STARTED_UNPREPARED');
    } finally { rmSync(root, { recursive: true, force: true }); }
  }
});

test('economic authority covers the full run and shutdown margin before claim', () => {
  const { root, auth } = harness();
  try {
    const near = new Date(Date.now() + auth.runBudgetSec * 1000 + 1000).toISOString();
    assert.throws(() => assertHermesAuthorization({ ...auth,
      budget: { ...auth.budget, expiresAt: near } }),
    /BUDGET_EXECUTION_WINDOW_INSUFFICIENT/);
    assert.throws(() => assertHermesAuthorization({ ...auth,
      expiresAt: near }), /BUDGET_AUTHORITY_MISMATCH/);
    assert.equal(existsSync(join(auth.homeRoot, `hermes-${operationId}`)), false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('preflight rejects a configured home outside the effective sandbox temp root', () => {
  const { root, auth } = harness();
  try {
    assert.throws(() => preflightHermesIsolation({ ...auth, homeRoot: '/' }),
      /HERMES_HOME_SCOPE/);
    assert.equal(existsSync(join(auth.homeRoot, `hermes-${operationId}`)), false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('preflight uses the configured home root, profile and execution environment without starting a session', () => {
  const { root, auth, claimPath } = harness();
  try {
    const result = preflightHermesIsolation(auth);
    assert.equal(result.cliHelpVerified, true);
    assert.equal(result.containmentQualified, true);
    assert.equal(result.inferenceProven, false);
    assert.equal(result.gatewayRouteVerified, false);
    assert.equal(result.homeRootSha256, hash(realpathSync(auth.homeRoot)));
    assert.equal(result.profileConfigSha256, hash(profile));
    assert.equal(existsSync(join(auth.homeRoot, `hermes-${operationId}`)), false);
    assert.equal(existsSync(claimPath), true);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('executed route must come from isolated session usage, not requested configuration', () => {
  for (const options of [{ storedProvider: 'other' }, { storedModel: 'other' },
    { omitRoute: true }]) {
    const { root, auth, preparedPath } = harness(options);
    try {
      const result = runHermesExecutor(auth);
      assert.equal(result.status, 'UNCERTAIN');
      assert.equal(existsSync(preparedPath), false);
      assert.equal(runHermesExecutor(auth).reason, 'STARTED_UNPREPARED');
    } finally { rmSync(root, { recursive: true, force: true }); }
  }
  assert.throws(() => readHermesExecutedRoute('/private/tmp/missing', 'profile', 'bad;id'),
    /HERMES_ROUTE_UNVERIFIED/);
});

test('prepared result cannot survive loss of the executed route receipt', () => {
  const { root, auth, preparedPath } = harness();
  try {
    const result = runHermesExecutor(auth);
    assert.equal(result.status, 'OK');
    const db = join(result.home, 'profiles', auth.profile, 'state.db');
    assert.equal(spawnSync('/usr/bin/sqlite3', [db,
      "DELETE FROM session_model_usage WHERE session_id='session-fixture'"]).status, 0);
    assert.throws(() => validateHermesPrepared(auth, preparedPath), /HERMES_PREPARED_SCOPE/);
    assert.throws(() => runHermesExecutor(auth), /HERMES_PREPARED_SCOPE/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('private probe distinguishes actual jail denial, missing fixture and CLI startup failure', () => {
  const { root, auth } = harness();
  try {
    assert.equal(preflightHermesIsolation(auth).provider, 'ollama');
    rmSync(join(auth.dispatchDir, 'fixture.json'));
    assert.throws(() => preflightHermesIsolation(auth), /HERMES_PROBE_FILE_UNAVAILABLE/);
    writeFileSync(join(auth.dispatchDir, 'fixture.json'), '{}', { mode: 0o600 });
    writeFileSync(auth.hermesBin, '#!/bin/sh\necho broken\n', { mode: 0o755 });
    assert.throws(() => preflightHermesIsolation(auth), /HERMES_SANDBOX_BOOT_UNVERIFIED/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('existing tick claim feeds Hermes prepareCommand and prepared receipt is reused', () => {
  const { root, auth, claimPath } = harness();
  try {
    const adapter = fileURLToPath(new URL('../../operations/private-community/hermes-executor-contract.mjs', import.meta.url));
    const budgetFile = join(root, 'budget.json');
    const authFile = join(root, 'hermes-auth.json');
    const dailyDispatchPath = join(auth.dispatchDir, 'daily-dispatch.json');
    const tickPath = join(root, 'tick.json');
    const slot = join(auth.dispatchDir, 'slots', auth.requestId);
    mkdirSync(slot, { recursive: true, mode: 0o700 });
    writeFileSync(join(slot, 'economic-claimed.json'), readFileSync(claimPath), { mode: 0o600 });
    writeFileSync(budgetFile, JSON.stringify(auth.budget), { mode: 0o600 });
    writeFileSync(authFile, JSON.stringify({ ...auth, requestText: undefined,
      budget: undefined, budgetFile }), { mode: 0o600 });
    writeFileSync(dailyDispatchPath, JSON.stringify({ agent: auth.agent,
      mandateId: auth.mandateId, participantId: auth.participantId,
      activityId: auth.activityId, purpose: auth.purpose, commit: auth.commit,
      expiresAt: new Date(Date.now() + 10800000).toISOString() }), { mode: 0o600 });
    const prepareCommand = [process.execPath, adapter, '--prepare-daily-json', authFile, tickPath];
    writeFileSync(tickPath, JSON.stringify({ executorKind: 'Hermes',
      dailyDispatchPath, budgetFile, prepareCommand, prepareStdin: true }), { mode: 0o600 });
    const receipt = { request: { id: auth.requestId, version: auth.requestVersion,
      text: auth.requestText, activityId: auth.activityId,
      participant: { id: '99999999-9999-4999-8999-999999999999' } },
      mandateId: auth.mandateId, participant: { id: auth.participantId },
      agent: auth.agent, activityId: auth.activityId,
      projectId: auth.projectId, groupId: auth.groupId };
    const intent = { source: auth.requestId, mandateId: auth.mandateId,
      expiresAt: Date.now() + 7200000, commit: auth.commit };
    const input = JSON.stringify({ receipt, intent });
    const first = spawnSync(process.execPath, prepareCommand.slice(1),
      { input, encoding: 'utf8', timeout: 10000 });
    assert.equal(first.status, 0, first.stderr);
    assert.equal(JSON.parse(first.stdout).text, 'contribuição fixture');
    const prepared = join(slot, 'prepared.json');
    assert.equal(validateHermesPrepared(auth, prepared).executionReceiptId.length, 64);
    const second = spawnSync(process.execPath, prepareCommand.slice(1),
      { input, encoding: 'utf8', timeout: 10000 });
    assert.equal(second.status, 0, second.stderr);
    assert.equal(second.stdout, first.stdout);
    const altered = JSON.parse(readFileSync(prepared));
    altered.binding.participantId = '00000000-0000-4000-8000-000000000000';
    writeFileSync(prepared, JSON.stringify(altered), { mode: 0o600 });
    const rejected = spawnSync(process.execPath, prepareCommand.slice(1),
      { input, encoding: 'utf8', timeout: 10000 });
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /HERMES_PREPARED_SCOPE/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('invalid grant expiry blocks Hermes before activation', async () => {
  const { assertHermesAuthorization } = await import('../../operations/private-community/hermes-executor-contract.mjs');
  const { root, auth } = harness();
  try {
    assert.throws(() => assertHermesAuthorization({ ...auth, expiresAt: 'invalid' }), /HERMES_EXPIRY_INVALID/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
