import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { afterEach, test } from 'node:test';
import { assertDailyTargetScope, dispatchBeta, dispatchDailyBeta } from '../../operations/private-community/coop46-dispatch-beta.mjs';
import { advanceNativeCooperation, dailyCooperationPort }
  from '../../operations/connect-01/ale-001/cooperation-native.mjs';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';
import { codexExitObservation, inferenceSandbox, localInferenceSandbox, prepareLocalCodexDaily } from '../../operations/private-community/run-local-codex.mjs';
import { confirmWakeSignal, reserveWakeSignal, supervise, supervisorDecision } from '../../operations/private-community/coop-dd01-supervisor.mjs';

const origin = 'https://beta-homolog.digitap.com.br';
const ids = Array.from({ length: 5 }, (_, i) => `11111111-1111-4111-8111-11111111111${i}`);
const [requestId, activityId, projectId, groupId, mandateId] = ids;
const entryId = '22222222-2222-4222-8222-222222222222';
const dirs = [];
afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });

test('historical demand outside the explicit anchor and consent time refuses before list or inference', async () => {
  const { dir, config } = dailySetup();
  config.expectedSourceId = requestId;
  config.sourceAuthorization = { sourceId: requestId, anchorId: entryId,
    mandateId: config.mandateId, activityId: config.activityId,
    sourceCreatedAt: '2026-12-30T18:26:15Z', decidedAt: '2026-12-30T18:36:04Z' };
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
  const { client, calls } = dailyClient(config);
  let prepared = 0;
  await assert.rejects(dispatchDailyBeta(dir, { client, prepare: async () => {
    prepared++; return { text: 'never', commit: config.commit };
  } }), /DAILY_SOURCE_OUTSIDE_CONSENT/);
  assert.equal(calls.list, 0);
  assert.equal(prepared, 0);
});

test('new daily source pins consent time without inventing a historical anchor', () => {
  const { config } = dailySetup();
  config.expectedSourceId = requestId;
  config.sourceAuthorization = { sourceId: requestId, anchorId: null,
    mandateId: config.mandateId, activityId: config.activityId,
    sourceCreatedAt: '2026-12-30T21:10:17Z', decidedAt: '2026-12-30T21:05:19Z' };
  assert.doesNotThrow(() => assertDailyTargetScope(config));
  config.sourceAuthorization.sourceCreatedAt = '2026-12-30T21:00:00Z';
  assert.throws(() => assertDailyTargetScope(config), /DAILY_SOURCE_OUTSIDE_CONSENT/);
});

test('pinned demand without matching mandate evidence refuses before list', async () => {
  const { dir, config } = dailySetup();
  config.expectedSourceId = requestId;
  config.sourceAuthorization = { sourceId: requestId, anchorId: requestId,
    mandateId: entryId, activityId: config.activityId,
    sourceCreatedAt: '2026-12-30T18:40:00Z', decidedAt: '2026-12-30T18:36:04Z' };
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
  const { client, calls } = dailyClient(config);
  await assert.rejects(dispatchDailyBeta(dir, { client, prepare: async () => {
    assert.fail('preparation must not run');
  } }), /DAILY_SOURCE_EVIDENCE/);
  assert.equal(calls.list, 0);
});

test('explicitly anchored historical source stays eligible only when the server lists it', async () => {
  const { dir, config } = dailySetup();
  config.expectedSourceId = requestId;
  config.sourceAuthorization = { sourceId: requestId, anchorId: requestId,
    mandateId: config.mandateId, activityId: config.activityId,
    sourceCreatedAt: '2026-12-30T18:26:15Z', decidedAt: '2026-12-30T18:36:04Z' };
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
  const { client, calls } = dailyClient(config, []);
  let prepared = 0;
  assert.equal((await dispatchDailyBeta(dir, { client, prepare: async () => {
    prepared++; return { text: 'never', commit: config.commit };
  } })).status, 'TARGET_NOT_ELIGIBLE');
  assert.equal(prepared, 0);
  assert.equal(calls.read, 0);
});

test('pinned authorized source does not substitute another eligible task', async () => {
  const { dir, config } = dailySetup();
  config.expectedSourceId = requestId;
  config.sourceAuthorization = { sourceId: requestId, anchorId: entryId,
    mandateId: config.mandateId, activityId: config.activityId,
    sourceCreatedAt: '2026-12-30T18:40:00Z', decidedAt: '2026-12-30T18:36:04Z' };
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
  const other = '55555555-5555-4555-8555-555555555555';
  const { client, calls } = dailyClient(config, [other]);
  let prepared = 0;
  assert.equal((await dispatchDailyBeta(dir, { client, prepare: async () => {
    prepared++; return { text: 'never', commit: config.commit };
  } })).status, 'TARGET_NOT_ELIGIBLE');
  assert.equal(prepared, 0);
  assert.equal(calls.read, 0);
  assert.equal(calls.contribute, 0);
  assert.equal(new StateStore(join(dir, 'journal')).read().dailyDispatch, undefined);
});

