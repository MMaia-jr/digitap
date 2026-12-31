import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { archiveExpiredSource, dispatchDailyBeta } from '../../operations/private-community/coop46-dispatch-beta.mjs';
import { supervise } from '../../operations/private-community/coop-dd01-supervisor.mjs';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';

const oldSource = 'fae3c1eb-bb47-40b5-856b-30681dccf603';
const newSource = 'c2b2837d-c5d5-48cb-8b7c-04a05d65d4d9';
const now = Date.parse('2026-12-31T04:30:00Z');
const text = 'Tarefa restrita à autorização #8241199292.';
const daily = {
  version: 1, origin: 'https://beta-homolog.digitap.com.br',
  projectId: 'ce757e3a-2237-4915-90ce-b852fc395160',
  groupId: 'da83eb2d-1a0c-4c8f-9a98-1d0f666dbabb',
  activityId: 'ed8d9475-d908-439f-8c6f-e36050a6c2b5',
  mandateId: 'e9eabc50-1092-47b9-ae6a-f78e716c6eb8',
  participantId: 'd4a21c1d-b8db-47cd-82c9-3eadffea756a',
  agent: 'Codex', purpose: 'responder', commit: 'a'.repeat(40),
  startsAt: '2026-12-31T00:00:00Z', expiresAt: '2026-12-31T21:05:19Z',
  consentDecidedAt: '2026-12-31T00:00:00Z', externalInferenceAuthorized: true,
};
function fixture() {
  const dir = mkdtempSync('/private/tmp/dd01-archive-');
  const journal = join(dir, 'journal');
  const slot = join(dir, 'slots', oldSource);
  mkdirSync(journal, { mode: 0o700 });
  mkdirSync(slot, { recursive: true, mode: 0o700 });
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(daily), { mode: 0o600 });
  writeFileSync(join(slot, 'preflight.json'), JSON.stringify({
    source: oldSource, mandateId: daily.mandateId, participantId: daily.participantId,
    executionStatus: 'NOT_EXECUTED',
    technical: { requestSha256: createHash('sha256').update(text).digest('hex') },
  }), { mode: 0o600 });
  const budgetPath = join(dir, 'budget.json');
  writeFileSync(budgetPath, JSON.stringify({ authorization: {
    evidence: 'Marcos PR #50 #8241199292', expiresAt: '2026-12-31T02:56:10Z',
    mandateId: daily.mandateId, participantId: daily.participantId,
  } }), { mode: 0o600 });
  const binding = [daily.projectId, daily.groupId, daily.activityId, daily.mandateId,
    daily.participantId, daily.agent, daily.purpose, Date.parse(daily.startsAt),
    Date.parse(daily.expiresAt), daily.consentDecidedAt];
  const store = new StateStore(journal);
  store.commit({ version: 1, seq: 0, dailyDispatch: { binding, completed: {},
    active: { source: oldSource, attemptId: 'old-attempt', startsAt: Date.parse(daily.startsAt),
      expiresAt: Date.parse(daily.expiresAt) } } }, 'INITIAL');
  return { dir, store, budgetPath };
}

test('expired source is archived without uncertainty and next listed demand is discoverable', async () => {
  const { dir, store, budgetPath } = fixture();
  try {
    const archived = archiveExpiredSource(dir, { source: oldSource, requestText: text, budgetPath, now });
    assert.equal(archived.reason, 'SOURCE_AUTHORIZATION_EXPIRED');
    assert.equal(store.read().dailyDispatch.active, null);
    assert.equal(store.read().dailyDispatch.uncertain, undefined);
    writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify({
      ...daily, externalInferenceAuthorized: false,
    }), { mode: 0o600 });
    const client = { async list() { return { projectId: daily.projectId, groupId: daily.groupId,
      activityId: daily.activityId, mandateId: daily.mandateId, agent: daily.agent,
      purpose: daily.purpose, expiresAt: daily.expiresAt,
      participant: { id: daily.participantId, client: daily.agent },
      tasks: [{ id: oldSource, createdAt: '2026-12-31T01:56:55Z' },
        { id: newSource, createdAt: '2026-12-31T04:20:00Z' }] }; },
    async operate() { throw Error('UNEXPECTED_OPERATE'); } };
    const result = await dispatchDailyBeta(dir, { client, discoverOnly: true,
      prepare: () => { throw Error('UNEXPECTED_PREPARE'); }, now: () => now });
    assert.equal(result.status, 'DISCOVERED');
    assert.equal(result.source, newSource);
    assert.equal(store.read().dailyDispatch.archived[oldSource].reason, 'SOURCE_AUTHORIZATION_EXPIRED');
    await assert.rejects(dispatchDailyBeta(dir, { client, discoverOnly: false,
      prepare: () => { throw Error('UNEXPECTED_PREPARE'); }, now: () => now }), /DAILY_SCOPE/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('archive refuses a claimed source or mismatched request evidence', () => {
  const { dir, budgetPath } = fixture();
  try {
    assert.throws(() => archiveExpiredSource(dir, {
      source: oldSource, requestText: 'different #8241199292', budgetPath, now,
    }), /SOURCE_ARCHIVE_EVIDENCE/);
    writeFileSync(join(dir, 'slots', oldSource, 'claimed.json'), '{}', { mode: 0o600 });
    assert.throws(() => archiveExpiredSource(dir, {
      source: oldSource, requestText: text, budgetPath, now,
    }), /SOURCE_ARCHIVE_UNCERTAIN/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('Hermes selected source stays in HOLD without its own current budget', () => {
  const { dir, store } = fixture();
  try {
    const tickPath = join(dir, 'tick.json');
    const budgetFile = join(dir, 'missing-hermes-budget.json');
    const statusFile = join(dir, 'supervisor-status.json');
    writeFileSync(tickPath, JSON.stringify({ executorKind: 'Hermes',
      prepareCommand: ['/bin/false'], budgetFile,
      resultFile: join(dir, 'tick-result.json') }), { mode: 0o600 });
    const supervisorPath = join(dir, 'supervisor.json');
    writeFileSync(supervisorPath, JSON.stringify({ version: 1,
      label: 'br.digitap.astra-dd01-hermes', dailyDispatchPath: join(dir, 'daily-dispatch.json'),
      tickConfigPath: tickPath, budgetFile, statusFile,
      executorQualified: false, discoveryQualified: true }), { mode: 0o600 });
    assert.equal(supervise(supervisorPath, now), 'DORMANT_PREFLIGHT_HOLD');
    assert.equal(store.read().dailyDispatch.active.source, oldSource);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
