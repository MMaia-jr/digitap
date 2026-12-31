import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  integrateHermesResult,
} from '../../operations/private-community/hermes-executor-astral-integration.mjs';

const scratch = '/private/tmp';

function makeAstraFixture({ withPrepared = true, withObservation = true } = {}) {
  const root = mkdtempSync(join(scratch, 'dd01-hermes-astra-integration-'));
  const source = 'fae3c1eb-bb47-40b5-856b-30681dccf603';
  const slot = join(root, 'slots', source);
  mkdirSync(slot, { recursive: true, mode: 0o700 });
  const journalPath = join(root, 'journal.jsonl');
  const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2), { mode: 0o600 });
  write(join(slot, 'economic-claimed.json'), {
    authorizationId: 'claim-1',
    workKey: 'wk-1',
    source,
  });
  if (withPrepared) {
    write(join(slot, 'prepared.json'), {
      operationId: 'op-1',
      workKey: 'wk-1',
      commandFingerprint: 'fp-1',
    });
  }
  if (withObservation) {
    write(join(slot, 'execution-observation.json'), {
      observationId: 'obs-1',
      sessionId: 'sess-1',
      provider: 'ollama',
      model: 'qwen3:4b',
      hermesExitCode: 0,
      commandFingerprint: 'fp-1',
      home: '/private/tmp/dd01-hermes-realprobe/home/dd01-hermes-op-1',
    });
  }
  const adapterResult = {
    status: 'OK',
    termination: 'completed',
    operationId: 'op-1',
    sessionId: 'sess-1',
    provider: 'ollama',
    model: 'qwen3:4b',
    hermesExitCode: 0,
    commandFingerprint: 'fp-1',
  };
  const adapterObservation = {
    workKey: 'wk-1',
    commandFingerprint: 'fp-1',
    environment: {
      HERMES_HOME: '/private/tmp/dd01-hermes-realprobe/home/dd01-hermes-op-1',
      inheritedSharedHome: false,
    },
  };
  return {
    root, source, journalPath, adapterResult, adapterObservation,
    write,
  };
}

function assertNoJournal(fixture) {
  assert.equal(existsSync(fixture.journalPath), false);
}

test('Hermes confirmed result is recorded through the Astra claim/prepared/observation and Journal', () => {
  const fixture = makeAstraFixture();
  try {
    const result = integrateHermesResult({
      astraDir: fixture.root,
      source: fixture.source,
      adapterResult: fixture.adapterResult,
      adapterObservation: fixture.adapterObservation,
      journalPath: fixture.journalPath,
    });
    assert.equal(result.status, 'CONFIRMED');
    assert.equal(result.journalEntry.source, fixture.source);
    assert.equal(result.journalEntry.workKey, 'wk-1');
    assert.equal(result.journalEntry.claimId, 'claim-1');
    assert.equal(result.journalEntry.preparedId, 'op-1');
    assert.equal(result.journalEntry.observationId, 'obs-1');
    const journalLines = readFileSync(fixture.journalPath, 'utf8').trim().split('\n').filter(Boolean);
    assert.equal(journalLines.length, 1);
    assert.equal(JSON.parse(journalLines[0]).status, 'CONFIRMED');
    assert.equal(result.retrySafe, false);
    assert.equal(result.preserved, true);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('claimed without prepared remains uncertain and is not discarded or reexecuted', () => {
  const fixture = makeAstraFixture({ withPrepared: false });
  try {
    const result = integrateHermesResult({
      astraDir: fixture.root,
      source: fixture.source,
      adapterResult: fixture.adapterResult,
      adapterObservation: fixture.adapterObservation,
      journalPath: fixture.journalPath,
    });
    assert.equal(result.status, 'UNCERTAIN');
    assert.equal(result.reason, 'CLAIM_UNPREPARED');
    assert.equal(result.retrySafe, false);
    assert.equal(result.preserved, true);
    assertNoJournal(fixture);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('missing execution observation remains started-uncertain and preserved', () => {
  const fixture = makeAstraFixture({ withObservation: false });
  try {
    const result = integrateHermesResult({
      astraDir: fixture.root,
      source: fixture.source,
      adapterResult: fixture.adapterResult,
      adapterObservation: fixture.adapterObservation,
      journalPath: fixture.journalPath,
    });
    assert.equal(result.status, 'STARTED_UNCERTAIN');
    assert.equal(result.reason, 'OBSERVATION_MISSING');
    assert.equal(result.retrySafe, false);
    assert.equal(result.preserved, true);
    assertNoJournal(fixture);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('provider/model mismatch requires reconciliation and preserves the uncertain attempt', () => {
  const fixture = makeAstraFixture();
  try {
    const result = integrateHermesResult({
      astraDir: fixture.root,
      source: fixture.source,
      adapterResult: { ...fixture.adapterResult, model: 'qwen2.5-coder:3b' },
      adapterObservation: fixture.adapterObservation,
      journalPath: fixture.journalPath,
    });
    assert.equal(result.status, 'RECONCILIATION_REQUIRED');
    assert.equal(result.reason, 'RESULT_PROPERTIES_MISMATCH');
    assert.equal(result.retrySafe, false);
    assert.equal(result.preserved, true);
    assertNoJournal(fixture);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('inherited shared environment requires reconciliation and preserves the attempt', () => {
  const fixture = makeAstraFixture();
  try {
    const result = integrateHermesResult({
      astraDir: fixture.root,
      source: fixture.source,
      adapterResult: fixture.adapterResult,
      adapterObservation: { ...fixture.adapterObservation, environment: { inheritedSharedHome: true } },
      journalPath: fixture.journalPath,
    });
    assert.equal(result.status, 'RECONCILIATION_REQUIRED');
    assert.equal(result.reason, 'INHERITED_ENVIRONMENT');
    assert.equal(result.retrySafe, false);
    assert.equal(result.preserved, true);
    assertNoJournal(fixture);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('fingerprint mismatch requires reconciliation and preserves the attempt', () => {
  const fixture = makeAstraFixture();
  try {
    const result = integrateHermesResult({
      astraDir: fixture.root,
      source: fixture.source,
      adapterResult: fixture.adapterResult,
      adapterObservation: { ...fixture.adapterObservation, commandFingerprint: 'fp-2' },
      journalPath: fixture.journalPath,
    });
    assert.equal(result.status, 'RECONCILIATION_REQUIRED');
    assert.equal(result.reason, 'FINGERPRINT_MISMATCH');
    assert.equal(result.retrySafe, false);
    assert.equal(result.preserved, true);
    assertNoJournal(fixture);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('uncertain adapter result remains uncertain and is not reexecuted', () => {
  const fixture = makeAstraFixture();
  try {
    const result = integrateHermesResult({
      astraDir: fixture.root,
      source: fixture.source,
      adapterResult: { ...fixture.adapterResult, status: 'UNCERTAIN', termination: 'uncertain' },
      adapterObservation: fixture.adapterObservation,
      journalPath: fixture.journalPath,
    });
    assert.equal(result.status, 'UNCERTAIN');
    assert.equal(result.reason, 'ADAPTER_NOT_OK');
    assert.equal(result.retrySafe, false);
    assert.equal(result.preserved, true);
    assertNoJournal(fixture);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});