test('pinned source is selected once and cannot be repinned after a recorded result', async () => {
  const { dir, config } = dailySetup();
  const other = '55555555-5555-4555-8555-555555555555';
  config.expectedSourceId = requestId;
  config.sourceAuthorization = { sourceId: requestId, anchorId: entryId,
    mandateId: config.mandateId, activityId: config.activityId,
    sourceCreatedAt: '2026-12-30T18:40:00Z', decidedAt: '2026-12-30T18:36:04Z' };
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
  const { client, calls } = dailyClient(config, [other, requestId]);
  let prepared = 0;
  const prepare = async () => { prepared++; return { text: 'Resposta autorizada.', commit: config.commit }; };
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'RESULT_RECORDED');
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'NO_ELIGIBLE_TASK');
  assert.equal(prepared, 1);
  assert.equal(calls.contribute, 1);
  assert.equal(new StateStore(join(dir, 'journal')).read().dailyDispatch.completed[requestId], entryId);
  config.expectedSourceId = other;
  config.sourceAuthorization.sourceId = other;
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
  await assert.rejects(dispatchDailyBeta(dir, { client, prepare }), /DAILY_BINDING_CHANGED/);
  assert.equal(prepared, 1);
});

function dailySetup(purpose = 'responder') {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-dispatch-'));
  dirs.push(dir);
  const expiresAt = new Date(Date.now() + 86_000_000).toISOString();
  const config = { version: 1, origin, activityId, projectId, groupId, mandateId,
    participantId: '33333333-3333-4333-8333-333333333333', agent: 'Codex',
    purpose, commit: 'b'.repeat(40), externalInferenceAuthorized: true,
    startsAt: new Date(Date.now() - 1000).toISOString(), expiresAt };
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
  return { dir, config };
}

function dailyClient(config, sources = [requestId]) {
  const entries = new Map(), calls = { list: 0, read: 0, contribute: 0, confirm: 0, recover: 0 };
  const participant = { id: config.participantId, client: config.agent };
  const client = {
    async list() {
      calls.list++;
      return { agent: config.agent, participant, mandateId: config.mandateId,
        projectId, groupId, activityId, purpose: config.purpose, expiresAt: config.expiresAt,
        tasks: sources.map((id, index) => ({ id, createdAt: new Date(index * 1000).toISOString() })) };
    },
    async operate(action, source, mandate) {
      assert.equal(mandate, config.mandateId);
      assert.ok(sources.includes(source));
      calls[action.action]++;
      if (action.action === 'read') return { agent: config.agent, participant, mandateId,
        projectId, groupId, activityId,
        request: { id: source, version: 1, activityId, text: 'Trabalho útil autorizado.' } };
      if (action.action === 'contribute') {
        assert.equal(action.request.id, source);
        const id = source === requestId ? entryId : '44444444-4444-4444-8444-444444444444';
        entries.set(source, { id, source, activityId, mandateId, author: config.agent,
          participant, text: action.text, commit: action.commit });
        return { entryId: id, repeated: false };
      }
      if (action.action === 'recover') return { agent: config.agent, mandateId, entries:
        entries.has(source) ? [entries.get(source)] : [] };
      if (action.action === 'confirm') return { status: entries.has(source) ? 'CONFIRMADA' : 'AUSENTE',
        entryId: entries.get(source)?.id };
      assert.fail('unexpected action');
    },
  };
  return { client, calls, entries };
}

test('combined activity mandate dispatches one peer task without changing its authority', async () => {
  const { dir, config } = dailySetup('cooperar');
  const { client, calls } = dailyClient(config);
  let prepared = 0;
  const prepare = async () => { prepared++; return { text: 'Resposta sob finalidade cooperar.', commit: config.commit }; };
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'RESULT_RECORDED');
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'NO_ELIGIBLE_TASK');
  assert.equal(prepared, 1);
  assert.equal(calls.contribute, 1);
  assert.equal(new StateStore(join(dir, 'journal')).read().dailyDispatch.completed[requestId], entryId);
});

test('daily dispatcher selects two authorized tasks once and journals each server receipt', async () => {
  const { dir, config } = dailySetup();
  const second = '55555555-5555-4555-8555-555555555555';
  const { client, calls } = dailyClient(config, [requestId, second]);
  let preparations = 0;
  const prepare = async (_receipt, intent) => {
    preparations++;
    assert.equal(intent.mandateId, mandateId);
    return { text: 'Resposta verificada à solicitação autorizada.', commit: config.commit };
  };
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'RESULT_RECORDED');
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'RESULT_RECORDED');
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'NO_ELIGIBLE_TASK');
  assert.equal(preparations, 2);
  assert.equal(calls.contribute, 2);
  assert.equal(calls.confirm, 2);
  const state = new StateStore(join(dir, 'journal')).read();
  assert.equal(state.dailyDispatch.completed[requestId], entryId);
  assert.equal(state.dailyDispatch.completed[second], '44444444-4444-4444-8444-444444444444');
  assert.equal(JSON.stringify(state).includes('Resposta verificada'), false);
});

test('daily dispatcher resumes uncertain delivery without another preparation or write', async () => {
  const { dir, config } = dailySetup();
  const { client, calls } = dailyClient(config);
  let preparations = 0;
  const prepare = async () => { preparations++; return { text: 'Resultado útil.', commit: config.commit }; };
  const original = client.operate;
  let uncertain = true;
  client.operate = async (action, source, mandate) => {
    if (action.action === 'confirm' && uncertain) { uncertain = false; throw Error('TRANSIENT'); }
    return original(action, source, mandate);
  };
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status,
    'AWAITING_CONTRIBUTION_RECEIPT');
  const uncertainState = new StateStore(join(dir, 'journal')).read();
  assert.equal(uncertainState.nativeCooperation[requestId].claims.contributor.observedEntryId, entryId);
  assert.equal(uncertainState.nativeCooperation[requestId].claims.contributor.writeUncertain, true);
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'RESULT_RECORDED');
  assert.equal(preparations, 1);
  assert.equal(calls.contribute, 1);
  assert.equal(new StateStore(join(dir, 'journal')).read().dailyDispatch.completed[requestId], entryId);
});

