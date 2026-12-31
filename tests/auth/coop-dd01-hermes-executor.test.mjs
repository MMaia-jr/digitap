import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  prepareHermesInvocation,
  runHermesExecutor,
} from '../../operations/private-community/hermes-executor-contract.mjs';

const scratch = '/private/tmp';

function makeHarness() {
  const root = mkdtempSync(join(scratch, 'dd01-hermes-exec-test-'));
  chmodSync(root, 0o700);
  const fake = join(root, 'fake-hermes.mjs');
  writeFileSync(fake, `#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const args = process.argv.slice(2);
const inIndex = args.indexOf('--in');
const workdir = args[inIndex + 1];
const queryIndex = args.indexOf('--query-file');
const query = readFileSync(args[queryIndex + 1], 'utf8');
const counter = process.env.FAKE_COUNTER;
let count = 0;
try { count = Number(readFileSync(counter, 'utf8')); } catch {}
writeFileSync(counter, String(count + 1));
writeFileSync(join(workdir, 'invocation.json'), JSON.stringify({
  args, home: process.env.HERMES_HOME, cwd: process.cwd(), queryLength: query.length,
}));
if (process.env.FAKE_MODE === 'fail') {
  process.stderr.write('fake failure\\n');
  process.exit(1);
}
const sessionId = process.env.FAKE_SESSION ?? 'sess-fake-1';
process.stdout.write(JSON.stringify({
  type: 'result', sessionId, provider: 'stub', model: 'fake-model',
  text: 'contribuição fixture', exitCode: 0,
}) + '\\n');
`, { mode: 0o755 });
  const profileConfig = join(root, 'profile-config.yaml');
  const profileSoul = join(root, 'profile-SOUL.md');
  writeFileSync(profileConfig, 'model:\n  default: fake-model\n  provider: custom\n', { mode: 0o600 });
  writeFileSync(profileSoul, 'Fixture profile; no shared context.\n', { mode: 0o600 });
  const requestText = 'Receba esta contrarrevisão de fixture e responda sem ferramentas.';
  const auth = {
    kind: 'hermes-executor',
    version: 1,
    operationId: '11111111-1111-4111-8111-111111111111',
    mandateId: 'e9eabc50-1092-47b9-ae6a-f78e716c6eb8',
    participantId: 'd4a21c1d-b8db-47cd-82c9-3eadffea756a',
    agent: 'hermes',
    issuer: 'Marcos',
    subject: 'Marcos',
    projectId: 'ce757e3a-2237-4915-90ce-b852fc395160',
    groupId: 'da83eb2d-1a0c-4c8f-9a98-1d0f666dbabb',
    activityId: 'fae3c1eb-bb47-40b5-856b-30681dccf603',
    requestId: '22222222-2222-4222-8222-222222222222',
    requestVersion: 1,
    requestTextSha256: createHash('sha256').update(requestText).digest('hex'),
    commit: '3333333333333333333333333333333333333333',
    workdir: root,
    homeRoot: root,
    hermesBin: fake,
    profile: 'dd01-test-hermes',
    profileConfig,
    profileSoul,
    provider: 'custom',
    model: 'fake-model',
    maxTurns: 1,
    runBudgetSec: 30,
    requestText,
    budget: {
      limit: 1,
      used: 0,
      remaining: 1,
      exhausted: false,
      additionalCostBRL: 0,
      evidence: 'fixture',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      commandFingerprint: '',
      authorizationId: 'auth-test',
    },
  };
  return { root, auth, counter: join(root, 'invocations'), fake };
}

function readCounter(counter) {
  return existsSync(counter) ? readFileSync(counter, 'utf8') : '0';
}

function prepareWithFingerprint(auth, requestText) {
  const prepared = prepareHermesInvocation(auth, { requestText, skipFingerprint: true });
  auth.budget.commandFingerprint = prepared.commandFingerprint;
  return prepared;
}

