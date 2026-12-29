import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHermesClient } from '../../operations/private-community/coop-daily-port-adapter.mjs';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';

let dispatchDailyBeta = null;
try {
  ({ dispatchDailyBeta } = await import('../../operations/private-community/coop46-dispatch-beta.mjs'));
} catch {
  dispatchDailyBeta = null;
}

const first = '11111111-1111-4111-8111-111111111111';
const second = '55555555-5555-4555-8555-555555555555';
const third = '66666666-6666-4666-8666-666666666666';
const fourth = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const fifth = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const participantId = '33333333-3333-4333-8333-333333333333';
const mandateId = '44444444-4444-4444-8444-444444444444';
const activityId = '77777777-7777-4777-8777-777777777777';
const projectId = '88888888-8888-4888-8888-888888888888';
const groupId = '99999999-9999-4999-9999-999999999999';
const commit = 'b'.repeat(40);

test('Hermes real client + Astra dispatcher: two tasks, restart, no human intervention', async (t) => {
  if (!dispatchDailyBeta) return t.skip('daily port not present on this branch; run on candidate/integration branch');
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'hermes-port-cycle-'));
  chmodSync(dir, 0o700);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const config = {
    version: 1, origin: 'https://beta-homolog.digitap.com.br',
    activityId, projectId, groupId, mandateId, participantId,
    agent: 'declarado', purpose: 'responder', commit,
    externalInferenceAuthorized: true,
    startsAt: new Date(Date.now() - 1000).toISOString(),
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
  };
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
  const stubProcess = spawn(process.execPath, [new URL('./coop-daily-port-stub.mjs', import.meta.url).pathname],
    { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, STUB_EXPIRES_AT: config.expiresAt } });
  t.after(() => stubProcess.kill());
  let origin = null;
  const originLine = await new Promise(resolve => {
    const timer = setTimeout(() => resolve(null), 5000);
    stubProcess.stdout.on('data', chunk => {
      const line = chunk.toString();
      if (line.includes('ORIGIN=')) { clearTimeout(timer); resolve(line.trim()); }
    });
  });
  assert.ok(originLine, 'stub origin');
  origin = originLine.split('ORIGIN=')[1].trim();
  const addTask = async source => {
    const response = await fetch(`${origin}/__admin/tasks`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source }) });
    assert.equal(response.status, 200);
  };
  const stats = async () => (await fetch(`${origin}/__stats`)).json();

  const declaration = { provider: 'Hermes', model: 'solar-mini-4-5', version: 'current', environment: 'local-cli-macos' };
  const client = createHermesClient({ clientOrigin: origin, declaration, purpose: 'responder', workdir: join(dir, 'hermes') });
  let preparations = 0;
  const prepare = async () => {
    preparations += 1;
    return { text: 'Resposta verificada à solicitação autorizada.', commit };
  };

  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'RESULT_RECORDED');
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'RESULT_RECORDED');
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'NO_ELIGIBLE_TASK');
  assert.equal(preparations, 2);
  let state0 = await stats();
  assert.equal(state0.counts.contribute[first], 1);
  assert.equal(state0.counts.contribute[second], 1);

  // Restart: new adapter process, fresh deadline, third task; receipts survive.
  await addTask(third);
  const restarted = createHermesClient({ clientOrigin: origin, declaration, purpose: 'responder', workdir: join(dir, 'hermes') });
  assert.equal((await dispatchDailyBeta(dir, { client: restarted, prepare })).status, 'RESULT_RECORDED');
  assert.equal(preparations, 3);
  const state1 = await stats();
  assert.equal(state1.counts.contribute[first], 1);
  assert.equal(state1.counts.contribute[second], 1);
  assert.equal(state1.counts.contribute[third], 1);
  const state = new StateStore(join(dir, 'journal')).read();
  const entries = Object.fromEntries(state1.entries.map(row => [row.source, row.id]));
  assert.equal(state.dailyDispatch.completed[first], entries[first]);
  assert.equal(state.dailyDispatch.completed[second], entries[second]);
  assert.equal(state.dailyDispatch.completed[third], entries[third]);
  assert.equal((await dispatchDailyBeta(dir, { client: restarted, prepare })).status, 'NO_ELIGIBLE_TASK');
  assert.equal(preparations, 3);

  await addTask(fourth);
  assert.equal((await fetch(`${origin}/__admin/uncertain-confirm`, { method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source: fourth }) })).status, 200);
  assert.equal((await dispatchDailyBeta(dir, { client: restarted, prepare })).status,
    'AWAITING_CONTRIBUTION_RECEIPT');
  const fourthEntry = (await stats()).entries.find(row => row.source === fourth)?.id;
  assert.ok(fourthEntry);
  const uncertain = new StateStore(join(dir, 'journal')).read();
  assert.equal(uncertain.nativeCooperation[fourth].claims.contributor.observedEntryId,
    fourthEntry);
  assert.equal(uncertain.nativeCooperation[fourth].claims.contributor.writeUncertain, true);
  assert.equal((await dispatchDailyBeta(dir, { client: restarted, prepare })).status,
    'RESULT_RECORDED');
  assert.equal(preparations, 4);
  const finalStats = await stats();
  assert.equal(finalStats.counts.admissions, 1);
  assert.equal(finalStats.counts.claims, 1);
  assert.equal(finalStats.counts.contribute[fourth], 1);
  assert.equal(new StateStore(join(dir, 'journal')).read().dailyDispatch.completed[fourth],
    fourthEntry);
  assert.equal((await fetch(`${origin}/__admin/purpose`, { method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ purpose: 'solicitar' }) })).status, 200);
  await assert.rejects(dispatchDailyBeta(dir, { client: restarted, prepare }), /PURPOSE_CHANGED/);
  assert.equal((await stats()).counts.contribute[fourth], 1);
  assert.equal(preparations, 4);
  assert.equal((await fetch(`${origin}/__admin/purpose`, { method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ purpose: 'responder' }) })).status, 200);
  await addTask(fifth);
  assert.equal((await fetch(`${origin}/__admin/read-agent`, { method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ agent: 'OtherAgent' }) })).status, 200);
  const divergent = await restarted.operate({ action: 'read' }, fifth, mandateId);
  assert.equal(divergent.agent, 'OtherAgent');
  assert.equal(divergent.configAgent, 'declarado');
  assert.equal(divergent.agentMatchesConfig, false);
  assert.equal(divergent.provenance, 'DIVERGENT');
  await assert.rejects(dispatchDailyBeta(dir, { client: restarted, prepare }), /PARTICIPANT_SCOPE/);
  assert.equal((await stats()).counts.contribute[fifth], undefined);
  assert.equal(preparations, 4);
  console.log('CYCLE_EVIDENCE ' + JSON.stringify({
    preparations, contributes: finalStats.counts.contribute,
    completed: new StateStore(join(dir, 'journal')).read().dailyDispatch.completed,
  }));
});
