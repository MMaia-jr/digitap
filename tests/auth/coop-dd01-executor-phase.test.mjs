import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { executorPhase, reservedPreflightStatus } from '../../operations/private-community/coop-dd01-supervisor.mjs';

test('supervisor observes selected, started-uncertain, prepared, confirmed and idle without execution', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dd01-phase-'));
  const source = 'fae3c1eb-bb47-40b5-856b-30681dccf603';
  const state = { dailyDispatch: { active: { source }, completed: {} } };
  try {
    assert.deepEqual(executorPhase(dir, state, 'DORMANT_RESERVED'), { state: 'SELECTED', source });
    assert.deepEqual(executorPhase(dir, state, 'DORMANT_PREFLIGHT_HOLD'), { state: 'HOLD', source });
    const slot = join(dir, 'slots', source);
    mkdirSync(slot, { recursive: true });
    writeFileSync(join(slot, 'economic-claimed.json'), '{}');
    assert.deepEqual(executorPhase(dir, state, 'DORMANT_UNCERTAIN'), { state: 'UNCERTAIN', source });
    assert.deepEqual(executorPhase(dir, state, 'DORMANT_RESERVED'), { state: 'STARTED_UNCERTAIN', source });
    writeFileSync(join(slot, 'prepared.json'), '{}');
    assert.deepEqual(executorPhase(dir, state, 'DORMANT_RESERVED'), { state: 'PREPARED', source });
    const receipt = '11111111-1111-4111-8111-111111111111';
    const complete = { dailyDispatch: { active: null, completed: { [source]: receipt } } };
    assert.deepEqual(executorPhase(dir, complete, 'TICK_FINISHED',
      { status: 'RESULT_RECORDED', contribution: receipt }), { state: 'CONFIRMED', source });
    assert.deepEqual(executorPhase(dir, complete, 'TICK_FINISHED',
      { status: 'RESULT_RECORDED', contribution: 'other' }),
    { state: 'RECONCILIATION_REQUIRED', source: null });
    assert.deepEqual(executorPhase(dir, complete, 'DORMANT_NO_WORK'), { state: 'IDLE', source: null });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('economic hold is visible for reserved work even while executor remains disabled', () => {
  const source = 'fae3c1eb-bb47-40b5-856b-30681dccf603';
  const key = 'a'.repeat(64);
  assert.equal(reservedPreflightStatus('DORMANT_RESERVED',
    { source, workKey: key, economicStatus: 'HOLD_NO_CURRENT_AUTHORIZATION' }, source, key),
  'DORMANT_PREFLIGHT_HOLD');
  assert.equal(reservedPreflightStatus('READY_RESERVED',
    { source, workKey: key, economicStatus: 'READY' }, source, key), 'READY_RESERVED');
  assert.equal(reservedPreflightStatus('DORMANT_RESERVED',
    { source, workKey: 'b'.repeat(64), economicStatus: 'READY' }, source, key),
  'PREFLIGHT_ONLY');
});

test('gateway E7 hold remains separate from a READY economic E8', () => {
  const source = 'fae3c1eb-bb47-40b5-856b-30681dccf603';
  const workKey = 'b'.repeat(64);
  assert.equal(reservedPreflightStatus('READY_RESERVED', {
    source, workKey, economicStatus: 'READY',
    technicalReadiness: 'HOLD_GATEWAY_ROUTE_UNVERIFIED',
  }, source, workKey), 'DORMANT_PREFLIGHT_HOLD');
  assert.equal(reservedPreflightStatus('READY_RESERVED', {
    source, workKey, economicStatus: 'READY',
    technicalReadiness: 'HOLD_OLLAMA_SERVER_E7_UNVERIFIED',
  }, source, workKey), 'DORMANT_PREFLIGHT_HOLD');
  assert.equal(reservedPreflightStatus('READY_RESERVED', {
    source, workKey, economicStatus: 'HOLD_NO_CURRENT_AUTHORIZATION',
    technicalReadiness: 'READY',
  }, source, workKey), 'DORMANT_PREFLIGHT_HOLD');
});