test('Hermes executor uses a fresh private profile/home and a tool session', () => {
  const { root, auth, counter } = makeHarness();
  try {
    const prepared = prepareWithFingerprint(auth, auth.requestText);
    process.env.FAKE_COUNTER = counter;
    const result = runHermesExecutor(auth, { requestText: auth.requestText });
    const invocation = JSON.parse(readFileSync(join(result.workdir, 'invocation.json'), 'utf8'));
    assert.equal(result.status, 'OK');
    assert.equal(result.termination, 'completed');
    assert.equal(result.sessionId, 'sess-fake-1');
    assert.equal(result.provider, 'stub');
    assert.equal(result.model, 'fake-model');
    assert.equal(result.reused, false);
    assert.equal(result.retrySafe, false);
    assert.equal(readFileSync(counter, 'utf8'), '1');
    
    const args = invocation.args;
    assert.ok(!args.includes('--continue'));
    assert.ok(!args.includes('--resume'));
    assert.ok(args.includes('--source') && args[args.indexOf('--source') + 1] === 'tool');
    assert.ok(args.includes('--format') && args[args.indexOf('--format') + 1] === 'stream-json');
    assert.ok(args.includes('--max-turns') && args[args.indexOf('--max-turns') + 1] === '1');
    assert.ok(args.includes('--run-budget') && args[args.indexOf('--run-budget') + 1] === '30');
    assert.ok(invocation.home.startsWith(auth.homeRoot));
    assert.notEqual(invocation.home, join(root, '.hermes'));
    assert.equal(readFileSync(join(invocation.home, 'profiles', auth.profile, 'config.yaml'), 'utf8'), readFileSync(auth.profileConfig, 'utf8'));
    assert.ok(result.observationPath?.endsWith(`hermes-observation-${auth.operationId}.json`));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('prepared result is reused without invoking Hermes again', () => {
  const { root, auth, counter } = makeHarness();
  process.env.FAKE_COUNTER = counter;
  try {
    const prepared = prepareWithFingerprint(auth, auth.requestText);
    const first = runHermesExecutor(auth, { requestText: auth.requestText, counter });
    assert.equal(first.status, 'OK');
    writeFileSync(join(auth.workdir, `prepared-${auth.operationId}.json`),
      JSON.stringify({ operationId: auth.operationId, status: 'OK' }), { mode: 0o600 });
    const second = runHermesExecutor(auth, { requestText: auth.requestText });
    assert.equal(second.status, 'OK');
    assert.equal(second.reused, true);
    assert.equal(readFileSync(counter, 'utf8'), '1');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('claimed without prepared is uncertain and does not invoke', () => {
  const { root, auth, counter } = makeHarness();
  try {
    const prepared = prepareWithFingerprint(auth, auth.requestText);
    writeFileSync(join(auth.workdir, `claimed-${auth.operationId}.json`), '{}', { mode: 0o600 });
    process.env.FAKE_COUNTER = counter;
    const result = runHermesExecutor(auth, { requestText: auth.requestText });
    assert.equal(result.status, 'UNCERTAIN');
    assert.equal(result.reason, 'CLAIM_UNPREPARED');
    assert.equal(readCounter(counter), '0');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('missing, expired or mismatched budget fails closed before invocation', () => {
  const { root, auth, counter } = makeHarness();
  try {
    const prepared = prepareWithFingerprint(auth, auth.requestText);
    const missing = { ...auth, budget: { ...auth.budget, remaining: 0 } };
    assert.throws(() => runHermesExecutor(missing, { requestText: auth.requestText }), /BUDGET_REMAINING_INVALID/);
    assert.equal(readCounter(counter), '0');
    const expired = { ...auth, budget: { ...auth.budget, expiresAt: new Date(Date.now() - 1000).toISOString() } };
    assert.throws(() => runHermesExecutor(expired, { requestText: auth.requestText }), /BUDGET_EXPIRED/);
    assert.equal(readCounter(counter), '0');
    const mismatch = { ...auth, budget: { ...auth.budget, commandFingerprint: '0'.repeat(64) } };
    assert.throws(() => runHermesExecutor(mismatch, { requestText: auth.requestText }), /BUDGET_FINGERPRINT_MISMATCH/);
    assert.equal(readCounter(counter), '0');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('Hermes failure is uncertain, not OK, and writes no prepared marker', () => {
  const { root, auth, counter } = makeHarness();
  try {
    const prepared = prepareWithFingerprint(auth, auth.requestText);
    process.env.FAKE_COUNTER = counter;
    process.env.FAKE_MODE = 'fail';
    const result = runHermesExecutor(auth, { requestText: auth.requestText });
    delete process.env.FAKE_MODE;
    assert.equal(result.status, 'UNCERTAIN');
    assert.equal(result.termination, 'uncertain');
    assert.equal(result.hermesExitCode, 1);
    assert.equal(result.observationPath !== null, true);
    assert.ok(!existsSync(join(auth.workdir, `prepared-${auth.operationId}.json`)));
    assert.equal(readFileSync(counter, 'utf8'), '1');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});