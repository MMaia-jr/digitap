import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { dispatchBeta } from '../../operations/private-community/coop46-dispatch-beta.mjs';
import { advanceNativeCooperation } from '../../operations/connect-01/ale-001/cooperation-native.mjs';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';

const origin = 'https://beta-homolog.digitap.com.br';
const ids = Array.from({ length: 5 }, (_, i) => `11111111-1111-4111-8111-11111111111${i}`);
const [requestId, activityId, projectId, groupId, mandateId] = ids;
const entryId = '22222222-2222-4222-8222-222222222222';
const dirs = [];
afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });

function setup() {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-dispatch-beta-'));
  dirs.push(dir);
  const config = {
    scope: 'private-connect-beta', endpoint: origin + '/api/beta/codex', approvedOrigin: origin,
    token: 'a'.repeat(64), commit: 'b'.repeat(40), requestId, activityId, projectId, groupId,
    mandateId, issuer: 'urn:digitap:owner-attested', subject: 'codex-client',
    startsAt: new Date(Date.now() - 1000).toISOString(),
    expiresAt: new Date(Date.now() + 30000).toISOString(),
    externalInferenceAuthorized: true,
  };
  writeFileSync(join(dir, 'connect.json'), JSON.stringify(config), { mode: 0o600 });
  return dir;
}

function rpc(id, result) {
  return Response.json({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(result) }] } });
}

function task(activity = activityId) {
  return { agent: 'Codex', mandateId, projectId, groupId, activityId: activity,
    request: { id: requestId, version: 1, activityId: activity,
      text: 'Avalie a próxima melhoria concreta da atividade.' } };
}

test('ALE detects the exact native task, dispatches once and journals the receipt', async () => {
  const dir = setup(), oldFetch = globalThis.fetch;
  let nativeReads = 0, runnerReads = 0, deliveries = 0, inferences = 0;
  try {
    globalThis.fetch = async (_url, options) => {
      const payload = JSON.parse(options.body);
      if (payload.params.name === 'read_team_task') { runnerReads++; return rpc(payload.id, task()); }
      deliveries++;
      assert.equal(payload.params.name, 'contribute_to_team_task');
      assert.equal(payload.params.arguments.request.id, requestId);
      return rpc(payload.id, { entryId, repeated: false });
    };
    const transport = async input => {
      nativeReads++;
      assert.equal(input.headers.get('x-digitap-coop-agent'), 'Codex');
      assert.equal(input.headers.get('x-digitap-coop-request'), requestId);
      return rpc(1, task());
    };
    const execute = async request => {
      inferences++;
      assert.equal(request.id, requestId);
      return 'Proposta: tornar a conversa da atividade visível no cartão de acompanhamento.';
    };
    assert.deepEqual(await dispatchBeta(dir, { transport, execute }),
      { status: 'RESULT_RECORDED', contribution: entryId });
    assert.deepEqual(await dispatchBeta(dir, { transport, execute }),
      { status: 'RESULT_RECORDED', contribution: entryId });
    assert.equal(nativeReads, 1);
    assert.equal(runnerReads, 1);
    assert.equal(deliveries, 1);
    assert.equal(inferences, 1);
    assert.equal(JSON.parse(readFileSync(join(dir, 'receipt.json'), 'utf8')).entryId, entryId);
    assert.equal(JSON.parse(readFileSync(join(dir, 'journal', '00000002.json'), 'utf8'))
      .state.nativeCooperation[requestId].claims.contributor.entryId, entryId);
    assert.equal(readFileSync(join(dir, 'journal', '00000002.json'), 'utf8').includes('a'.repeat(64)), false);
  } finally { globalThis.fetch = oldFetch; }
});

test('a task from another activity is rejected before client activation', async () => {
  const dir = setup();
  let inferences = 0;
  await assert.rejects(dispatchBeta(dir, {
    transport: async () => rpc(1, task('33333333-3333-4333-8333-333333333333')),
    execute: async () => { inferences++; return 'not allowed'; },
  }), /RECEIPT_SCOPE/);
  assert.equal(inferences, 0);
});

