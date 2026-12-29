import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';

const source = '99999999-9999-4999-9999-999999999999';
const participantId = '33333333-3333-4333-8333-333333333333';
const mandateId = '44444444-4444-4444-8444-444444444444';
const activityId = '77777777-7777-4777-8777-777777777777';
const projectId = '88888888-8888-4888-8888-888888888888';
const groupId = '99999999-9999-4999-9999-999999999999';
const commit = 'd'.repeat(40);
const declaration = { provider: 'Hermes', model: 'solar-mini-4-5', version: 'current', environment: 'local-cli-macos' };
const tickScript = new URL('../../operations/private-community/coop-dd01-tick.mjs', import.meta.url).pathname;
const stubScript = new URL('./coop-daily-port-stub.mjs', import.meta.url).pathname;

function privateDir(prefix) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), prefix));
  chmodSync(dir, 0o700);
  return dir;
}

const prepareScript = `import { appendFileSync } from 'node:fs';
const payload = JSON.parse(process.argv[2] ?? '{}');
appendFileSync(process.env.PREPARE_COUNTER, JSON.stringify(payload) + '\\n');
console.log(JSON.stringify({ text: 'preparação não deveria ter sido chamada', commit: '${commit}' }));
`;

const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
const counterLines = file => {
  try { return readFileSync(file, 'utf8').split('\\n').filter(Boolean).length; }
  catch { return 0; }
};

test('DD-01 tick refuses absent/invalid/divergent agent before prepare/contribution/journal', { timeout: 120000 }, async (t) => {
  const root = privateDir('dd01-agent-absence-');
  const expiresAt = new Date(Date.now() + 120_000).toISOString();
  const stubProcess = spawn(process.execPath, [stubScript], {
    env: { ...process.env, STUB_EXPIRES_AT: expiresAt },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => { stubProcess.kill(); rmSync(root, { recursive: true, force: true }); });
  const origin = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('stub origin timeout')), 5000);
    stubProcess.stdout.on('data', chunk => {
      const line = chunk.toString();
      if (line.includes('ORIGIN=')) { clearTimeout(timer); resolve(line.trim().split('ORIGIN=')[1].trim()); }
    });
    stubProcess.on('error', reject);
  });

  const postAdmin = async (path, body) => {
    const response = await fetch(`${origin}${path}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    assert.equal(response.status, 200, await response.text());
  };
  const stats = async () => (await fetch(`${origin}/__stats`)).json();

  await postAdmin('/__admin/tasks', { clear: true });
  await postAdmin('/__admin/tasks', { source });

  const cases = [
    ['omit', { omit: true }],
    ['null', { agent: null }],
    ['empty', { agent: '' }],
    ['space', { agent: '   ' }],
    ['zero', { agent: 0 }],
    ['object', { agent: {} }],
    ['divergent', { agent: 'OtherAgent' }],
  ];
  const results = [];

  for (const [name, agentPayload] of cases) {
    await postAdmin('/__admin/read-agent', agentPayload);
    await postAdmin('/__admin/recover-agent', agentPayload);

    const caseDir = privateDir(`dd01-agent-${name}-`);
    writeFileSync(join(caseDir, 'daily-dispatch.json'), JSON.stringify({
      version: 1, origin: 'https://beta-homolog.digitap.com.br',
      activityId, projectId, groupId, mandateId, participantId,
      agent: 'declarado', purpose: 'responder', commit,
      externalInferenceAuthorized: true,
      startsAt: new Date(Date.now() - 1000).toISOString(),
      expiresAt,
    }, null, 2), { mode: 0o600 });

    const counterPath = join(caseDir, 'prepare-counter.jsonl');
    writeFileSync(counterPath, '', { mode: 0o600 });
    const preparePath = join(caseDir, 'prepare.mjs');
    writeFileSync(preparePath, prepareScript.replaceAll('${commit}', commit), { mode: 0o600 });

    const tickConfig = join(caseDir, 'tick.json');
    const resultPath = join(caseDir, 'result.json');
    const logPath = join(caseDir, 'tick-log.jsonl');
    writeFileSync(tickConfig, JSON.stringify({
      dailyDispatchPath: join(caseDir, 'daily-dispatch.json'),
      clientOrigin: origin, declaration, workdir: join(caseDir, 'hermes'),
      purpose: 'responder', prepareCommand: [process.execPath, preparePath],
      resultFile: resultPath, logFile: logPath,
    }, null, 2), { mode: 0o600 });

    const run = spawnSync(process.execPath, [tickScript, '--config', tickConfig], {
      encoding: 'utf8', timeout: 20000,
      env: { ...process.env, PREPARE_COUNTER: counterPath },
    });
    const result = existsSync(resultPath) ? readJson(resultPath) : null;
    const log = existsSync(logPath)
      ? readFileSync(logPath, 'utf8').split('\\n').filter(Boolean).map(JSON.parse)
      : [];
    const journal = existsSync(join(caseDir, 'journal'))
      ? new StateStore(join(caseDir, 'journal')).read()
      : null;
    const finalStats = await stats();

    assert.ok(result, `missing tick result for ${name}`);
    assert.equal(run.status, 0, `${name} must exit cleanly on denial: ${run.stderr}`);
    assert.equal(result.status, 'AUTHORITY_DENIED', `${name} must return a clean denial`);
    assert.notEqual(result.status, 'RESULT_RECORDED', `${name} must not record a contribution`);
    assert.notEqual(result.status, 'RECEIPT_COLLISION', `${name} must not collide/reuse a receipt`);
    assert.equal(result.contribution ?? null, null, `${name} must have no contribution`);
    assert.equal(result.entryId ?? null, null, `${name} must have no entryId`);
    assert.equal(counterLines(counterPath), 0, `${name} must not invoke prepare`);
    assert.equal(finalStats.counts.contribute[source], undefined, `${name} must not contribute`);
    assert.equal(finalStats.counts.confirm, 0, `${name} must not confirm`);
    assert.equal(finalStats.counts.recover, 0, `${name} must not recover`);
    assert.equal(journal?.dailyDispatch?.completed?.[source], undefined, `${name} must not complete the task`);
    assert.equal(journal?.nativeCooperation?.[source], undefined, `${name} must not write a native cooperation entry`);

    results.push({
      name, exit: run.status, stdout: run.stdout.trim(), stderr: run.stderr.trim(),
      tickStatus: result.status, reason: result.reason ?? null,
      prepareCalls: counterLines(counterPath),
      contribution: finalStats.counts.contribute?.[source] ?? null,
      journalCompleted: Boolean(journal?.dailyDispatch?.completed?.[source]),
    });
  }

  console.log(JSON.stringify({
    test: 'dd01-agent-absence',
    cases: results.length,
    results,
    stub_counts: (await stats()).counts,
    entries: (await stats()).entries.length,
    model_calls: 0,
    human_interventions_during_ticks: 0,
    rework: 0,
  }, null, 2));
});
