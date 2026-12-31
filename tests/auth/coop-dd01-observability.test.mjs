import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync, rmSync, existsSync, readFileSync } from 'node:fs';
const scratch = '/private/tmp';
import { join } from 'node:path';
import { dispatchDailyBeta } from '../../operations/private-community/coop46-dispatch-beta.mjs';
import { inertUncertain } from '../../operations/private-community/coop46-dispatch-beta.mjs';
import { countPreparationClaims, authorizationId, preflightClaimState } from '../../operations/private-community/coop-dd01-tick.mjs';
import { prepareLocalCodexDaily, preflightLocalCodexDaily, isolatedInference, ollamaDirectPayload, ollamaContextBudget } from '../../operations/private-community/run-local-codex.mjs';
import { supervise, supervisorDecision } from '../../operations/private-community/coop-dd01-supervisor.mjs';
import { StateStore, digest } from '../../operations/connect-01/ale-001/formation-state.mjs';

const source = '74cbca06-0449-4b28-83a4-af7c5fbac79a';
const other = '99999999-9999-4999-8999-999999999999';
const start = '2026-12-30T22:35:21.000Z';
const end = '2026-12-31T21:05:19.000Z';
const consent = '2026-12-30T21:05:19.000Z';
const base = {
  version: 1, origin: 'https://beta-homolog.digitap.com.br',
  activityId: 'ed8d9475-d908-439f-8c6f-e36050a6c2b5',
  projectId: 'ce757e3a-2237-4915-90ce-b852fc395160',
  groupId: 'da83eb2d-1a0c-4c8f-9a98-1d0f666dbabb',
  mandateId: 'e9eabc50-1092-47b9-ae6a-f78e716c6eb8',
  participantId: 'd4a21c1d-b8db-47cd-82c9-3eadffea756a',
  agent: 'Codex', purpose: 'responder', commit: 'a'.repeat(40),
  externalInferenceAuthorized: true, startsAt: start, expiresAt: end,
  consentDecidedAt: consent, expectedSourceId: source,
};

function setup(extra = {}, preparedAttemptId = null, activeAttemptId = null) {
  const dir = mkdtempSync(join(scratch, 'dd01-obs-'));
  chmodSync(dir, 0o700);
  const daily = { ...base, ...extra };
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(daily), { mode: 0o600 });
  const journal = join(dir, 'journal'); mkdirSync(journal, { mode: 0o700 }); chmodSync(journal, 0o700);
  const binding = [daily.projectId, daily.groupId, daily.activityId, daily.mandateId,
    daily.participantId, daily.agent, daily.purpose, Date.parse(daily.startsAt), Date.parse(daily.expiresAt), daily.consentDecidedAt];
  const store = new StateStore(journal);
  store.commit({ version: 1, seq: 0, nativeCooperation: {},
    dailyDispatch: { binding, completed: {}, active: { source, startsAt: Date.parse(start), expiresAt: Date.parse(end), attemptId: activeAttemptId } },
  }, 'INITIAL');
  const slots = join(dir, 'slots'); mkdirSync(slots, { mode: 0o700 }); chmodSync(slots, 0o700);
  const slot = join(slots, source); mkdirSync(slot, { mode: 0o700 }); chmodSync(slot, 0o700);
  for (const file of ['claimed.json', 'economic-claimed.json', 'execution-observation.json'])
    writeFileSync(join(slot, file), '{}', { mode: 0o600 });
  if (preparedAttemptId) writeFileSync(join(slot, 'prepared.json'),
    JSON.stringify({ attemptId: preparedAttemptId }), { mode: 0o600 });
  return { dir, daily };
}
const client = (grant) => ({
  async list() { return grant; },
  async operate() { throw Error('UNEXPECTED_OPERATE'); },
});
const grant = (tasks) => ({
  status: 'OK', projectId: base.projectId, groupId: base.groupId,
  activityId: base.activityId, mandateId: base.mandateId,
  participant: { id: base.participantId, client: 'Codex' }, agent: 'Codex', purpose: 'responder',
  expiresAt: end, tasks,
});

