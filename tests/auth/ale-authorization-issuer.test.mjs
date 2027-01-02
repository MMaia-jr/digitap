import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { assertHermesAuthorization, hermesInvocationFingerprint } from '../../operations/private-community/hermes-executor-contract.mjs';
import { issueHermesAuthorization, stageHermesAuthorization } from '../../operations/private-community/ale-authorization-issuer.mjs';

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

function fixture({ budgetMutation = null, evidence = 'synthetic owner authorization', exhausted = false } = {}) {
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
    purpose: 'responder', agent: 'declarado',
    dispatchDir, workdir, homeRoot, hermesBin, profile: profileName,
    profileConfig, profileSoul,
    runtimeReadRoots: [runtime], runtimeEvidenceFiles: [hermesBin],
    maxTurns: 1, runBudgetSec: 30, provider: 'ollama',
    model: 'qwen2.5-coder:3b',
    expiresAt: new Date(Date.now() + 3 * 3600000).toISOString(),
    budget: {
      limit: 1, used: 0, remaining: 1, exhausted,
      additionalCostBRL: 0, evidence,
      authorizationId: 'synthetic-auth', mandateId: U.mandate,
      participantId: U.participant,
      expiresAt: new Date(Date.now() + 2 * 3600000).toISOString(),
    },
  };
  const budget = budgetMutation ? { ...base.budget, ...budgetMutation } : base.budget;
  return { root, input: { ...base, budget }, budget };
}

test('issuer stages Hermes authorization from synthetic mandate/request/budget without inventing budget fields', () => {
  const { root, input } = fixture();
  try {
    const staged = stageHermesAuthorization(input);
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

test('issuer rejects a budget belonging to another mandate or participant', () => {
  const { root, input } = fixture({ budgetMutation: { mandateId: U.participant } });
  try {
    assert.throws(() => issueHermesAuthorization(input), /BUDGET_AUTHORITY_MISMATCH/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('issuer rejects missing evidence, exhausted budget and expiry shorter than the run', () => {
  for (const options of [
    { evidence: '' },
    { exhausted: true },
    { budgetMutation: { expiresAt: new Date(Date.now() + 10000).toISOString() } },
  ]) {
    const { root, input } = fixture(options);
    try { assert.throws(() => issueHermesAuthorization(input), /BUDGET_/); }
    finally { rmSync(root, { recursive: true, force: true }); }
  }
});
