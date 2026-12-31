import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { executorPhase } from '../../operations/private-community/coop-dd01-supervisor.mjs';

test('supervisor observes selected, started-uncertain, prepared, confirmed and idle without execution', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dd01-phase-'));
  const source = 'fae3c1eb-bb47-40b5-856b-30681dccf603';
  const state = { dailyDispatch: { active: { source }, completed: {} } };
  try {
    assert.deepEqual(executorPhase(dir, state, 'DORMANT_RESERVED'), { state: 'SELECTED', source });
    const slot = join(dir, 'slots', source);
    mkdirSync(slot, { recursive: true });
    writeFileSync(join(slot, 'economic-claimed.json'), '{}');
    assert.deepEqual(executorPhase(dir, state, 'DORMANT_UNCERTAIN'), { state: 'UNCERTAIN', source });
    assert.deepEqual(executorPhase(dir, state, 'DORMANT_RESERVED'), { state: 'STARTED_UNCERTAIN', source });
    writeFileSync(join(slot, 'prepared.json'), '{}');
    assert.deepEqual(executorPhase(dir, state, 'DORMANT_RESERVED'), { state: 'PREPARED', source });
    const complete = { dailyDispatch: { active: null, completed: { [source]: 'receipt-1' } } };
    assert.deepEqual(executorPhase(dir, complete, 'TICK_FINISHED',
      { status: 'RESULT_RECORDED', contribution: 'receipt-1' }), { state: 'CONFIRMED', source });
    assert.deepEqual(executorPhase(dir, complete, 'TICK_FINISHED',
      { status: 'RESULT_RECORDED', contribution: 'other' }),
    { state: 'RECONCILIATION_REQUIRED', source: null });
    assert.deepEqual(executorPhase(dir, complete, 'DORMANT_NO_WORK'), { state: 'IDLE', source: null });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