test('prior active with claim/observation and no prepared is uncertain, no spawn', async () => {
  const { dir, daily } = setup();
  let spawned = false;
  const result = await dispatchDailyBeta(dir, {
    client: client(grant([{ id: source, createdAt: '2026-12-30T22:00:00.000Z' }])),
    prepare: () => { spawned = true; throw Error('UNEXPECTED_PREPARE'); },
    now: () => Date.parse('2026-12-30T23:00:00.000Z'),
    allowedSourceId: source, attemptId: '11111111-1111-4111-8111-111111111111',
  });
  assert.equal(result.status, 'TICK_UNCERTAIN');
  assert.equal(spawned, false);
  rmSync(dir, { recursive: true, force: true });
});

test('resumed prior active preserves original attempt and records current orchestration in Journal', async () => {
  const { dir } = setup({}, '44444444-4444-4444-8444-444444444444', 'original-attempt-id');
  let spawned = false;
  const result = await dispatchDailyBeta(dir, {
    client: client(grant([{ id: source, createdAt: '2026-12-30T22:00:00.000Z' }])),
    prepare: () => { spawned = true; throw Error('UNEXPECTED_PREPARE'); },
    now: () => Date.parse('2026-12-30T23:00:00.000Z'),
    allowedSourceId: source, attemptId: '44444444-4444-4444-8444-444444444444',
    discoverOnly: true,
  });
  assert.equal(result.status, 'DISCOVERED');
  assert.equal(spawned, false);
  const store = new StateStore(join(dir, 'journal'));
  const active = store.read().dailyDispatch.active;
  assert.equal(active.attemptId, 'original-attempt-id');
  assert.equal(active.orchestrationAttemptId, '44444444-4444-4444-8444-444444444444');
  rmSync(dir, { recursive: true, force: true });
});

test('prepared receipt from another attempt is not associated to the new attempt', async () => {
  const { dir } = setup({}, 'old-attempt-id');
  let spawned = false;
  const result = await dispatchDailyBeta(dir, {
    client: client(grant([{ id: source, createdAt: '2026-12-30T22:00:00.000Z' }])),
    prepare: () => { spawned = true; throw Error('UNEXPECTED_PREPARE'); },
    now: () => Date.parse('2026-12-30T23:00:00.000Z'),
    allowedSourceId: source, attemptId: '22222222-2222-4222-8222-222222222222',
  });
  assert.equal(result.status, 'ATTEMPT_MISMATCH');
  assert.equal(spawned, false);
  rmSync(dir, { recursive: true, force: true });
});

test('execution-pre is written after profile/meta and before a stubbed executor', async () => {
  const dir = mkdtempSync(join('/private/tmp', 'dd01-pre-'));
  chmodSync(dir, 0o700);
  const daily = {
    version: 1, origin: 'https://beta-homolog.digitap.com.br',
    activityId: 'ed8d9475-d908-439f-8c6f-e36050a6c2b5',
    projectId: 'ce757e3a-2237-4915-90ce-b852fc395160',
    groupId: 'da83eb2d-1a0c-4c8f-9a98-1d0f666dbabb',
    mandateId: 'e9eabc50-1092-47b9-ae6a-f78e716c6eb8',
    participantId: 'd4a21c1d-b8db-47cd-82c9-3eadffea756a',
    agent: 'Codex', purpose: 'responder', commit: 'a'.repeat(40),
    externalInferenceAuthorized: true, inferenceMode: 'ollama-local',
    model: 'qwen2.5-coder:3b', startsAt: '2026-12-30T22:35:21.000Z',
    expiresAt: '2026-12-31T21:05:19.000Z', consentDecidedAt: '2026-12-30T21:05:19.000Z',
  };
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(daily), { mode: 0o600 });
  mkdirSync(join(dir, 'slots'), { mode: 0o700 });
  mkdirSync(join(dir, 'slots', '74cbca06-0449-4b28-83a4-af7c5fbac79a'), { mode: 0o700 });
  const order = [];
  const deadline = Date.now() + 3600000;
  const text = isolatedInference({ id: '74cbca06-0449-4b28-83a4-af7c5fbac79a', text: 'stub request' }, dir, false, deadline, {
    profile: '(version 1) (allow default)',
    modelReady: () => true,
    codexVersion: 'stub',
    executor: () => {
      order.push(['pre', existsSync(join(dir, 'slots', '74cbca06-0449-4b28-83a4-af7c5fbac79a', 'execution-pre.json'))]);
      return { status: 0, stdout: [
        { type: 'thread.started', thread_id: 'thread-stub' },
        { type: 'item.completed', item: { type: 'agent_message', text: 'stub answer' } },
        { type: 'turn.completed', usage: null },
      ].map(JSON.stringify).join('\n') + '\n', stderr: '' };
    },
  });
  order.push(['after', existsSync(join(dir, 'slots', '74cbca06-0449-4b28-83a4-af7c5fbac79a', 'execution-pre.json'))]);
  assert.deepEqual(order, [['pre', true], ['after', true]]);
  assert.match(text, /stub answer/);
  const pre = JSON.parse(readFileSync(join(dir, 'slots', '74cbca06-0449-4b28-83a4-af7c5fbac79a', 'execution-pre.json'), 'utf8'));
  assert.equal(pre.profileSha256.length, 64);
  assert.ok(pre.profile.includes('allow default'));
  rmSync(dir, { recursive: true, force: true });
});