test('a task from another group is rejected before client activation', async () => {
  const dir = setup();
  let inferences = 0;
  await assert.rejects(dispatchBeta(dir, {
    transport: async () => rpc(1, { ...task(), groupId: '33333333-3333-4333-8333-333333333333' }),
    execute: async () => { inferences++; return 'not allowed'; },
  }), /RECEIPT_SCOPE/);
  assert.equal(inferences, 0);
});

test('revoked authority is journaled as denied without inference', async () => {
  const dir = setup();
  let inferences = 0;
  const result = await dispatchBeta(dir, {
    transport: async () => new Response(null, { status: 401 }),
    execute: async () => { inferences++; return 'not allowed'; },
  });
  assert.equal(result.status, 'CONTRIBUTION_AUTHORITY_DENIED');
  assert.equal(inferences, 0);
});

test('an expired window cannot read or wake a client', async () => {
  const dir = setup();
  const configPath = join(dir, 'connect.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  writeFileSync(configPath, JSON.stringify({ ...config,
    startsAt: new Date(Date.now() - 60_000).toISOString(),
    expiresAt: new Date(Date.now() - 30_000).toISOString() }), { mode: 0o600 });
  const result = await dispatchBeta(dir, {
    transport: async () => assert.fail('unexpected transport'),
    execute: async () => assert.fail('unexpected inference'),
  });
  assert.equal(result.status, 'WINDOW_CLOSED');
});

test('a receipt from another window cannot be rebound to a fresh journal', async () => {
  const dir = setup();
  writeFileSync(join(dir, 'receipt.json'), JSON.stringify({ entryId, source: 'stale' }), { mode: 0o600 });
  await assert.rejects(dispatchBeta(dir, {
    transport: async () => assert.fail('unexpected transport'),
    execute: async () => assert.fail('unexpected inference'),
  }), /STALE_RUNNER_SLOT/);
});

test('an interrupted model turn is not silently executed again', async () => {
  const dir = setup(), oldFetch = globalThis.fetch;
  let inferences = 0;
  const options = { transport: async () => rpc(1, task()), execute: async () => {
    inferences++;
    throw Error('MODEL_INTERRUPTED');
  } };
  try {
    globalThis.fetch = async (_url, request) => rpc(JSON.parse(request.body).id, task());
    assert.equal((await dispatchBeta(dir, options)).status, 'AWAITING_CONTRIBUTION_RECEIPT');
    assert.equal((await dispatchBeta(dir, options)).status, 'AWAITING_CONTRIBUTION_RECEIPT');
    assert.equal(inferences, 1);
  } finally { globalThis.fetch = oldFetch; }
});

test('a crash before the runner claim resumes safely from the Journal', async () => {
  const dir = setup(), oldFetch = globalThis.fetch;
  let runnerReads = 0, inferences = 0;
  try {
    globalThis.fetch = async (_url, options) => {
      const payload = JSON.parse(options.body);
      if (payload.params.name === 'read_team_task') {
        runnerReads++;
        if (runnerReads === 1) throw Error('TRANSIENT_BEFORE_CLAIM');
        return rpc(payload.id, task());
      }
      return rpc(payload.id, { entryId, repeated: false });
    };
    const options = { transport: async () => rpc(1, task()), execute: async () => {
      inferences++;
      return 'Próxima ação útil após retomada segura.';
    } };
    assert.equal((await dispatchBeta(dir, options)).status, 'AWAITING_CONTRIBUTION_RECEIPT');
    assert.deepEqual(await dispatchBeta(dir, options),
      { status: 'RESULT_RECORDED', contribution: entryId });
    assert.equal(runnerReads, 2);
    assert.equal(inferences, 1);
  } finally { globalThis.fetch = oldFetch; }
});

