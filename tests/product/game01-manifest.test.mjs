import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../../src/lib/game01/campaign.json', import.meta.url), 'utf8'));

test('GAME-01/A0 preserves the authorized three mission identities and their distinct states', () => {
  assert.deepEqual(manifest.missions.map(m => m.id), ['M01', 'M02', 'M03']);
  assert.deepEqual(manifest.missions.map(m => m.state), [
    'TECHNICALLY_COMPLETE_LOCAL', 'BLOCKED_ENVIRONMENT', 'AVAILABLE_FOR_SELECTION',
  ]);
});

test('mission state, evidence and verified realization stay distinct', () => {
  for (const mission of manifest.missions) {
    for (const key of ['state', 'stateLabel', 'evidence', 'verification', 'nextCondition']) {
      assert.equal(typeof mission[key], 'string');
      assert.ok(mission[key].trim(), `${mission.id}.${key} must not be empty`);
    }
    assert.notEqual(mission.verification, 'VERIFIED');
  }
  assert.match(manifest.missions[0].verification, /parcial/i);
  assert.match(manifest.missions[1].evidence, /testes locais/i);
  assert.match(manifest.missions[2].verification, /não verificada/i);
});

test('all nine acceptance criteria are pending, and none is silently claimed as passed', () => {
  assert.deepEqual(manifest.checks.map(c => c.id), [
    'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09',
  ]);
  for (const c of manifest.checks) {
    assert.equal(c.state, 'NOT_RUN');
    assert.equal(c.stateLabel, 'Não executado');
    assert.ok(c.title);
  }
});

test('read-only internal preview does not claim activity execution or third-party authorization', () => {
  assert.equal(manifest.mode, 'internal_read_only');
  assert.equal(manifest.integratedWithTaskEngine, false);
  assert.equal(manifest.userActionsEnabled, false);
  assert.equal(manifest.liveSynchronization, false);
});
