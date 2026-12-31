import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { preflightLlamaUnitDaily, prepareLocalCodexDaily, releaseLlamaScratch } from
  '../../operations/private-community/run-local-codex.mjs';
import { localInferenceSandbox } from '../../operations/private-community/run-local-codex.mjs';
import { llamaUnitScratch, probeLlamaUnit, parseLlamaCompletion,
  recoverLlamaUnitScratch } from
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
      /LLAMA_ECONOMIC_CLAIM_REQUIRED/);
    assert.equal(existsSync(join(dir, 'slots')), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('UDS completion requires an observed model, stop and bounded usage', () => {
  const response = { model: 'model.gguf', choices: [{ finish_reason: 'stop',
    message: { role: 'assistant', content: 'Uma ação focal.' } }],
  usage: { prompt_tokens: 100, completion_tokens: 8 } };
  assert.equal(parseLlamaCompletion(response, 'model.gguf', 250).text, 'Uma ação focal.');
  assert.throws(() => parseLlamaCompletion({ ...response,
    choices: [{ ...response.choices[0], finish_reason: 'length' }] }, 'model.gguf', 250),
  /LLAMA_OUTPUT_INCOMPLETE/);
  assert.throws(() => parseLlamaCompletion(response, 'outro-modelo', 250),
    /LLAMA_OUTPUT_INCOMPLETE/);
  assert.throws(() => parseLlamaCompletion({ ...response,
    choices: [{ ...response.choices[0], message: { role: 'assistant', content: 'x',
      tool_calls: [{}] } }] }, 'model.gguf', 250), /LLAMA_OUTPUT_INCOMPLETE/);
});

test('runner preserves an unconfirmed unit witness instead of deleting it', () => {
  const { rootDir, safeDir } = llamaUnitScratch();
  try {
    writeFileSync(join(rootDir, 'unit-failure.json'), '{"code":"LLAMA_ORPHAN_PROCESS"}',
      { mode: 0o600 });
    writeFileSync(join(safeDir, 'model.gguf'), 'private residue', { mode: 0o600 });
    releaseLlamaScratch(rootDir, true, false);
    assert.equal(existsSync(join(rootDir, 'unit-failure.json')), true);
    assert.equal(existsSync(join(safeDir, 'model.gguf')), true);
    releaseLlamaScratch(rootDir, false, false);
    assert.equal(existsSync(rootDir), false);
  } finally { rmSync(rootDir, { recursive: true, force: true }); }
});

test('startup deadline terminates the isolated server and removes scratch', async () => {
  const { rootDir, safeDir } = llamaUnitScratch();
  const baseProfile = localInferenceSandbox(rootDir, safeDir, null, rootDir);
  await assert.rejects(probeLlamaUnit({ baseProfile, rootDir, safeDir,
    binding: 'e'.repeat(64), startupMaxMs: 0 }), /LLAMA_SERVER_TIMEOUT/);
  assert.equal(existsSync(rootDir), false);
});

test('normal static completion closes the watcher, server and private scratch', async () => {
  const { rootDir, safeDir } = llamaUnitScratch();
  const baseProfile = localInferenceSandbox(rootDir, safeDir, null, rootDir);
  const observed = await probeLlamaUnit({ baseProfile, rootDir, safeDir,
    binding: 'c'.repeat(64) });
  assert.equal(observed.inferenceCalls, 0);
  assert.equal(existsSync(rootDir), false);
});

test('parent interruption makes the watcher erase private request residues', async () => {
  const { rootDir, safeDir } = llamaUnitScratch();
  const helper = pathToFileURL(fileURLToPath(new URL('../../operations/private-community/llama-local-unit.mjs', import.meta.url))).href;
  const runner = pathToFileURL(fileURLToPath(new URL('../../operations/private-community/run-local-codex.mjs', import.meta.url))).href;
  const program = `import { probeLlamaUnit } from ${JSON.stringify(helper)};
import { localInferenceSandbox } from ${JSON.stringify(runner)};
import { writeFileSync } from 'node:fs';
const { TEST_ROOT, TEST_SAFE } = process.env;
await probeLlamaUnit({ rootDir: TEST_ROOT, safeDir: TEST_SAFE,
  baseProfile: localInferenceSandbox(TEST_ROOT, TEST_SAFE, null, TEST_ROOT),
  binding: '${'f'.repeat(64)}',
  onStaticVerified: async () => { writeFileSync(TEST_SAFE + '/private-request.json', '{"private":true}');
    writeFileSync(TEST_SAFE + '/ready.marker', 'ready');
    await new Promise(() => setInterval(() => {}, 1000)); } });`;
  const child = spawn(process.execPath, ['--input-type=module', '-e', program], {
    env: { ...process.env, TEST_ROOT: rootDir, TEST_SAFE: safeDir },
    stdio: ['ignore', 'ignore', 'pipe'] });
  let childError = '';
  child.stderr.on('data', data => { childError += data.toString(); });
  try {
    const deadline = Date.now() + 45000;
    while (!existsSync(join(safeDir, 'ready.marker')) && Date.now() < deadline && child.exitCode === null)
      await new Promise(resolve => setTimeout(resolve, 200));
    assert.equal(existsSync(join(safeDir, 'ready.marker')), true,
      `static unit did not become ready: ${childError.slice(0, 500)}`);
    child.kill('SIGKILL');
    if (child.exitCode === null && child.signalCode === null)
      await new Promise(resolve => child.once('exit', resolve));
    const cleanupDeadline = Date.now() + 10000;
    while (readdirSync(safeDir).length && Date.now() < cleanupDeadline)
      await new Promise(resolve => setTimeout(resolve, 200));
    assert.deepEqual(readdirSync(safeDir), []);
    assert.equal(existsSync(join(rootDir, 'unit-owner.json')), true);
    const recoveryDeadline = Date.now() + 10000;
    while (existsSync(rootDir) && Date.now() < recoveryDeadline) {
      recoverLlamaUnitScratch(Date.now() + 180000);
      if (existsSync(rootDir)) await new Promise(resolve => setTimeout(resolve, 200));
    }
    assert.equal(existsSync(rootDir), false);
  } finally {
    if (child.exitCode === null) child.kill('SIGKILL');
    rmSync(rootDir, { recursive: true, force: true });
  }
});

for (const phase of ['onBeforeWatcher', 'onWatcherStarted']) {
  test(`interruption during startup at ${phase} is recoverable without inference`, async () => {
    const { rootDir, safeDir } = llamaUnitScratch();
    const helper = new URL('../../operations/private-community/llama-local-unit.mjs', import.meta.url).href;
    const runner = new URL('../../operations/private-community/run-local-codex.mjs', import.meta.url).href;
    const program = `import { probeLlamaUnit } from ${JSON.stringify(helper)};
import { localInferenceSandbox } from ${JSON.stringify(runner)};
import { writeFileSync } from 'node:fs';
const { TEST_ROOT, TEST_SAFE } = process.env;
await probeLlamaUnit({ rootDir: TEST_ROOT, safeDir: TEST_SAFE,
  baseProfile: localInferenceSandbox(TEST_ROOT, TEST_SAFE, null, TEST_ROOT),
  binding: '${'d'.repeat(64)}',
  ${phase}: async () => { writeFileSync(TEST_SAFE + '/health.json', 'startup');
    await new Promise(() => setInterval(() => {}, 1000)); } });`;
    const child = spawn(process.execPath, ['--input-type=module', '-e', program], {
      env: { ...process.env, TEST_ROOT: rootDir, TEST_SAFE: safeDir },
      stdio: ['ignore', 'ignore', 'pipe'] });
    let childError = '';
    child.stderr.on('data', data => { childError += data.toString(); });
    try {
      const deadline = Date.now() + 45000;
      while ((!existsSync(join(safeDir, 'health.json')) ||
        (phase === 'onWatcherStarted' && !existsSync(join(rootDir, 'unit-server.json')))) &&
        Date.now() < deadline && child.exitCode === null)
        await new Promise(resolve => setTimeout(resolve, 200));
      assert.equal(existsSync(join(safeDir, 'health.json')), true,
        `startup marker missing: ${childError.slice(0, 400)}`);
      if (phase === 'onWatcherStarted')
        assert.equal(existsSync(join(rootDir, 'unit-server.json')), true);
      child.kill('SIGKILL');
      if (child.exitCode === null && child.signalCode === null)
        await new Promise(resolve => child.once('exit', resolve));
      const cleanupDeadline = Date.now() + 10000;
      while (existsSync(join(safeDir, 'model.gguf')) &&
        phase === 'onWatcherStarted' && Date.now() < cleanupDeadline)
        await new Promise(resolve => setTimeout(resolve, 200));
      const recoveryDeadline = Date.now() + 10000;
      while (existsSync(rootDir) && Date.now() < recoveryDeadline) {
        recoverLlamaUnitScratch(Date.now() + 180000);
        if (existsSync(rootDir)) await new Promise(resolve => setTimeout(resolve, 200));
      }
      assert.equal(existsSync(rootDir), false, 'private startup residue retained');
    } finally {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
      rmSync(rootDir, { recursive: true, force: true });
    }
  });
}
