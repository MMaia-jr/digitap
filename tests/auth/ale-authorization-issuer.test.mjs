import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { assertHermesAuthorization, hermesInvocationFingerprint } from '../../operations/private-community/hermes-executor-contract.mjs';
import { validateProfile } from '../../operations/private-community/ale-uds.mjs';
import { deriveHermesFingerprint, issueHermesAuthorization, stageHermesAuthorization } from '../../operations/private-community/ale-authorization-issuer.mjs';

const profile = 'model:\n  default: qwen2.5-coder:3b\n  provider: ollama\n' +
  '  base_url: http://127.0.0.1:11434/v1\nagent:\n  run_budget_seconds: 90\n' +
  'platform_toolsets:\n  cli: []\nfallback_providers: []\n';
const U = {
  mandate: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  participant: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  request: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  project: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  group: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  activity: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
};
const profileName = 'dd01issuer';

function fixture({ budgetMutation = null, evidence = 'synthetic owner authorization', exhausted = false, derive = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'dd01-issuer-'));
  chmodSync(root, 0o700);
  const runtime = join(root, 'runtime');
  const dispatchDir = join(root, 'dispatch');
  const homeRoot = join(root, 'home');
  const workdir = join(homeRoot, 'work');
  for (const dir of [runtime, dispatchDir, homeRoot, workdir]) mkdirSync(dir, { mode: 0o700 });
  const hermesBin = join(runtime, 'hermes');
  writeFileSync(hermesBin, '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  const profileConfig = join(root, 'config.yaml');
  const profileSoul = join(root, 'SOUL.md');
  writeFileSync(profileConfig, profile, { mode: 0o600 });
  writeFileSync(profileSoul, 'synthetic soul\n', { mode: 0o600 });
  const base = {
    mandateId: U.mandate, participantId: U.participant, projectId: U.project,
    groupId: U.group, activityId: U.activity,
    commit: 'a'.repeat(40), requestId: U.request, requestVersion: 1,
    requestText: 'Sintético: autorização de teste, sem credencial real.',
    purpose: 'responder', agent: 'declarado', executor: 'hermes',
    dispatchDir, workdir, homeRoot, hermesBin, profile: profileName,
    profileConfig, profileSoul,
    runtimeReadRoots: [runtime], runtimeEvidenceFiles: [hermesBin],
    maxTurns: 1, runBudgetSec: 30, provider: 'ollama',
    model: 'qwen2.5-coder:3b',
    expiresAt: new Date(Date.now() + 3 * 3600000).toISOString(),
    budget: {
      limit: 2, used: 0, remaining: 2, exhausted,
      additionalCostBRL: 0, evidence,
      authorizationId: 'synthetic-auth', mandateId: U.mandate,
      participantId: U.participant,
      expiresAt: new Date(Date.now() + 2 * 3600000).toISOString(),
    },
  };
  const budget = budgetMutation ? { ...base.budget, ...budgetMutation } : base.budget;
  const input = {
    ...base,
    budget,
    externalInferenceAuthorized: true,
    authority: {
      grantedBy: 'Marcos Maia', grantedAt: new Date(Date.now() - 60000).toISOString(),
      expiresAt: base.expiresAt, status: 'granted', revoked: false,
      authorizationId: 'synthetic-auth', mandateId: U.mandate, participantId: U.participant, purpose: 'responder',
      externalInferenceAuthorized: true,
    },
  };
  if (derive) {
    const fp = deriveHermesFingerprint(input);
    budget.commandFingerprint = fp;
    budget.executorFingerprint = fp;
  } else {
    budget.commandFingerprint = '0'.repeat(64);
    budget.executorFingerprint = '0'.repeat(64);
  }
  return { root, input, budget };
}