test('daily dispatcher refuses revoked authority, changed mandate and duplicate list sources', async () => {
  const { dir, config } = dailySetup();
  const { client, calls } = dailyClient(config);
  let preparations = 0;
  const prepare = async () => { preparations++; return { text: 'Resultado.', commit: config.commit }; };
  client.list = async () => ({ status: 'AUTHORITY_DENIED' });
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'AUTHORITY_DENIED');
  client.list = async () => assert.fail('terminal denial must not call transport');
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'AUTHORITY_DENIED');
  assert.equal(new StateStore(join(dir, 'journal')).read().dailyDispatch.authorityDenied, true);
  const other = dailySetup();
  const checked = dailyClient(other.config);
  const otherListing = checked.client.list;
  checked.client.list = async () => ({ ...(await otherListing()),
    groupId: '77777777-7777-4777-8777-777777777777' });
  await assert.rejects(dispatchDailyBeta(other.dir, { client: checked.client, prepare }),
    /DAILY_AUTHORITY_SCOPE/);
  checked.client.list = async () => ({ ...(await otherListing()),
    mandateId: '66666666-6666-4666-8666-666666666666' });
  await assert.rejects(dispatchDailyBeta(other.dir, { client: checked.client, prepare }),
    /DAILY_AUTHORITY_SCOPE/);
  checked.client.list = async () => ({ ...(await otherListing()), tasks: [
    { id: requestId, createdAt: new Date(0).toISOString() },
    { id: requestId, createdAt: new Date(0).toISOString() }] });
  await assert.rejects(dispatchDailyBeta(other.dir, { client: checked.client, prepare }),
    /DAILY_TASK_AMBIGUOUS/);
  assert.equal(preparations, 0);
  assert.equal(calls.contribute, 0);
});

test('daily runner prepares once and refuses reinference after an interrupted preparation', async () => {
  const { dir, config } = dailySetup();
  const receipt = { agent: 'Codex', mandateId, participant: { id: config.participantId },
    projectId, groupId, activityId,
    request: { id: requestId, activityId, version: 1, text: 'Analise o próximo trabalho útil.' } };
  const intent = { source: requestId, mandateId, commit: config.commit,
    expiresAt: Date.now() + 60000 };
  let inferences = 0;
  const execute = async () => { inferences++; return 'Resultado determinado pelo executor.'; };
  assert.equal((await prepareLocalCodexDaily(dir, receipt, intent, execute)).text,
    'Resultado determinado pelo executor.');
  assert.equal((await prepareLocalCodexDaily(dir, receipt, intent, execute)).text,
    'Resultado determinado pelo executor.');
  assert.equal(inferences, 1);
  const slot = join(dir, 'slots', requestId);
  rmSync(join(slot, 'prepared.json'));
  await assert.rejects(prepareLocalCodexDaily(dir, receipt, intent, execute), /EXECUTION_UNCERTAIN/);
  assert.equal(inferences, 1);
  await assert.rejects(prepareLocalCodexDaily(dir,
    { ...receipt, request: { ...receipt.request, text: 'Outra tarefa.' } }, intent, execute),
  /EXECUTION_BINDING_CHANGED/);
});

test('daily coordinator accepts one 24h mandate while legacy windows remain one hour', async () => {
  const { dir, config } = dailySetup();
  const role = { agent: 'Codex', issuer: 'digitap-activity-participant-v1',
    subject: config.participantId, mandateId };
  const start = Date.now() - 1000;
  const scope = { contract: 'daily-activity-v1', request: requestId, activity: activityId,
    project: projectId, group: groupId, startsAt: start, expiresAt: start + 86400000,
    contributor: role };
  const store = new StateStore(join(dir, 'duration-journal'));
  assert.equal((await advanceNativeCooperation(store, scope,
    { contributor: { read: async () => null } })).status, 'CONTRIBUTOR_UNAVAILABLE');
  await assert.rejects(advanceNativeCooperation(store, { ...scope, contract: undefined },
    { contributor: { read: async () => null } }), /WINDOW_SCOPE/);
});

test('daily dispatcher treats one receipt reused for distinct sources as terminal conflict', async () => {
  const { dir, config } = dailySetup();
  const second = '55555555-5555-4555-8555-555555555555';
  const { client, entries, calls } = dailyClient(config, [requestId, second]);
  const original = client.operate;
  client.operate = async (action, source, mandate) => {
    const result = await original(action, source, mandate);
    if (source === second && action.action === 'contribute') {
      entries.get(second).id = entryId;
      return { ...result, entryId };
    }
    return result;
  };
  const prepare = async () => ({ text: 'Contribuição individual.', commit: config.commit });
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'RESULT_RECORDED');
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'RECEIPT_COLLISION');
  assert.equal(new StateStore(join(dir, 'journal')).read().dailyDispatch.terminalStatus,
    'RECEIPT_COLLISION');
  const writes = calls.contribute;
  client.list = async () => assert.fail('terminal state must not call the client');
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status, 'RECEIPT_COLLISION');
  assert.equal(calls.contribute, writes);
});

