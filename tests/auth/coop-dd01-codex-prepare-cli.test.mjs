import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertPreparationBudget, claimPreparationBudget, countPreparationClaims, preparationFingerprint } from '../../operations/private-community/coop-dd01-tick.mjs';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';

const runner = fileURLToPath(new URL('../../operations/private-community/run-local-codex.mjs', import.meta.url));
const ids = Array.from({ length: 5 }, (_, i) => `11111111-1111-4111-8111-11111111111${i}`);
const [source, activityId, projectId, groupId, mandateId] = ids;

test('one economic authorization cannot launch a second source or retry uncertain inference', () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'digitap-codex-economic-')));
  try {
    chmodSync(dir, 0o700);
    const participantId = '33333333-3333-4333-8333-333333333333';
    const secondSource = '44444444-4444-4444-8444-444444444444';
    const expiresAt = new Date(Date.now() + 120_000).toISOString();
    const daily = { activityId, mandateId, participantId, expiresAt };
    const dispatchPath = join(dir, 'daily-dispatch.json');
    writeFileSync(dispatchPath, '{}', { mode: 0o600 });
    const budgetFile = join(dir, 'budget.json');
    const prepareCommand = [process.execPath, runner, '--prepare-daily-json', dispatchPath];
    writeFileSync(budgetFile, JSON.stringify({ limit: 1, used: 0, remaining: 1,
      exhausted: false, authorization: { additionalCostBRL: 0,
        evidence: 'Installed local model and no paid fallback', mandateId, participantId,
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
        commandFingerprint: preparationFingerprint(prepareCommand) } }), { mode: 0o600 });
    const config = { budgetFile, prepareCommand, dailyDispatchPath: dispatchPath };
    const store = new StateStore(join(dir, 'journal'));
    let state = store.read();
    store.commit({ ...state, dailyDispatch: { active: { source } } }, 'DAILY_TASK_SELECTED');
    const unlock = store.lease();
    try { assert.equal(claimPreparationBudget(config, daily, source), 'CLAIMED'); }
    finally { unlock(); }
    assert.throws(() => claimPreparationBudget(config, daily, source),
      /COGNITIVE_RESULT_UNCERTAIN/);
    state = store.read();
    store.commit({ ...state, dailyDispatch: { active: { source: secondSource } } },
      'DAILY_TASK_SELECTED');
    assert.throws(() => claimPreparationBudget(config, daily, secondSource),
      /COGNITIVE_BUDGET_EXHAUSTED/);
    assert.equal(countPreparationClaims(dir), 1);
    const claim = JSON.parse(readFileSync(join(dir, 'slots', source,
      'economic-claimed.json'), 'utf8'));
    assert.equal(claim.mandateId, mandateId);
    assert.equal(claim.activityId, activityId);
    assert.equal(claim.source, source);
    assert.throws(() => claimPreparationBudget(config, { ...daily, activityId: groupId }, source),
      /ECONOMIC_CLAIM_CHANGED/);
    chmodSync(budgetFile, 0o644);
    assert.throws(() => claimPreparationBudget(config, daily, secondSource),
      /ECONOMIC_AUTHORITY_REQUIRED/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('tick CLI reuses a prepared Codex result and rejects another mandate without inference', () => {
  const dir = mkdtempSync(join(tmpdir(), 'digitap-codex-prepare-'));
  try {
    chmodSync(dir, 0o700);
    const home = join(dir, 'empty-home');
    mkdirSync(home, { mode: 0o700 });
    const participantId = '33333333-3333-4333-8333-333333333333';
    const commit = 'b'.repeat(40);
    const expiresAt = new Date(Date.now() + 120_000).toISOString();
    const config = { version: 1, origin: 'https://beta-homolog.digitap.com.br',
      activityId, projectId, groupId, mandateId, participantId, agent: 'Codex',
      purpose: 'responder', commit, externalInferenceAuthorized: true,
      startsAt: new Date(Date.now() - 1000).toISOString(), expiresAt };
    writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config), { mode: 0o600 });
    const receipt = { agent: 'Codex', mandateId, participant: { id: participantId },
      projectId, groupId, activityId,
      request: { id: source, activityId, version: 1, text: 'Revisar o Cartão Vivo.' } };
    const intent = { source, mandateId, commit, expiresAt: Date.now() + 60_000 };
    const slot = join(dir, 'slots', source);
    mkdirSync(slot, { recursive: true, mode: 0o700 });
    const binding = createHash('sha256').update(JSON.stringify([source, participantId,
      mandateId, activityId, projectId, groupId, commit, receipt.request.text])).digest('hex');
    const claimed = JSON.stringify({ binding, startedAt: new Date().toISOString() });
    writeFileSync(join(slot, 'claimed.json'), claimed, { mode: 0o600 });
    const prepared = { binding, text: 'Resultado já preparado.', commit };
    writeFileSync(join(slot, 'prepared.json'), JSON.stringify(prepared), { mode: 0o600 });
    const dispatchPath = join(dir, 'daily-dispatch.json');
    const prepareCommand = [process.execPath, runner, '--prepare-daily-json', dispatchPath];
    const budgetFile = join(dir, 'budget.json');
    const budget = { limit: 1, used: 0, remaining: 1, exhausted: false,
      authorization: { additionalCostBRL: 0, evidence: 'Fixture local sem inferência',
        mandateId, participantId, expiresAt,
        commandFingerprint: preparationFingerprint(prepareCommand) } };
    writeFileSync(budgetFile, JSON.stringify(budget), { mode: 0o600 });
    assert.doesNotThrow(() => assertPreparationBudget({ prepareCommand, budgetFile },
      { mandateId, participantId, expiresAt }));
    writeFileSync(budgetFile, JSON.stringify({ ...budget, remaining: 2 }), { mode: 0o600 });
    assert.throws(() => assertPreparationBudget({ prepareCommand, budgetFile },
      { mandateId, participantId, expiresAt }), /ECONOMIC_AUTHORITY_REQUIRED/);
    const invoke = value => spawnSync(process.execPath, [runner, '--prepare-daily-json', dispatchPath], {
      input: JSON.stringify(value), encoding: 'utf8', timeout: 3000,
      env: { ...process.env, HOME: home },
    });
    const same = invoke({ receipt, intent });
    assert.equal(same.status, 0, same.stderr);
    assert.deepEqual(JSON.parse(same.stdout), { text: prepared.text, commit });
    assert.equal(readFileSync(join(slot, 'claimed.json'), 'utf8'), claimed);
    const changed = invoke({ receipt, intent: { ...intent,
      mandateId: '44444444-4444-4444-8444-444444444444' } });
    assert.equal(changed.status, 1);
    assert.match(changed.stderr, /DAILY_EXECUTION_SCOPE/);
    assert.equal(readFileSync(join(slot, 'prepared.json'), 'utf8'), JSON.stringify(prepared));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