test('issuer stages Hermes authorization from synthetic mandate/request/budget without inventing budget fields', () => {
  const { root, input } = fixture();
  try {
    const staged = stageHermesAuthorization(input, { outputDir: join(root, 'staged') });
    assert.equal(staged.auth.kind, 'hermes-executor');
    assert.equal(staged.auth.requestTextSha256.length, 64);
    assert.equal(staged.budget.commandFingerprint, staged.budget.executorFingerprint);
    assert.match(staged.budget.commandFingerprint, /^[0-9a-f]{64}$/);
    assert.equal(staged.budget.commandFingerprint, hermesInvocationFingerprint(staged.auth));
    assert.equal(existsSync(join(staged.dispatchDir, 'hermes-auth.json')), true);
    assert.equal((lstatSync(join(staged.dispatchDir, 'hermes-auth.json')).mode & 0o077), 0);
    assertHermesAuthorization(staged.auth);
    const tick = JSON.parse(readFileSync(join(staged.dispatchDir, 'tick.json'), 'utf8'));
    assert.equal(tick.executorKind, 'Hermes');
    assert.equal(tick.allowedSourceId, U.request);
    assert.equal(tick.prepareStdin, true);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('ale-uds-v1 issuer composition pins source/consent and passes profile', () => {
  const { root, input } = fixture();
  try {
    const staged = stageHermesAuthorization({ ...input, operationAuthority: 'ale-uds-v1',
      consentDecidedAt: new Date(Date.now() - 1000).toISOString() },
      { outputDir: join(root, 'ale') });
    assert.equal(staged.daily.operationAuthority, 'ale-uds-v1');
    assert.equal(staged.daily.expectedSourceId, staged.tick.allowedSourceId);
    assert.ok(Number.isFinite(Date.parse(staged.daily.consentDecidedAt)));
    assert.equal(staged.tick.allowedSourceId, staged.daily.expectedSourceId);
    validateProfile(staged.tick, staged.daily);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('issuer preserves consumed budget when re-staging the same authorization', () => {
  const { root, input } = fixture();
  const outputDir = join(root, 'staged');
  try {
    const first = stageHermesAuthorization(input, { outputDir });
    const budgetPath = join(first.dispatchDir, 'budget.json');
    const consumed = JSON.parse(readFileSync(budgetPath, 'utf8'));
    consumed.used = 1; consumed.remaining = 1; consumed.exhausted = false;
    writeFileSync(budgetPath, JSON.stringify(consumed), { mode: 0o600 });
    const reissueInput = { ...input, budget: { ...input.budget, used: 0, remaining: 2, exhausted: false } };
    const second = stageHermesAuthorization(reissueInput, { outputDir });
    assert.equal(second.budget.used, 1);
    assert.equal(second.budget.remaining, 1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('issuer refuses symlinked output directories', () => {
  const { root, input } = fixture();
  try {
    const outside = join(root, 'outside');
    mkdirSync(outside, { mode: 0o700 });
    const link = join(root, 'link');
    symlinkSync(outside, link);
    assert.throws(() => stageHermesAuthorization(input, { outputDir: link }), /OUTPUT_DIR_UNTRUSTED/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('issuer rejects a budget belonging to another mandate or participant', () => {
  const { root, input } = fixture({ budgetMutation: { mandateId: U.participant }, derive: false });
  try {
    assert.throws(() => issueHermesAuthorization(input), /AUTHORITY_BUDGET_MISMATCH|BUDGET_AUTHORITY_MISMATCH/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('issuer rejects missing authority, revocation, expiry and default profile', () => {
  const cases = [
    { authority: undefined },
    { authority: { ...fixture().input.authority, revoked: true } },
    { authority: { ...fixture().input.authority, expiresAt: new Date(Date.now() - 1000).toISOString() } },
    { profile: undefined },
  ];
  for (const change of cases) {
    const { root, input } = fixture();
    const patched = { ...input, ...change };
    if (change.authority === undefined) delete patched.authority;
    try { assert.throws(() => issueHermesAuthorization(patched), /AUTHORITY_|PROFILE_REQUIRED/); }
    finally { rmSync(root, { recursive: true, force: true }); }
  }
});

test('issuer rejects stale budget fingerprints and unsupported executors', () => {
  const { root, input } = fixture();
  try {
    input.budget.commandFingerprint = '0'.repeat(64);
    input.budget.executorFingerprint = '0'.repeat(64);
    assert.throws(() => issueHermesAuthorization(input), /BUDGET_FINGERPRINT_MISMATCH/);
    assert.throws(() => stageHermesAuthorization({ ...input, executor: 'uds' }, { outputDir: join(root, 'uds') }), /UNSUPPORTED_EXECUTOR/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('issuer rejects missing evidence, exhausted budget and expiry shorter than the run', () => {
  for (const options of [
    { evidence: '', derive: false },
    { exhausted: true, derive: false },
    { budgetMutation: { expiresAt: new Date(Date.now() + 10000).toISOString() }, derive: false },
  ]) {
    const { root, input } = fixture(options);
    try { assert.throws(() => issueHermesAuthorization(input), /BUDGET_/); }
    finally { rmSync(root, { recursive: true, force: true }); }
  }
});

test('reissue cannot increase the existing ceiling or extend the budget', () => {
  const { root, input } = fixture();
  const outputDir = join(root, 'staged');
  try {
    stageHermesAuthorization(input, { outputDir });
    const path = join(outputDir, 'budget.json');
    const before = readFileSync(path, 'utf8');
    for (const delta of [{ limit: 3, remaining: 3 },
      { expiresAt: new Date(Date.parse(input.budget.expiresAt) + 1000).toISOString() }]) {
      assert.throws(() => stageHermesAuthorization({
        ...input, budget: { ...input.budget, ...delta }
      }, { outputDir }), /BUDGET_REISSUE_SCOPE/);
      assert.equal(readFileSync(path, 'utf8'), before);
    }
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('issuer holds on competing economic reservation or interrupted publication', async () => {
  const { StateStore } = await import('../../operations/connect-01/ale-001/formation-state.mjs');
  const { root, input } = fixture();
  const outputDir = join(root, 'staged');
  try {
    const store = new StateStore(join((await import('node:fs')).realpathSync(root), 'staged'));
    const release = store.lock('economic.lock');
    try {
      assert.throws(() => stageHermesAuthorization(input, { outputDir }), /BUSY|LOCK/);
    } finally { release(); }
    writeFileSync(join(outputDir, 'publishing.json'), '{}', { mode: 0o600 });
    assert.throws(() => stageHermesAuthorization(input, { outputDir }), /PUBLICATION_UNCERTAIN/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('tick and issuer share one reservation lock and stop on mixed generation', async () => {
  const { claimPreparationBudget } = await import('../../operations/private-community/coop-dd01-tick.mjs');
  const { StateStore } = await import('../../operations/connect-01/ale-001/formation-state.mjs');
  const { root, input } = fixture();
  const dir = join((await import('node:fs')).realpathSync(root), 'staged');
  try {
    const { daily, tick } = stageHermesAuthorization(input, { outputDir: dir });
    const release = new StateStore(dir).lock('economic.lock');
    try {
      assert.throws(() => claimPreparationBudget(tick, daily, input.requestId), /BUSY/);
    } finally { release(); }
    writeFileSync(join(dir, 'publishing.json'), '{}', { mode: 0o600 });
    assert.throws(() => claimPreparationBudget(tick, daily, input.requestId), /PUBLICATION_UNCERTAIN/);
    assert.equal(existsSync(join(dir, 'slots')), false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('ale-uds-v1 pinned profile rejects malformed pins and retains LocalUDS boundary', () => {
  const { root, input } = fixture();
  try {
    const { tick, daily } = stageHermesAuthorization({ ...input, operationAuthority: 'ale-uds-v1',
      consentDecidedAt: new Date(Date.now() - 1000).toISOString() },
      { outputDir: join(root, 'ale') });
    assert.doesNotThrow(() => validateProfile(tick, daily));
    const denial = /ALE_UDS_AUTHORITY_DENIED/;
    for (const pin of ['not-a-uuid', 1, true]) {
      assert.throws(() => validateProfile({ ...tick, allowedSourceId: pin },
        { ...daily, expectedSourceId: pin }), denial);
    }
    assert.throws(() => validateProfile({ ...tick, allowedSourceId: U.participant }, daily), denial);
    assert.throws(() => validateProfile({ ...tick, allowedSourceId: undefined }, daily), denial);
    assert.throws(() => validateProfile(tick, { ...daily, consentDecidedAt: undefined }), denial);
    const local = { ...tick, executorKind: 'LocalUDS',
      prepareCommand: [process.execPath,
        fileURLToPath(new URL('../../operations/private-community/run-local-codex.mjs', import.meta.url)),
        '--prepare-daily-json', tick.dailyDispatchPath],
      declaration: { model: 'qwen2.5-coder-3b', provider: 'llama-uds' } };
    const localDaily = { ...daily, inferenceMode: 'llama-uds', model: 'qwen2.5-coder:3b' };
    assert.doesNotThrow(() => validateProfile({ ...local, allowedSourceId: undefined },
      { ...localDaily, expectedSourceId: undefined }));
    assert.throws(() => validateProfile(local, localDaily), denial);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