test('daily terminal divergence survives restart without another HTTP operation', async () => {
  const { dir, config } = dailySetup();
  const { client, calls } = dailyClient(config);
  const original = client.operate;
  client.operate = async (action, source, mandate) => action.action === 'confirm'
    ? { status: 'DIVERGENTE' } : original(action, source, mandate);
  const prepare = async () => ({ text: 'Resultado com recibo contestado.', commit: config.commit });
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status,
    'CONTRIBUTION_RECEIPT_DIVERGENT');
  assert.equal(new StateStore(join(dir, 'journal')).read()
    .nativeCooperation[requestId].claims.contributor.writeUncertain, true);
  const snapshot = { ...calls };
  client.list = async () => assert.fail('terminal state must not call list');
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status,
    'CONTRIBUTION_RECEIPT_DIVERGENT');
  assert.deepEqual(calls, snapshot);
});

test('daily transport definitive authority denial reaches ALE and stops the next tick', async () => {
  const { dir, config } = dailySetup();
  const { client, calls } = dailyClient(config);
  client.operate = async () => { throw Error('AUTHORITY_DENIED'); };
  let preparations = 0;
  const prepare = async () => { preparations++; return { text: 'Proibido.', commit: config.commit }; };
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status,
    'CONTRIBUTION_AUTHORITY_DENIED');
  client.list = async () => assert.fail('no transport after terminal denial');
  assert.equal((await dispatchDailyBeta(dir, { client, prepare })).status,
    'CONTRIBUTION_AUTHORITY_DENIED');
  assert.equal(preparations, 0);
  assert.equal(calls.contribute, 0);
});

test('daily inference sandbox cannot read the dispatch configuration',
  { skip: process.platform !== 'darwin' }, () => {
    const { dir } = dailySetup();
    const safe = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-safe-'));
    dirs.push(safe);
    const profile = inferenceSandbox(dir, safe);
    assert.match(profile, /deny file-read/);
  });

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

test('daily local Codex mode pins the installed Ollama model before claiming inference',
  { skip: process.platform !== 'darwin' }, async () => {
    const { dir, config } = dailySetup();
    config.inferenceMode = 'ollama-local';
    config.model = 'qwen2.5-coder:3b';
    writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
    const receipt = { agent: 'Codex', mandateId, participant: { id: config.participantId },
      projectId, groupId, activityId,
      request: { id: requestId, activityId, version: 1, text: 'Uma tarefa de qualificação local.' } };
    const intent = { source: requestId, mandateId, commit: config.commit,
      expiresAt: Date.now() + 60000 };
    const tags = spawnSync('/usr/bin/curl', ['-fsS', '--max-time', '2',
      'http://127.0.0.1:11434/api/tags'], { encoding: 'utf8', timeout: 3000 });
    if (tags.status !== 0 || !JSON.parse(tags.stdout).models?.some(x => x.name === config.model)) {
      await assert.rejects(prepareLocalCodexDaily(dir, receipt, intent, async () => 'unused'),
        /LOCAL_MODEL_UNAVAILABLE/);
      return;
    }
    let activations = 0;
    const execute = async () => { activations++; return 'Resultado local.'; };
    assert.equal((await prepareLocalCodexDaily(dir, receipt, intent, execute)).text,
      'Tecnologia declarada: Codex CLI com Ollama/qwen2.5-coder:3b local. Resultado local.');
    assert.equal((await prepareLocalCodexDaily(dir, receipt, intent, execute)).text,
      'Tecnologia declarada: Codex CLI com Ollama/qwen2.5-coder:3b local. Resultado local.');
    assert.equal(activations, 1);
  });

