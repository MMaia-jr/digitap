import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHermesClient } from '../../operations/private-community/coop-daily-port-adapter.mjs';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';

import { dailyCooperationPort } from '../../operations/connect-01/ale-001/cooperation-native.mjs';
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

test('real CLI provenance refuses invalid read and recover before work', async (t) => {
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

  await client.list();
  const setAgent = async (action, value) => {
    const response = await fetch(`${origin}/__admin/${action}-agent`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(value),
    });
    assert.equal(response.status, 200);
  };
  const cases = [{ omit: true }, { agent: null }, { agent: '' }, { agent: '  ' },
    { agent: 0 }, { agent: {} }, { agent: 'OtherAgent' }];
  for (const value of cases) {
    await setAgent('read', value);
    const read = await client.operate({ action: 'read' }, first, mandateId);
    assert.equal(read.accepted, false);
    assert.notEqual(read.provenance, 'SERVER_AGENT');
    await assert.rejects(dispatchDailyBeta(dir, { client, prepare }), /PARTICIPANT_SCOPE/);
    assert.equal(preparations, 0);
    assert.deepEqual((await stats()).counts.contribute, {});
  }
  const intent = { source: first, mandateId, agent: 'declarado',
    issuer: 'digitap-activity-participant-v1', subject: participantId,
    activity: activityId, project: projectId, group: groupId,
    expiresAt: Date.now() + 60000, key: 'synthetic-operation' };
  const port = dailyCooperationPort({ operate: (...args) => client.operate(...args), prepare });
  for (const value of cases) {
    await setAgent('recover', value);
    const recovered = await client.operate({ action: 'recover' }, first, mandateId);
    assert.equal(recovered.accepted, false);
    assert.equal(recovered.status, 'PROVENANCE_DENIED');
    await assert.rejects(port.lookup(intent, 'a'.repeat(64)), /PARTICIPANT_SCOPE/);
    assert.equal((await stats()).counts.confirm, 0);
  }
  assert.equal(preparations, 0);
  assert.deepEqual((await stats()).counts.contribute, {});
});
