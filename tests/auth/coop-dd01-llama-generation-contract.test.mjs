import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepareLocalCodexDaily } from '../../operations/private-community/run-local-codex.mjs';
import { claimPreparationBudget, preparationFingerprint, staticPreparation } from
  '../../operations/private-community/coop-dd01-tick.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');

test('cognitive mode cannot enter the static preparation path', () => {
  const fixture = { prepareText: 'static', prepareCommit: 'a'.repeat(40),
    deterministicFixture: true };
  for (const inferenceMode of ['llama-uds', 'ollama-direct', 'ollama-local'])
    assert.throws(() => staticPreparation(fixture,
      { agent: 'declarado', inferenceMode }), /COGNITIVE_STATIC_PREPARATION_DENIED/);
  assert.throws(() => staticPreparation(fixture,
    { agent: 'Codex' }), /COGNITIVE_STATIC_PREPARATION_DENIED/);
  assert.throws(() => staticPreparation({ ...fixture, deterministicFixture: false },
    { agent: 'declarado' }), /COGNITIVE_STATIC_PREPARATION_DENIED/);
  assert.deepEqual(staticPreparation(fixture, { agent: 'declarado' }),
    { text: 'static', commit: 'a'.repeat(40) });
});

test('a short economic window cannot create a UDS claim', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dd01-llama-short-budget-'));
  try {
    const source = '12345678-1234-4123-8123-123456789abc';
    const activityId = '22345678-1234-4123-8123-123456789abc';
    const mandateId = '42345678-1234-4123-8123-123456789abc';
    const participantId = '32345678-1234-4123-8123-123456789abc';
    const now = Date.now();
    const script = join(dir, 'prepare.mjs'), budgetFile = join(dir, 'budget.json');
    const dailyDispatchPath = join(dir, 'daily-dispatch.json');
    writeFileSync(script, '/* fixture */', { mode: 0o600 });
    const config = { dailyDispatchPath, budgetFile,
      prepareCommand: [process.execPath, script] };
    const daily = { activityId, mandateId, participantId, inferenceMode: 'llama-uds',
      expiresAt: new Date(now + 180000).toISOString() };
    writeFileSync(budgetFile, JSON.stringify({ limit: 1, used: 0, remaining: 1,
      exhausted: false, authorization: { mandateId, participantId, additionalCostBRL: 0,
        evidence: 'synthetic focal budget #1234567890',
        expiresAt: new Date(now + 120000).toISOString(),
        commandFingerprint: preparationFingerprint(config.prepareCommand) } }), { mode: 0o600 });
    assert.throws(() => claimPreparationBudget(config, daily, source, now),
      /ECONOMIC_WINDOW_TOO_SHORT/);
    assert.equal(existsSync(join(dir, 'slots')), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('synthetic UDS contract binds one economic claim to one prepared contribution', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dd01-llama-contract-'));
  const savedEnv = { attempt: process.env.DIGITAP_ATTEMPT_ID,
    fingerprint: process.env.DIGITAP_COMMAND_FINGERPRINT,
    budget: process.env.DIGITAP_BUDGET_FILE };
  try {
    const source = '12345678-1234-4123-8123-123456789abc';
    const activityId = '22345678-1234-4123-8123-123456789abc';
    const participantId = '32345678-1234-4123-8123-123456789abc';
    const mandateId = '42345678-1234-4123-8123-123456789abc';
    const projectId = '52345678-1234-4123-8123-123456789abc';
    const groupId = '62345678-1234-4123-8123-123456789abc';
    const attemptId = '72345678-1234-4123-8123-123456789abc';
    const commandFingerprint = 'e'.repeat(64);
    const commit = 'a'.repeat(40);
    const expiresAt = new Date(Date.now() + 20 * 60_000).toISOString();
    const authExpiresAt = new Date(Date.now() + 10 * 60_000).toISOString();
    const config = { version: 1, origin: 'https://beta-homolog.digitap.com.br',
      externalInferenceAuthorized: true, agent: 'Codex', purpose: 'responder',
      inferenceMode: 'llama-uds', model: 'qwen2.5-coder:3b', participantId,
      mandateId, activityId, projectId, groupId, commit, expiresAt };
    const receipt = { request: { id: source, activityId, text: 'Analise este impedimento.',
      participant: { id: '82345678-1234-4123-8123-123456789abc' } },
    mandateId, agent: 'Codex', participant: { id: participantId },
    activityId, projectId, groupId };
    const intent = { source, mandateId, expiresAt: Date.parse(expiresAt), commit };
    const evidence = 'Autorização focal #1234567890';
    const authorizationId = hash(JSON.stringify({ mandateId, participantId,
      additionalCostBRL: 0, evidenceId: '1234567890' }));
    const budgetFile = join(dir, 'budget.json');
    writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
    writeFileSync(budgetFile, JSON.stringify({ limit: 1, used: 0, remaining: 1,
      exhausted: false, authorization: { mandateId, participantId,
        additionalCostBRL: 0, evidence, expiresAt: authExpiresAt,
        commandFingerprint } }), { mode: 0o600 });
    mkdirSync(join(dir, 'slots', source), { recursive: true, mode: 0o700 });
    writeFileSync(join(dir, 'slots', source, 'economic-claimed.json'), JSON.stringify({
      source, activityId, mandateId, participantId, attemptId,
      commandFingerprint, authorizationId }), { mode: 0o600 });
    process.env.DIGITAP_ATTEMPT_ID = attemptId;
    process.env.DIGITAP_COMMAND_FINGERPRINT = commandFingerprint;
    process.env.DIGITAP_BUDGET_FILE = budgetFile;
    let calls = 0;
    const unitProbe = async ({ binding, generation }) => {
      calls++;
      assert.equal(generation.text, receipt.request.text);
      return { binding, serverContainment: 'STATIC_UDS_PROBES_NO_INFERENCE',
        inferenceCalls: 1, modelSha256: 'b'.repeat(64), serverSha256: 'c'.repeat(64),
        templateSha256: 'd'.repeat(64), profileTemplateSha256: 'f'.repeat(64),
        completion: { text: 'Impedimento focal; revisar a origem.', observedModel: 'model.gguf',
          finishReason: 'stop', promptTokens: 100, completionTokens: 10 } };
    };
    const first = await prepareLocalCodexDaily(dir, receipt, intent, undefined, { unitProbe });
    assert.match(first.text, /Impedimento focal/);
    assert.equal(calls, 1);
    assert.equal(JSON.parse(readFileSync(join(dir, 'slots', source, 'execution-observation.json'))).completed, true);
    assert.equal(existsSync(join(dir, 'slots', source, 'prepared.json')), true);
    const again = await prepareLocalCodexDaily(dir, receipt, intent, undefined, { unitProbe });
    assert.deepEqual(again, first);
    assert.equal(calls, 1);
  } finally {
    for (const [key, value] of Object.entries({ DIGITAP_ATTEMPT_ID: savedEnv.attempt,
      DIGITAP_COMMAND_FINGERPRINT: savedEnv.fingerprint,
      DIGITAP_BUDGET_FILE: savedEnv.budget })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
    rmSync(dir, { recursive: true, force: true });
  }
});