test('daily local Codex sandbox reads only the loopback model endpoint',
  { skip: process.platform !== 'darwin' }, async () => {
    const { dir } = dailySetup();
    const safe = mkdtempSync(join(realpathSync(tmpdir()), 'astra-local-model-safe-'));
    dirs.push(safe);
    const profile = localInferenceSandbox(dir, safe);
    assert.match(profile, /deny network-outbound/);
    const model = spawnSync('/usr/bin/sandbox-exec', ['-p', profile, '/usr/bin/curl',
      '-fsS', '--max-time', '2', 'http://127.0.0.1:11434/api/tags'],
    { cwd: safe, encoding: 'utf8', timeout: 3000 });
    assert.equal(model.status, 0);
    const other = createServer();
    await new Promise(resolve => other.listen(0, '127.0.0.1', resolve));
    try {
      const probe = spawnSync('/usr/bin/sandbox-exec', ['-p', profile, '/usr/bin/nc',
        '-G', '1', '-vz', '127.0.0.1', String(other.address().port)],
      { cwd: safe, encoding: 'utf8', timeout: 3000 });
      assert.notEqual(probe.status, 0);
      assert.match(probe.stderr, /Operation not permitted/);
    } finally { other.close(); }
    const secret = spawnSync('/usr/bin/sandbox-exec', ['-p', profile, '/bin/cat',
      join(dir, 'daily-dispatch.json')], { cwd: safe, encoding: 'utf8', timeout: 3000 });
    assert.notEqual(secret.status, 0);
    assert.equal(secret.stdout, '');
    const sibling = mkdtempSync(join(realpathSync(tmpdir()), 'astra-local-model-other-'));
    const privateTmp = mkdtempSync(join('/private/tmp', 'astra-local-model-other-'));
    dirs.push(sibling, privateTmp);
    writeFileSync(join(safe, 'allowed'), 'SYNTHETIC_ALLOWED', { mode: 0o600 });
    writeFileSync(join(sibling, 'blocked'), 'SYNTHETIC_BLOCKED', { mode: 0o600 });
    writeFileSync(join(privateTmp, 'blocked'), 'SYNTHETIC_BLOCKED', { mode: 0o600 });
    const read = path => spawnSync('/usr/bin/sandbox-exec', ['-p', profile, '/bin/cat', path],
      { cwd: safe, encoding: 'utf8', timeout: 3000 });
    assert.equal(read(join(safe, 'allowed')).stdout, 'SYNTHETIC_ALLOWED');
    for (const path of [join(sibling, 'blocked'), join(privateTmp, 'blocked')]) {
      const blocked = read(path);
      assert.notEqual(blocked.status, 0);
      assert.equal(blocked.stdout, '');
    }
    const write = path => spawnSync('/usr/bin/sandbox-exec', ['-p', profile, '/bin/sh',
      '-c', 'echo SYNTHETIC_WRITE > "$1"', 'sh', path],
    { cwd: safe, encoding: 'utf8', timeout: 3000 });
    assert.equal(write(join(safe, 'writable')).status, 0);
    assert.notEqual(write(join(sibling, 'not-writable')).status, 0);
    const cli = spawnSync('/usr/bin/sandbox-exec', ['-p', profile,
      '/usr/local/bin/codex', '--version'], { cwd: safe,
      env: { HOME: process.env.HOME, CODEX_HOME: safe,
        PATH: '/usr/local/bin:/usr/bin:/bin', OLLAMA_HOST: 'http://127.0.0.1:11434' },
      encoding: 'utf8', timeout: 5000 });
    assert.equal(cli.status, 0);
    assert.match(cli.stdout, /^codex-cli /);
    assert.equal(cli.stderr, '');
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

test('failed local Codex exit preserves bounded diagnostics without private output', () => {
  const observation = codexExitObservation({ status: null, signal: 'SIGTERM',
    error: { code: 'ETIMEDOUT' }, stderr: 'private request',
    stdout: '{"type":"thread.started","thread_id":"thread-1"}\n' +
      '{"type":"turn.started"}\n' +
      '{"type":"item.completed","item":{"type":"agent_message","text":"private answer"}}\n',
  }, 'qwen2.5-coder:3b', 90001);
  assert.equal(observation.errorCode, 'ETIMEDOUT');
  assert.equal(observation.threadId, 'thread-1');
  assert.equal(observation.turnStarted, true);
  assert.equal(observation.completed, false);
  assert.equal(observation.commandExecuted, false);
  assert.equal(JSON.stringify(observation).includes('private'), false);
});

test('launchd supervisor stays dormant without budget and preserves reserved work', () => {
  const { dir, config } = dailySetup();
  config.expectedSourceId = requestId;
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
  const budgetFile = join(dir, 'supervisor-budget.json');
  const tickConfigPath = join(dir, 'supervisor-tick.json');
  const statusFile = join(dir, 'supervisor-status.json');
  const configPath = join(dir, 'supervisor.json');
  writeFileSync(budgetFile, JSON.stringify({ remaining: 0, exhausted: true }), { mode: 0o600 });
  writeFileSync(tickConfigPath, '{}', { mode: 0o600 });
  writeFileSync(configPath, JSON.stringify({ version: 1,
    label: 'br.digitap.astra-dd01-test', dailyDispatchPath: join(dir, 'daily-dispatch.json'),
    tickConfigPath, budgetFile, statusFile }), { mode: 0o600 });
  assert.equal(supervise(configPath), 'DORMANT_NO_BUDGET');
  const first = readFileSync(statusFile, 'utf8');
  assert.equal(supervise(configPath), 'DORMANT_NO_BUDGET');
  assert.equal(readFileSync(statusFile, 'utf8'), first);
  const state = new StateStore(join(dir, 'journal')).read();
  assert.equal(supervisorDecision({ now: Date.now(), daily: config,
    budget: { remaining: 1, exhausted: false }, state, claimed: true }), 'DORMANT_RESERVED');
  assert.equal(supervisorDecision({ now: Date.now(), daily: config,
    budget: { remaining: 1, exhausted: false }, state: { ...state,
      dailyDispatch: { completed: { [requestId]: entryId } } }, claimed: false }),
  'DORMANT_COMPLETED');
  assert.equal(supervisorDecision({ now: Date.now(), daily: config,
    budget: { remaining: 1, exhausted: false }, state, claimed: false }),
  'DORMANT_EXECUTOR_UNQUALIFIED');
  assert.equal(supervisorDecision({ now: Date.now(), daily: config,
    budget: { remaining: 1, exhausted: false },
    state: { ...state, cognitiveActivations: { [requestId]: { status: 'claimed' } } },
    claimed: false, executorQualified: true }), 'DORMANT_NO_BUDGET');
});

test('daily discovery skips journaled work and pre-consent sources', async () => {
  const { dir, config } = dailySetup();
  const earlier = '55555555-5555-4555-8555-555555555555';
  const fresh = '66666666-6666-4666-8666-666666666666';
  config.consentDecidedAt = new Date(1500).toISOString();
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
  const store = new StateStore(join(dir, 'journal'));
  const state = store.read();
  const binding = [config.projectId, config.groupId, config.activityId, config.mandateId,
    config.participantId, config.agent, config.purpose,
    Date.parse(config.startsAt), Date.parse(config.expiresAt), config.consentDecidedAt];
  store.commit({ ...state, dailyDispatch: { binding, completed: {},
    excluded: { [requestId]: 'PRIOR_WORK' }, active: null } }, 'DAILY_BASELINE_SEEDED');
  const supervisorPath = join(dir, 'dynamic-supervisor.json');
  writeFileSync(join(dir, 'dynamic-tick.json'), '{}', { mode: 0o600 });
  writeFileSync(supervisorPath, JSON.stringify({ version: 1,
    label: 'br.digitap.astra-dd01-test', dailyDispatchPath: join(dir, 'daily-dispatch.json'),
    tickConfigPath: join(dir, 'dynamic-tick.json'),
    budgetFile: join(dir, 'absent-budget.json'),
    statusFile: join(dir, 'dynamic-supervisor-status.json') }), { mode: 0o600 });
  assert.equal(supervise(supervisorPath), 'DORMANT_NO_BUDGET');
  const { client, calls } = dailyClient(config, [requestId, earlier, fresh]);
  const result = await dispatchDailyBeta(dir, { client,
    prepare: async () => ({ text: 'Nova contribuição verificada.', commit: config.commit }) });
  assert.equal(result.status, 'RESULT_RECORDED');
  assert.equal(calls.read, 1);
  assert.equal(calls.contribute, 1);
  assert.equal(store.read().dailyDispatch.completed[fresh], result.contribution);
  assert.equal(store.read().dailyDispatch.excluded[requestId], 'PRIOR_WORK');
  assert.equal(store.read().dailyDispatch.completed[requestId], undefined);
  assert.equal(store.read().dailyDispatch.completed[earlier], undefined);
  config.consentDecidedAt = new Date(0).toISOString();
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
  await assert.rejects(dispatchDailyBeta(dir, { client,
    prepare: async () => assert.fail('changed consent must not prepare') }),
  /DAILY_BINDING_CHANGED/);
});

test('wake signal reserves one recipient and source before external delivery', () => {
  const { dir } = dailySetup();
  const store = new StateStore(join(dir, 'journal'));
  const scope = { activityId, sourceId: requestId, recipientId: entryId,
    receiptId: '77777777-7777-4777-8777-777777777777',
    intent: 'review-native-contribution', generation: 1 };
  const first = reserveWakeSignal(store, scope);
  assert.equal(first.status, 'RESERVED');
  assert.deepEqual(reserveWakeSignal(store, scope), first);
  assert.equal(store.read().seq, 1);
  assert.equal(confirmWakeSignal(store, first.key, 12345), 'DELIVERED');
  assert.equal(confirmWakeSignal(store, first.key, 12345), 'DELIVERED');
  assert.equal(store.read().seq, 2);
  assert.equal(reserveWakeSignal(store, scope).status, 'DELIVERED');
  assert.throws(() => confirmWakeSignal(store, first.key, 12346), /WAKE_SIGNAL_CONFLICT/);
  assert.throws(() => reserveWakeSignal(store, { ...scope,
    receiptId: '88888888-8888-4888-8888-888888888888' }), /WAKE_SIGNAL_CONFLICT/);
});

test('nested daily executor cannot read its parent custody',
  { skip: process.platform !== 'darwin' }, () => {
    const { dir } = dailySetup();
    const nested = mkdtempSync(join(dir, 'operation-'));
    const safe = mkdtempSync(join(realpathSync(tmpdir()), 'astra-nested-safe-'));
    dirs.push(safe);
    const profile = localInferenceSandbox(nested, safe, dir);
    const probe = spawnSync('/usr/bin/sandbox-exec', ['-p', profile, '/bin/cat',
      join(dir, 'daily-dispatch.json')], { cwd: safe, encoding: 'utf8', timeout: 3000 });
    assert.notEqual(probe.status, 0);
    assert.equal(probe.stdout, '');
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

const dailyIds = ['33333333-3333-4333-8333-333333333333',
  '44444444-4444-4444-8444-444444444444', '55555555-5555-4555-8555-555555555555',
  '66666666-6666-4666-8666-666666666666', '77777777-7777-4777-8777-777777777777',
  '88888888-8888-4888-8888-888888888888'];
const [dailyRequest, dailyActivity, dailyProject, dailyGroup, dailyMandate, dailySubject] = dailyIds;
const dailyEntryId = '99999999-9999-4999-8999-999999999999';
const confirmedEntryId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const dailyText = 'Contribuição diária de teste útil.';
const dailyCommit = 'd'.repeat(40);

function dailyFixture(dir, { entries, confirm, recoverError, sentId = dailyEntryId } = {}) {
  const scope = { request: dailyRequest, activity: dailyActivity, project: dailyProject,
    group: dailyGroup, startsAt: 100, expiresAt: 1000,
    contributor: { agent: 'Codex', issuer: 'digitap-activity-participant-v1',
      subject: dailySubject, mandateId: dailyMandate } };
  const counts = { read: 0, contribute: 0, recover: 0, confirm: 0, prepare: 0 };
  const row = (id = dailyEntryId, text = dailyText, commit = dailyCommit) => ({ id,
    source: dailyRequest, activityId: dailyActivity, author: 'Codex', mandateId: dailyMandate,
    participant: { id: dailySubject, client: 'Codex' }, text, commit });
  const operate = async (payload, source, mandate) => {
    assert.equal(source, dailyRequest);
    assert.equal(mandate, dailyMandate);
    counts[payload.action]++;
    if (payload.action === 'read') return { request: { id: dailyRequest, version: 1,
      activityId: dailyActivity, text: 'Tarefa autorizada' }, participant: { id: dailySubject, client: 'Codex' },
      mandateId: dailyMandate, projectId: dailyProject, groupId: dailyGroup,
      activityId: dailyActivity, agent: 'Codex' };
    if (payload.action === 'contribute') return { entryId: sentId, repeated: false };
    if (payload.action === 'recover') {
      if (recoverError) throw Error(recoverError);
      const recovered = typeof entries === 'function' ? entries(counts.recover) : entries ?? [row()];
      return { agent: 'Codex', mandateId: dailyMandate, entries: recovered };
    }
    if (payload.action === 'confirm') return typeof confirm === 'function'
      ? confirm(counts.confirm) : confirm ?? { status: 'CONFIRMADA', entryId: dailyEntryId };
    assert.fail(`unexpected daily action ${payload.action}`);
  };
  const port = dailyCooperationPort({ operate, prepare: async () => {
    counts.prepare++;
    return { text: dailyText, commit: dailyCommit };
  }, clock: () => 200 });
  return { scope, counts, store: new StateStore(dir), port, row };
}

async function dailyTick(dir, config) {
  const fixture = dailyFixture(dir, config);
  const result = await advanceNativeCooperation(fixture.store, fixture.scope,
    { contributor: fixture.port }, () => 200);
  return { ...fixture, result };
}

test('dailyCooperationPort sends a matching-identity hash divergence to the terminal Journal state', async () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-hash-divergent-'));
  dirs.push(dir);
  const first = await dailyTick(dir, { entries: [dailyFixture(dir).row(dailyEntryId, 'Outra escrita')] });
  assert.equal(first.result.status, 'CONTRIBUTION_RECEIPT_DIVERGENT');
  assert.equal(first.counts.contribute, 1);
  assert.equal(first.counts.recover, 1);
  assert.equal(first.counts.confirm, 0);
  const saved = first.store.read().nativeCooperation[dailyRequest].claims.contributor;
  assert.equal(saved.terminalStatus, 'RECEIPT_DIVERGENT');
  assert.equal(saved.writeUncertain, true);
  assert.equal(saved.mandateId, dailyMandate);
  assert.equal(saved.participant, dailySubject);
  assert.equal(saved.source, dailyRequest);
  const reopened = await dailyTick(dir, {});
  assert.equal(reopened.result.status, 'CONTRIBUTION_RECEIPT_DIVERGENT');
  assert.deepEqual(reopened.counts, { read: 0, contribute: 0, recover: 0, confirm: 0, prepare: 0 });
});

test('dailyCooperationPort preserves explicit DIVERGENTE and terminally resumes without HTTP', async () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-confirm-divergent-'));
  dirs.push(dir);
  const first = await dailyTick(dir, { confirm: { status: 'DIVERGENTE' } });
  assert.equal(first.result.status, 'CONTRIBUTION_RECEIPT_DIVERGENT');
  assert.equal(first.counts.confirm, 1);
  const saved = first.store.read().nativeCooperation[dailyRequest].claims.contributor;
  assert.equal(saved.writeUncertain, true);
  assert.equal(saved.mandateId, dailyMandate);
  const reopened = await dailyTick(dir, {});
  assert.equal(reopened.result.status, first.result.status);
  assert.deepEqual(reopened.counts, { read: 0, contribute: 0, recover: 0, confirm: 0, prepare: 0 });
});

test('dailyCooperationPort preserves a confirmed ID conflict as terminal', async () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-id-conflict-'));
  dirs.push(dir);
  const first = await dailyTick(dir, { confirm: { status: 'CONFIRMADA', entryId: confirmedEntryId } });
  assert.equal(first.result.status, 'CONTRIBUTION_RECEIPT_DIVERGENT');
  const saved = first.store.read().nativeCooperation[dailyRequest].claims.contributor;
  assert.equal(saved.writeUncertain, true);
  assert.equal(saved.mandateId, dailyMandate);
  const reopened = await dailyTick(dir, {});
  assert.equal(reopened.result.status, first.result.status);
  assert.deepEqual(reopened.counts, { read: 0, contribute: 0, recover: 0, confirm: 0, prepare: 0 });
});

test('dailyCooperationPort refuses ambiguous matches and treats only typed denial as terminal', async () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-ambiguous-'));
  dirs.push(dir);
  const rows = [dailyFixture(dir).row(), dailyFixture(dir).row(confirmedEntryId)];
  const ambiguous = await dailyTick(dir, { entries: rows });
  assert.equal(ambiguous.result.status, 'AWAITING_CONTRIBUTION_RECEIPT');
  assert.equal(ambiguous.counts.confirm, 0);
  assert.equal(ambiguous.counts.contribute, 1);
  for (const recoverError of ['MCP_HTTP_404', 'MCP_UNAVAILABLE', 'MCP_RESPONSE_INVALID']) {
    const failedDir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-not-denied-'));
    dirs.push(failedDir);
    const failed = await dailyTick(failedDir, { recoverError });
    assert.equal(failed.result.status, 'AWAITING_CONTRIBUTION_RECEIPT');
    assert.equal(failed.store.read().nativeCooperation[dailyRequest].claims.contributor.terminalStatus, undefined);
  }
  const denied = await dailyTick(dir, { recoverError: 'MCP_AUTHORITY_DENIED' });
  assert.equal(denied.result.status, 'CONTRIBUTION_AUTHORITY_DENIED');
  assert.equal(denied.store.read().nativeCooperation[dailyRequest].claims.contributor.terminalStatus,
    'AUTHORITY_DENIED');
});

