import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preflightLlamaUnitDaily, prepareLocalCodexDaily } from
  '../../operations/private-community/run-local-codex.mjs';
import { localInferenceSandbox } from '../../operations/private-community/run-local-codex.mjs';
import { llamaUnitScratch, probeLlamaUnit } from
  '../../operations/private-community/llama-local-unit.mjs';

test('UDS static preflight binds the source but cannot claim an economic unit', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dd01-llama-fixture-'));
  try {
    const source = '12345678-1234-4123-8123-123456789abc';
    const activity = '22345678-1234-4123-8123-123456789abc';
    const participant = '32345678-1234-4123-8123-123456789abc';
    const mandate = '42345678-1234-4123-8123-123456789abc';
    const project = '52345678-1234-4123-8123-123456789abc';
    const group = '62345678-1234-4123-8123-123456789abc';
    const commit = 'a'.repeat(40);
    const expiresAt = new Date(Date.now() + 3600_000).toISOString();
    const config = { version: 1, origin: 'https://beta-homolog.digitap.com.br',
      externalInferenceAuthorized: true, agent: 'Codex', purpose: 'responder',
      inferenceMode: 'llama-uds', model: 'qwen2.5-coder:3b',
      participantId: participant, mandateId: mandate, activityId: activity,
      projectId: project, groupId: group, commit, expiresAt };
    writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
    const receipt = { request: { id: source, activityId: activity,
      text: 'Qual é o menor bloqueio observado?',
      participant: { id: '72345678-1234-4123-8123-123456789abc' } },
    mandateId: mandate, agent: 'Codex', participant: { id: participant },
    activityId: activity, projectId: project, groupId: group };
    const intent = { source, mandateId: mandate, expiresAt: Date.parse(expiresAt), commit };
    const probe = async ({ binding }) => ({ binding,
      serverContainment: 'STATIC_UDS_PROBES_NO_INFERENCE',
      sameUidClientWithoutKey: 'HTTP_401', sharedTcp: 'CURL_7_WITH_SHARED_LISTENER_PRESENT',
      inferenceCalls: 0, economicClaims: 0, templateBytes: 2506,
      templateSha256: '55b2f4a26ac9ee719330a61a0c39d9e538b0e9322212f048326318cff4f8674a',
      profileTemplateSha256: 'b'.repeat(64), serverSha256: 'c'.repeat(64),
      modelSha256: 'd'.repeat(64) });
    const preflight = await preflightLlamaUnitDaily(dir, receipt, intent, { unitProbe: probe });
    assert.equal(preflight.serverContainment, 'STATIC_UDS_PROBES_NO_INFERENCE');
    assert.equal(preflight.requesterParticipantId, receipt.request.participant.id);
    assert.equal(existsSync(join(dir, 'slots')), false);
    await assert.rejects(prepareLocalCodexDaily(dir, receipt, intent),
      /LLAMA_UDS_E7_COGNITIVE_HOLD/);
    assert.equal(existsSync(join(dir, 'slots')), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('startup deadline terminates the isolated server and removes scratch', async () => {
  const { rootDir, safeDir } = llamaUnitScratch();
  const baseProfile = localInferenceSandbox(rootDir, safeDir, null, rootDir);
  await assert.rejects(probeLlamaUnit({ baseProfile, rootDir, safeDir,
    binding: 'e'.repeat(64), startupMaxMs: 0 }), /LLAMA_SERVER_TIMEOUT/);
  assert.equal(existsSync(rootDir), false);
});
