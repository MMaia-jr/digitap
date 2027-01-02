import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { executorPhase, shouldBackoff, superviseCycle } from '../../operations/private-community/coop-dd01-supervisor.mjs';

test('expired authority preserves selected work and distinguishes witnessed attempts', t => {
  const dir = mkdtempSync(join(tmpdir(), 'ale-continuation-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = randomUUID();
  const state = { dailyDispatch: { active: { source } } };
  assert.deepEqual(executorPhase(dir, state, 'MANDATE_EXPIRED'),
    { state: 'HOLD', source, reason: 'MANDATE_EXPIRED' });
  const slot = join(dir, 'slots', source);
  mkdirSync(slot, { recursive: true });
  writeFileSync(join(slot, 'economic-claimed.json'), '{}');
  assert.deepEqual(executorPhase(dir, state, 'MANDATE_EXPIRED'),
    { state: 'RECONCILIATION_REQUIRED', source, reason: 'MANDATE_EXPIRED' });
  assert.deepEqual(state, { dailyDispatch: { active: { source } } });
});

test('idle backoff never delays new or selected work, and uncertainty retains its backoff', () => {
  const now = Date.now();
  const prior = { status: 'DORMANT_NO_WORK', workKey: 'same', retryAfter: new Date(now + 300000).toISOString() };
  assert.equal(shouldBackoff('DISCOVER_ONLY', prior, 'same', now), false);
  assert.equal(shouldBackoff('PREFLIGHT_ONLY', prior, 'same', now), false);
  assert.equal(shouldBackoff('READY_RESERVED', prior, 'same', now), false);
  assert.equal(shouldBackoff('READY_RESERVED', { ...prior, status: 'TICK_UNCERTAIN' }, 'same', now), true);
  assert.equal(shouldBackoff('DISCOVER_ONLY', { ...prior, status: 'DORMANT_DISCOVERY_UNCERTAIN' }, 'same', now), true);
  assert.equal(shouldBackoff('DISCOVER_ONLY', prior, 'other', now), false);
});

test('a wake advances discovery and preflight without a sleep, stopping when authority expires', () => {
  const sequence = ['DISCOVERY_FINISHED', 'PREFLIGHT_READY', 'MANDATE_EXPIRED', 'TICK_FINISHED'];
  const calls = [];
  assert.equal(superviseCycle('fixture', path => {
    calls.push(path);
    return sequence.shift();
  }), 'MANDATE_EXPIRED');
  assert.equal(calls.length, 3);
  assert.deepEqual(sequence, ['TICK_FINISHED']);
});