test('dailyCooperationPort keeps AUSENTE and INDETERMINADA uncertain without repeating contribution', async () => {
  const absentDir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-absent-'));
  dirs.push(absentDir);
  const absent = await dailyTick(absentDir, { entries: [] });
  assert.equal(absent.result.status, 'AWAITING_CONTRIBUTION_RECEIPT');
  assert.equal(absent.counts.confirm, 0);
  assert.equal(absent.store.read().nativeCooperation[dailyRequest].claims.contributor.terminalStatus, undefined);

  const uncertainDir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-indeterminate-'));
  dirs.push(uncertainDir);
  const first = await dailyTick(uncertainDir, { confirm: { status: 'INDETERMINADA' } });
  assert.equal(first.result.status, 'AWAITING_CONTRIBUTION_RECEIPT');
  const resumed = await dailyTick(uncertainDir, { confirm: { status: 'INDETERMINADA' } });
  assert.equal(resumed.result.status, 'AWAITING_CONTRIBUTION_RECEIPT');
  assert.equal(resumed.counts.contribute, 0);
  assert.equal(resumed.counts.prepare, 0);
  assert.equal(resumed.counts.read, 0);
  assert.equal(resumed.counts.recover, 1);
  assert.equal(resumed.counts.confirm, 1);
  assert.equal(resumed.store.read().nativeCooperation[dailyRequest].claims.contributor.terminalStatus, undefined);

  const malformedDir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-malformed-'));
  dirs.push(malformedDir);
  const malformed = await dailyTick(malformedDir, { confirm: { status: 'unknown' } });
  assert.equal(malformed.result.status, 'AWAITING_CONTRIBUTION_RECEIPT');
  assert.equal(malformed.store.read().nativeCooperation[dailyRequest].claims.contributor.terminalStatus, undefined);
});

