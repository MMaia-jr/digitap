import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertPreparationBudget, preparationFingerprint } from '../../operations/private-community/coop-dd01-tick.mjs';
import { evidenceStages, requiredTestFiles, testCommand } from '../../tools/dd01-full-cycle-runner.mjs';

test('command execution needs explicit scoped unexpired zero-cost authorization; static work remains free', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dd01-economy-'));
  try {
    const script = join(dir, 'prepare.mjs'), budgetFile = join(dir, 'budget.json');
    writeFileSync(script, 'console.log("local");');
    const config = { prepareCommand: [process.execPath, script], budgetFile };
    const now = Date.now();
    const daily = { mandateId: 'synthetic-mandate', participantId: 'synthetic-participant', expiresAt: new Date(now + 60000).toISOString() };
    const budget = { limit: 1, used: 0, remaining: 1, exhausted: false, authorization: {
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
    assert.throws(() => assertPreparationBudget(config, { ...daily, expiresAt: 'invalid' }, now), /ECONOMIC_AUTHORITY_REQUIRED/);
    for (const invalid of [{ limit: 0 }, { used: 2 }, { remaining: 2 }, { used: -1 }, { limit: 1.5 }]) check({ ...budget, ...invalid });
    const cwd = process.cwd();
    try {
      process.chdir(dir);
      const relative = [process.execPath, './prepare.mjs'];
      const original = preparationFingerprint(relative);
      writeFileSync(script, 'console.log("relative changed");');
      assert.notEqual(preparationFingerprint(relative), original);
    } finally { process.chdir(cwd); }
    writeFileSync(budgetFile, JSON.stringify(budget));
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

test('aggregate includes the mandatory economic evidence tests', () => {
  assert.ok(requiredTestFiles.includes('tests/auth/coop-dd01-economic-evidence.test.mjs'));
  assert.deepEqual(testCommand('tests/auth/test_coop_session_custody.py'), ['python3','tests/auth/test_coop_session_custody.py']);
  assert.ok(requiredTestFiles.includes('tests/auth/test_coop_session_custody.py'));
  assert.equal(new Set(requiredTestFiles).size, requiredTestFiles.length);
});
