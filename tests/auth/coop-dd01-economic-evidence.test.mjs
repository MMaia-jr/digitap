import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertPreparationBudget, preparationFingerprint } from '../../operations/private-community/coop-dd01-tick.mjs';
import { evidenceStages } from '../../tools/dd01-full-cycle-runner.mjs';

test('command execution needs explicit scoped unexpired zero-cost authorization; static work remains free', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dd01-economy-'));
  try {
    const script = join(dir, 'prepare.mjs'), budgetFile = join(dir, 'budget.json');
    writeFileSync(script, 'console.log("local");');
    const config = { prepareCommand: [process.execPath, script], budgetFile };
    const now = Date.now();
    const daily = { mandateId: 'synthetic-mandate', participantId: 'synthetic-participant', expiresAt: new Date(now + 60000).toISOString() };
    const budget = { remaining: 1, exhausted: false, authorization: {
      additionalCostBRL: 0, evidence: 'reviewed local fixture', ...daily,
      commandFingerprint: preparationFingerprint(config.prepareCommand),
    } };
    assert.doesNotThrow(() => assertPreparationBudget({}, daily, now));
    assert.throws(() => assertPreparationBudget(config, daily, now), /ECONOMIC_AUTHORITY_REQUIRED/);
    const check = value => { writeFileSync(budgetFile, JSON.stringify(value)); assert.throws(() => assertPreparationBudget(config, daily, now), /ECONOMIC_AUTHORITY_REQUIRED/); };
    check({ remaining: 1, exhausted: false });
    for (const [key, value] of [['additionalCostBRL', null], ['additionalCostBRL', 1], ['mandateId', 'other'], ['participantId', 'other'], ['expiresAt', new Date(now - 1).toISOString()], ['commandFingerprint', 'wrong'], ['evidence', '']])
      check({ ...budget, authorization: { ...budget.authorization, [key]: value } });
    for (const remaining of [null, '1', 0, -1]) check({ ...budget, remaining });
    check({ ...budget, exhausted: true });
    writeFileSync(budgetFile, JSON.stringify(budget));
    assert.doesNotThrow(() => assertPreparationBudget(config, daily, now));
    writeFileSync(script, 'console.log("changed");');
    assert.throws(() => assertPreparationBudget(config, daily, now), /ECONOMIC_AUTHORITY_REQUIRED/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('local PASS never upgrades receipt claims to publication, readback or acceptance', () => {
  for (const status of [undefined, 'pending_commit', 'PASS', 'published', 'verified']) {
    const stages = evidenceStages(true, { status });
    assert.equal(stages.local_execution, 'PASS_LOCAL');
    for (const key of ['publication', 'readback', 'independent_acceptance'])
      assert.equal(stages[key], 'NOT_VERIFIED_BY_RUNNER');
    assert.equal(stages.reported_receipt_status, status ?? null);
  }
  assert.equal(evidenceStages(false).local_execution, 'FAIL');
});