test('short Ollama path preserves provenance without invoking a model in qualification', () => {
  const dir = mkdtempSync(join('/private/tmp', 'dd01-direct-'));
  chmodSync(dir, 0o700);
  const slot = join(dir, 'slots', source);
  mkdirSync(slot, { recursive: true, mode: 0o700 });
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify({
    inferenceMode: 'ollama-direct', model: 'qwen2.5-coder:3b',
  }), { mode: 0o600 });
  try {
    const request = { id: source, text: 'Revisar uma frase do Cartão Vivo.' };
    const modelInfo = { family: 'qwen2', contextLength: 32768, templateBytes: 1615,
      templateSha256: '1e65450c30670713aa47fe23e8b9662bdf4065e81cc8e3cbfaa98924fcc0d320' };
    const payload = JSON.parse(ollamaDirectPayload(request, 'qwen2.5-coder:3b', modelInfo));
    assert.equal(payload.prompt, request.text);
    assert.equal(payload.stream, false);
    assert.equal(payload.options.num_ctx, 4096);
    assert.ok(JSON.stringify(payload).length < 600);
    assert.ok(ollamaContextBudget(request, 'qwen2.5-coder:3b', modelInfo).inputTokenUpperBound < 4096 - 384);
    assert.throws(() => ollamaDirectPayload({ text: 'á'.repeat(1200) },
      'qwen2.5-coder:3b', modelInfo), /LOCAL_CONTEXT_BUDGET/);
    const answer = isolatedInference(request, dir, false, Date.now() + 90000, {
      profile: '(version 1) (allow default)', modelReady: () => true,
      modelInfo: () => modelInfo,
      executor: () => ({ status: 0, stdout: JSON.stringify({
        model: 'qwen2.5-coder:3b', done: true, done_reason: 'stop', response: 'Resultado sintético.',
        prompt_eval_count: 80, eval_count: 12,
      }), stderr: '' }),
    });
    assert.equal(answer, 'Resultado sintético.');
    const observed = JSON.parse(readFileSync(join(slot, 'execution-observation.json'), 'utf8'));
    assert.equal(observed.executor, 'Ollama HTTP direct');
    assert.equal(observed.configuredModel, 'qwen2.5-coder:3b');
    assert.equal(observed.observedModel, 'qwen2.5-coder:3b');
    assert.equal(observed.completed, true);
    assert.equal(observed.promptEvalCount, 80);
    assert.equal(observed.codexVersion, null);
    const cutSource = '99999999-9999-4999-8999-999999999999';
    mkdirSync(join(dir, 'slots', cutSource), { mode: 0o700 });
    assert.throws(() => isolatedInference({ id: cutSource, text: 'Outra frase.' },
      dir, false, Date.now() + 90000, { profile: '(version 1) (allow default)',
        modelReady: () => true, modelInfo: () => modelInfo,
        executor: () => ({ status: 0, stdout: JSON.stringify({ model: 'qwen2.5-coder:3b',
          done: true, done_reason: 'length', response: 'Trecho cortado',
          prompt_eval_count: 80, eval_count: 384 }), stderr: '' }),
      }), /OLLAMA_OUTPUT_INCOMPLETE/);
    assert.equal(existsSync(join(dir, 'slots', cutSource, 'prepared.json')), false);
    const incomplete = JSON.parse(readFileSync(join(dir, 'slots', cutSource,
      'execution-observation.json'), 'utf8'));
    assert.equal(incomplete.completed, false);
    assert.equal(incomplete.executor, 'Ollama HTTP direct');
    assert.equal(incomplete.observedModel, 'qwen2.5-coder:3b');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('uncertain claim is archived once and supervisor stays inert across restart', () => {
  const { dir } = setup({}, null, 'original-attempt-id');
  const statusFile = join(dir, 'supervisor-status.json');
  const tickConfigPath = join(dir, 'tick.json');
  const configPath = join(dir, 'supervisor.json');
  writeFileSync(tickConfigPath, JSON.stringify({ resultFile: join(dir, 'tick-result.json') }), { mode: 0o600 });
  writeFileSync(configPath, JSON.stringify({ version: 1,
    label: 'br.digitap.astra-dd01-test', dailyDispatchPath: join(dir, 'daily-dispatch.json'),
    tickConfigPath, budgetFile: join(dir, 'missing-budget.json'), statusFile,
    executorQualified: false }), { mode: 0o600 });
  const now = Date.parse('2026-12-30T23:00:00.000Z');
  assert.equal(supervise(configPath, now), 'DORMANT_UNCERTAIN');
  const journal = new StateStore(join(dir, 'journal'));
  const first = journal.read();
  assert.equal(first.dailyDispatch.active, null);
  assert.ok(first.dailyDispatch.archived[source]);
  assert.equal(first.dailyDispatch.archived[source].attemptId, 'original-attempt-id');
  assert.equal(supervise(configPath, now + 1000), 'DORMANT_UNCERTAIN');
  assert.equal(journal.read().seq, first.seq);
  assert.equal(supervise(configPath, Date.parse(end) + 1000), 'MANDATE_EXPIRED');
  assert.equal(journal.read().seq, first.seq);
  rmSync(dir, { recursive: true, force: true });
});

test('supervisor retains schedule without mandate or budget and honors progressive idle wait', () => {
  const dir = mkdtempSync(join('/private/tmp', 'dd01-idle-'));
  chmodSync(dir, 0o700);
  const daily = { ...base, expectedSourceId: undefined,
    expiresAt: new Date(Date.now() + 3600000).toISOString() };
  const dailyDispatchPath = join(dir, 'daily-dispatch.json');
  const tickConfigPath = join(dir, 'tick.json');
  const budgetFile = join(dir, 'budget.json');
  const statusFile = join(dir, 'supervisor-status.json');
  const configPath = join(dir, 'supervisor.json');
  writeFileSync(dailyDispatchPath, JSON.stringify(daily), { mode: 0o600 });
  writeFileSync(tickConfigPath, JSON.stringify({ resultFile: join(dir, 'tick-result.json') }), { mode: 0o600 });
  writeFileSync(configPath, JSON.stringify({ version: 1,
    label: 'br.digitap.astra-dd01-test', dailyDispatchPath, tickConfigPath,
    budgetFile, statusFile, executorQualified: false }), { mode: 0o600 });
  try {
    assert.equal(supervise(configPath), 'DORMANT_NO_BUDGET');
    assert.equal(existsSync(join(dir, 'tick-result.json')), false);
    assert.equal(supervise(configPath, Date.parse(daily.expiresAt) + 1), 'MANDATE_EXPIRED');
    assert.equal(existsSync(join(dir, 'tick-result.json')), false);
    writeFileSync(budgetFile, JSON.stringify({ remaining: 1, exhausted: false }), { mode: 0o600 });
    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    config.executorQualified = true;
    writeFileSync(configPath, JSON.stringify(config), { mode: 0o600 });
    const now = Date.now();
    const workKey = digest([daily.mandateId, null, daily.expiresAt, null, 1, true]);
    writeFileSync(statusFile, JSON.stringify({ status: 'DORMANT_NO_WORK',
      workKey, idleCount: 2, retryAfter: new Date(now + 600000).toISOString() }), { mode: 0o600 });
    assert.equal(supervise(configPath, now), 'DORMANT_NO_WORK');
    assert.equal(existsSync(join(dir, 'tick-result.json')), false);
    assert.equal(JSON.parse(readFileSync(statusFile, 'utf8')).idleCount, 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('claims are counted only by authorization id; legacy 74 is excluded', () => {
  const dir = mkdtempSync(join('/private/tmp', 'dd01-auth-'));
  chmodSync(dir, 0o700);
  const slots = join(dir, 'slots'); mkdirSync(slots, { mode: 0o700 });
  const base = { source: '74cbca06-0449-4b28-83a4-af7c5fbac79a',
    activityId: 'ed8d9475-d908-439f-8c6f-e36050a6c2b5',
    mandateId: 'e9eabc50-1092-47b9-ae6a-f78e716c6eb8',
    participantId: 'd4a21c1d-b8db-47cd-82c9-3eadffea756a',
    commandFingerprint: 'f1'.repeat(32) };
  const auth1 = { mandateId: base.mandateId, participantId: base.participantId,
    additionalCostBRL: 0, evidence: 'Marcos #8237940715', expiresAt: '2026-12-31T00:25:29Z',
    commandFingerprint: 'f1'.repeat(32) };
  const id1 = authorizationId(auth1);
  const a1 = { ...base, authorizationId: id1 };
  const a2 = { ...base, source: '99999999-9999-4999-8999-999999999999',
    authorizationId: authorizationId({ ...auth1, mandateId: 'other' }) };
  const legacy = { ...base, source: '88888888-8888-4888-8888-888888888888' };
  for (const [name, claim] of Object.entries({ a1, a2, legacy })) {
    const slot = join(slots, name); mkdirSync(slot, { mode: 0o700 });
    writeFileSync(join(slot, 'claimed.json'), JSON.stringify(claim), { mode: 0o600 });
  }
  assert.equal(countPreparationClaims(dir, { authorization: auth1 }), 1);
  assert.equal(countPreparationClaims(dir, { authorization: { ...auth1, commandFingerprint: 'f2'.repeat(32) } }), 1);
  assert.equal(countPreparationClaims(dir, { authorization: { ...auth1, mandateId: 'other' } }), 1);
  assert.equal(countPreparationClaims(dir, { authorization: { ...auth1, mandateId: 'never' } }), 0);
  rmSync(dir, { recursive: true, force: true });
});

test('missing claimed.json with economic claim is fail-closed, not an ENOENT', async () => {
  const { dir } = setup({}, '44444444-4444-4444-8444-444444444444', null);
  rmSync(join(dir, 'slots', source, 'claimed.json'));
  let spawned = false;
  const result = await dispatchDailyBeta(dir, {
    client: client(grant([{ id: source, createdAt: '2026-12-30T22:00:00.000Z' }])),
    prepare: () => { spawned = true; throw Error('UNEXPECTED_PREPARE'); },
    now: () => Date.parse('2026-12-30T23:00:00.000Z'),
    allowedSourceId: source, attemptId: '44444444-4444-4444-8444-444444444444',
    discoverOnly: true,
  });
  assert.equal(result.status, 'DISCOVERED');
  assert.equal(spawned, false);
  rmSync(dir, { recursive: true, force: true });
});

test('legacy 74 claim keeps old authorization consumed; new authorization does not count it', () => {
  const dir = mkdtempSync(join('/private/tmp', 'dd01-oldauth-'));
  chmodSync(dir, 0o700);
  const slots = join(dir, 'slots'); mkdirSync(slots, { mode: 0o700 });
  const source74 = '74cbca06-0449-4b28-83a4-af7c5fbac79a';
  const slot = join(slots, source74); mkdirSync(slot, { mode: 0o700 });
  writeFileSync(join(slot, 'claimed.json'), JSON.stringify({
    source: source74, activityId: 'ed8d9475-d908-439f-8c6f-e36050a6c2b5',
    mandateId: 'e9eabc50-1092-47b9-ae6a-f78e716c6eb8',
    participantId: 'd4a21c1d-b8db-47cd-82c9-3eadffea756a',
    commandFingerprint: 'f1'.repeat(32),
  }), { mode: 0o600 });
  const oldAuth = { mandateId: 'e9eabc50-1092-47b9-ae6a-f78e716c6eb8',
    participantId: 'd4a21c1d-b8db-47cd-82c9-3eadffea756a',
    additionalCostBRL: 0, evidence: 'Marcos #8237940715',
    expiresAt: '2026-12-31T00:25:29Z', commandFingerprint: 'f1'.repeat(32) };
  const newAuth = { ...oldAuth, evidence: 'Marcos #9999999999' };
  assert.equal(countPreparationClaims(dir, { authorization: oldAuth }), 1);
  assert.equal(countPreparationClaims(dir, { authorization: newAuth }), 0);
  rmSync(dir, { recursive: true, force: true });
});

test('inert detaches 74 and a new explicitly allowed source can be selected', async () => {
  const newSource = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const { dir } = setup({ expectedSourceId: newSource }, null, null);
  inertUncertain(dir, source, 'old-attempt-id', 'CLAIM_UNCERTAIN');
  let spawned = false;
  const result = await dispatchDailyBeta(dir, {
    client: client(grant([{ id: source, createdAt: '2026-12-30T22:00:00.000Z' },
      { id: newSource, createdAt: '2026-12-30T22:10:00.000Z' }])),
    prepare: () => { spawned = true; throw Error('UNEXPECTED_PREPARE'); },
    now: () => Date.parse('2026-12-30T23:00:00.000Z'),
    allowedSourceId: newSource, attemptId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    discoverOnly: true,
  });
  assert.equal(result.status, 'DISCOVERED');
  assert.equal(result.source, newSource);
  assert.equal(spawned, false);
  const store = new StateStore(join(dir, 'journal'));
  const active = store.read().dailyDispatch.active;
  assert.equal(active.source, newSource);
  assert.equal(store.read().dailyDispatch.uncertain[source].attemptId, 'old-attempt-id');
  assert.ok(store.read().dailyDispatch.archived[source]);
  rmSync(dir, { recursive: true, force: true });
});

test('unfixed discovery selects only a new eligible source and remains inert without budget', async () => {
  const newSource = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const { dir, daily } = setup({ expectedSourceId: undefined }, null, null);
  inertUncertain(dir, source, 'old-attempt-id', 'CLAIM_UNCERTAIN');
  const store = new StateStore(join(dir, 'journal'));
  const now = Date.parse('2026-12-30T23:00:00.000Z');
  assert.equal(supervisorDecision({ now, daily, budget: null, state: store.read(),
    claimed: false, executorQualified: false, discoveryQualified: true }), 'DISCOVER_ONLY');
  let lists = 0, prepares = 0, operations = 0;
  const result = await dispatchDailyBeta(dir, {
    client: { async list() { lists++; return grant([
      { id: source, createdAt: '2026-12-30T22:00:00.000Z' },
      { id: newSource, createdAt: '2026-12-30T22:10:00.000Z' }]); },
    async operate() { operations++; throw Error('UNEXPECTED_OPERATE'); } },
    prepare: () => { prepares++; throw Error('UNEXPECTED_PREPARE'); },
    now: () => now, discoverOnly: true, attemptId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  });
  assert.equal(result.status, 'DISCOVERED');
  assert.equal(result.source, newSource);
  assert.equal(lists, 1);
  assert.equal(prepares, 0);
  assert.equal(operations, 0);
  const state = store.read();
  assert.equal(state.dailyDispatch.active.source, newSource);
  assert.equal(state.dailyDispatch.archived[source].attemptId, 'old-attempt-id');
  assert.equal(existsSync(join(dir, 'slots', newSource, 'economic-claimed.json')), false);
  assert.equal(supervisorDecision({ now, daily, budget: null, state,
    claimed: false, executorQualified: false, discoveryQualified: true }), 'DORMANT_RESERVED');
  rmSync(dir, { recursive: true, force: true });
});

test('direct preflight validates scope and context without reserving an execution', () => {
  const dir = mkdtempSync(join(scratch, 'dd01-preflight-'));
  chmodSync(dir, 0o700);
  const startAt = new Date(Date.now() - 60000).toISOString();
  const expiresAt = new Date(Date.now() + 3600000).toISOString();
  const daily = { ...base, expectedSourceId: undefined, startsAt: startAt,
    expiresAt, inferenceMode: 'ollama-direct', model: 'qwen2.5-coder:3b' };
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(daily), { mode: 0o600 });
  const receipt = { request: { id: other, version: 1, activityId: daily.activityId,
    text: 'Resuma uma melhoria verificável do DigItap.',
    participant: { id: '11111111-1111-4111-8111-111111111111' } },
    mandateId: daily.mandateId, agent: daily.agent,
    participant: { id: daily.participantId }, projectId: daily.projectId,
    groupId: daily.groupId, activityId: daily.activityId };
  const intent = { source: other, mandateId: daily.mandateId,
    expiresAt: Date.parse(expiresAt), commit: daily.commit };
  const options = { modelInfo: () => ({ family: 'qwen2', contextLength: 32768,
    templateBytes: 1615,
    templateSha256: '1e65450c30670713aa47fe23e8b9662bdf4065e81cc8e3cbfaa98924fcc0d320' }),
  modelReady: () => true, isolationCheck: () => 'f'.repeat(64) };
  const result = preflightLocalCodexDaily(dir, receipt, intent, options);
  assert.equal(result.mode, 'ollama-direct');
  assert.equal(result.serverContainment, 'UNVERIFIED_EXTERNAL_PROCESS');
  assert.equal(result.requesterParticipantId, receipt.request.participant.id);
  assert.ok(result.contextBudget.inputTokenUpperBound + 384 <= 4096);
  assert.equal(existsSync(join(dir, 'slots')), false);
  assert.throws(() => preflightLocalCodexDaily(dir,
    { ...receipt, request: { ...receipt.request,
      participant: { id: daily.participantId } } }, intent, options),
  /REQUESTER_IDENTITY_UNVERIFIED/);
  assert.equal(existsSync(join(dir, 'slots')), false);
  assert.throws(() => preflightLocalCodexDaily(dir,
    { ...receipt, mandateId: '00000000-0000-4000-8000-000000000000' }, intent, options),
  /DAILY_EXECUTION_SCOPE/);
  assert.equal(existsSync(join(dir, 'slots')), false);
  rmSync(dir, { recursive: true, force: true });
});

test('active source cannot consume a second economic unit after the first claim', () => {
  const now = Date.now();
  const daily = { startsAt: new Date(now - 60000).toISOString(),
    expiresAt: new Date(now + 3600000).toISOString() };
  assert.equal(supervisorDecision({ now, daily,
    budget: { remaining: 1, exhausted: false },
    state: { paused: false, preparationClaims: 1,
      dailyDispatch: { active: { source: other } } },
    claimed: false, executorQualified: true, discoveryQualified: true }), 'DORMANT_RESERVED');
});

test('preflight distinguishes unclaimed work, uncertain claim and prepared recovery', () => {
  const slot = mkdtempSync(join(scratch, 'dd01-claim-state-'));
  chmodSync(slot, 0o700);
  assert.equal(preflightClaimState(slot), 'NO_COGNITIVE_CLAIM');
  writeFileSync(join(slot, 'prepared.json'), '{}', { mode: 0o600 });
  assert.throws(() => preflightClaimState(slot), /COGNITIVE_RESULT_UNCERTAIN/);
  rmSync(join(slot, 'prepared.json'));
  writeFileSync(join(slot, 'claimed.json'), '{}', { mode: 0o600 });
  assert.throws(() => preflightClaimState(slot), /COGNITIVE_RESULT_UNCERTAIN/);
  writeFileSync(join(slot, 'prepared.json'), '{}', { mode: 0o600 });
  assert.equal(preflightClaimState(slot), 'PREPARED_RECOVERY');
  rmSync(slot, { recursive: true, force: true });
});

test('prior active different from authorized source is blocked before spawn', async () => {
  const { dir, daily } = setup();
  let spawned = false;
  const result = await dispatchDailyBeta(dir, {
    client: client(grant([{ id: source, createdAt: '2026-12-30T22:00:00.000Z' }, { id: other, createdAt: '2026-12-30T22:00:00.000Z' }])),
    prepare: () => { spawned = true; throw Error('UNEXPECTED_PREPARE'); },
    now: () => Date.parse('2026-12-30T23:00:00.000Z'),
    allowedSourceId: other, attemptId: '22222222-2222-4222-8222-222222222222',
  });
  assert.equal(result.status, 'ACTIVE_SOURCE_MISMATCH');
  assert.equal(spawned, false);
  rmSync(dir, { recursive: true, force: true });
});