test('an uncertain delivery reuses the saved contribution without new inference', async () => {
  const dir = setup(), oldFetch = globalThis.fetch;
  let inferences = 0, deliveries = 0;
  try {
    globalThis.fetch = async (_url, options) => {
      const payload = JSON.parse(options.body);
      if (payload.params.name === 'read_team_task') return rpc(payload.id, task());
      deliveries++;
      if (deliveries === 1) throw Error('RESPONSE_LOST');
      return rpc(payload.id, { entryId, repeated: true });
    };
    const options = { transport: async () => rpc(1, task()), execute: async () => {
      inferences++;
      return 'Proposta útil preservada depois da resposta incerta.';
    } };
    assert.equal((await dispatchBeta(dir, options)).status, 'AWAITING_CONTRIBUTION_RECEIPT');
    assert.deepEqual(await dispatchBeta(dir, options),
      { status: 'RESULT_RECORDED', contribution: entryId });
    assert.equal(inferences, 1);
    assert.equal(deliveries, 2);
  } finally { globalThis.fetch = oldFetch; }
});

test('a revoked mandate after uncertain delivery is persisted and never queried again', async () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-native-revoked-'));
  dirs.push(dir);
  const store = new StateStore(dir);
  const scope = { request: requestId, activity: activityId, project: projectId, group: groupId,
    startsAt: 100, expiresAt: 1000,
    contributor: { agent: 'Codex', issuer: 'urn:test', subject: 'client-one', mandateId } };
  const counts = { read: 0, start: 0, writes: 0, lookup: 0 };
  const ports = { contributor: {
    async read() { counts.read++; return { mandateId, agent: 'Codex', projectId, groupId,
      activityId, request: { id: requestId, version: 1, activityId } }; },
    async prepare() { return 'a'.repeat(64); },
    async start() { counts.start++; counts.writes++; throw Error('RESPONSE_LOST_AFTER_WRITE'); },
    async lookup() { counts.lookup++; throw Error('MCP_AUTHORITY_DENIED'); },
  } };

  assert.equal((await advanceNativeCooperation(store, scope, ports, () => 200)).status,
    'AWAITING_CONTRIBUTION_RECEIPT');
  assert.equal((await advanceNativeCooperation(store, scope, ports, () => 300)).status,
    'CONTRIBUTION_AUTHORITY_DENIED');
  const saved = store.read().nativeCooperation[requestId].claims.contributor;
  assert.equal(saved.terminalStatus, 'AUTHORITY_DENIED');
  assert.equal(saved.writeUncertain, true);

  assert.equal((await advanceNativeCooperation(store, scope, ports, () => 400)).status,
    'CONTRIBUTION_AUTHORITY_DENIED');
  assert.deepEqual(counts, { read: 1, start: 1, writes: 1, lookup: 1 });
});

test('a proven divergent receipt is terminal while an absent receipt remains pending', async () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-native-divergent-'));
  dirs.push(dir);
  const store = new StateStore(dir);
  const scope = { request: requestId, activity: activityId, project: projectId, group: groupId,
    startsAt: 100, expiresAt: 1000,
    contributor: { agent: 'Codex', issuer: 'urn:test', subject: 'client-one', mandateId } };
  let lookups = 0;
  const ports = { contributor: {
    async read() { return { mandateId, agent: 'Codex', projectId, groupId, activityId,
      request: { id: requestId, version: 1, activityId } }; },
    async prepare() { return 'a'.repeat(64); },
    async start() { throw Error('RESPONSE_LOST'); },
    async lookup() { lookups++; return null; },
  } };
  assert.equal((await advanceNativeCooperation(store, scope, ports, () => 200)).status,
    'AWAITING_CONTRIBUTION_RECEIPT');
  assert.equal((await advanceNativeCooperation(store, scope, ports, () => 300)).status,
    'AWAITING_CONTRIBUTION_RECEIPT');
  ports.contributor.lookup = async () => { lookups++; return { status: 'RECEIPT_DIVERGENT' }; };
  assert.equal((await advanceNativeCooperation(store, scope, ports, () => 400)).status,
    'CONTRIBUTION_RECEIPT_DIVERGENT');
  assert.equal(store.read().nativeCooperation[requestId].claims.contributor.terminalStatus,
    'RECEIPT_DIVERGENT');
  assert.equal((await advanceNativeCooperation(store, scope, ports, () => 500)).status,
    'CONTRIBUTION_RECEIPT_DIVERGENT');
  assert.equal(lookups, 2);
});