test('dailyCooperationPort journals the sent ID and detects A versus B after process reconstruction', async () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-observed-id-'));
  dirs.push(dir);
  let confirms = 0;
  const config = {
    entries: () => [dailyFixture(dir).row(confirmedEntryId)],
    confirm: () => ++confirms === 1
      ? { status: 'INDETERMINADA' }
      : { status: 'CONFIRMADA', entryId: confirmedEntryId },
  };
  const first = await dailyTick(dir, config);
  assert.equal(first.result.status, 'AWAITING_CONTRIBUTION_RECEIPT');
  const savedAfterSend = first.store.read().nativeCooperation[dailyRequest].claims.contributor;
  assert.equal(savedAfterSend.observedEntryId, dailyEntryId);
  assert.equal(savedAfterSend.writeUncertain, true);
  assert.equal(savedAfterSend.observed.operationKey, savedAfterSend.key);
  assert.equal(savedAfterSend.observed.source, dailyRequest);
  assert.equal(savedAfterSend.observed.activityId, dailyActivity);
  assert.equal(savedAfterSend.observed.projectId, dailyProject);
  assert.equal(savedAfterSend.observed.groupId, dailyGroup);
  assert.equal(savedAfterSend.observed.agent, 'Codex');
  assert.equal(savedAfterSend.observed.issuer, 'digitap-activity-participant-v1');
  assert.equal(savedAfterSend.observed.subject, dailySubject);
  assert.equal(savedAfterSend.observed.mandateId, dailyMandate);
  assert.equal(JSON.stringify(savedAfterSend).includes(dailyText), false);

  const resumed = await dailyTick(dir, config);
  assert.equal(resumed.result.status, 'CONTRIBUTION_RECEIPT_DIVERGENT');
  const terminal = resumed.store.read().nativeCooperation[dailyRequest].claims.contributor;
  assert.equal(terminal.observedEntryId, dailyEntryId);
  assert.equal(terminal.terminalStatus, 'RECEIPT_DIVERGENT');
  assert.equal(terminal.writeUncertain, true);

  const callsBeforeFinalResume = confirms;
  const reopened = await dailyTick(dir, config);
  assert.equal(reopened.result.status, 'CONTRIBUTION_RECEIPT_DIVERGENT');
  assert.equal(reopened.counts.read, 0);
  assert.equal(reopened.counts.contribute, 0);
  assert.equal(reopened.counts.recover, 0);
  assert.equal(reopened.counts.confirm, 0);
  assert.equal(reopened.counts.prepare, 0);
  assert.equal(confirms, callsBeforeFinalResume);
});

test('dailyCooperationPort clears write uncertainty only after matching confirmation', async () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'astra-daily-confirmed-id-'));
  dirs.push(dir);
  const first = await dailyTick(dir, {});
  assert.equal(first.result.status, 'RESULT_RECORDED');
  const saved = first.store.read().nativeCooperation[dailyRequest].claims.contributor;
  assert.equal(saved.observedEntryId, dailyEntryId);
  assert.equal(saved.entryId, dailyEntryId);
  assert.equal(saved.writeUncertain, false);
  const reopened = await dailyTick(dir, {});
  assert.deepEqual(reopened.result, first.result);
  assert.deepEqual(reopened.counts, { read: 0, contribute: 0, recover: 0, confirm: 0, prepare: 0 });
});
