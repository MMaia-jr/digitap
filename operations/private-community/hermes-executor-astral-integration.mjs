import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

function readJson(path) {
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function astraSlot(astraDir, source) {
  return join(astraDir, 'slots', source);
}

export function readAstraClaim(astraDir, source) {
  const slot = astraSlot(astraDir, source);
  return readJson(join(slot, 'economic-claimed.json')) ?? readJson(join(slot, 'claimed.json'));
}

export function readAstraPrepared(astraDir, source) {
  return readJson(join(astraSlot(astraDir, source), 'prepared.json'));
}

export function readAstraObservation(astraDir, source) {
  return readJson(join(astraSlot(astraDir, source), 'execution-observation.json'));
}

export function integrateHermesResult({
  astraDir,
  source,
  adapterResult,
  adapterObservation,
  journalPath,
  now = new Date().toISOString(),
}) {
  if (adapterResult?.status !== 'OK' || adapterResult.termination !== 'completed') {
    return {
      status: 'UNCERTAIN',
      reason: 'ADAPTER_NOT_OK',
      retrySafe: false,
      preserved: true,
      journalEntry: null,
    };
  }

  const claim = readAstraClaim(astraDir, source);
  if (!claim) {
    return { status: 'HOLD', reason: 'NO_ASTERA_CLAIM', retrySafe: false, preserved: true, journalEntry: null };
  }
  const prepared = readAstraPrepared(astraDir, source);
  if (!prepared) {
    return { status: 'UNCERTAIN', reason: 'CLAIM_UNPREPARED', retrySafe: false, preserved: true, journalEntry: null };
  }
  const observation = readAstraObservation(astraDir, source);
  if (!observation) {
    return { status: 'STARTED_UNCERTAIN', reason: 'OBSERVATION_MISSING', retrySafe: false, preserved: true, journalEntry: null };
  }

  if (
    adapterResult.sessionId !== observation.sessionId
    || adapterResult.provider !== observation.provider
    || adapterResult.model !== observation.model
    || adapterResult.hermesExitCode !== observation.hermesExitCode
    || adapterResult.commandFingerprint !== observation.commandFingerprint
  ) {
    return {
      status: 'RECONCILIATION_REQUIRED',
      reason: 'RESULT_PROPERTIES_MISMATCH',
      retrySafe: false,
      preserved: true,
      journalEntry: null,
    };
  }

  const inheritedSharedHome = adapterObservation?.environment?.inheritedSharedHome;
  if (inheritedSharedHome !== false || adapterObservation?.environment?.HERMES_HOME !== observation.home) {
    return {
      status: 'RECONCILIATION_REQUIRED',
      reason: 'INHERITED_ENVIRONMENT',
      retrySafe: false,
      preserved: true,
      journalEntry: null,
    };
  }

  const claimWorkKey = claim.workKey ?? prepared.workKey;
  if (claimWorkKey && adapterObservation.workKey !== claimWorkKey) {
    return {
      status: 'RECONCILIATION_REQUIRED',
      reason: 'WORK_KEY_MISMATCH',
      retrySafe: false,
      preserved: true,
      journalEntry: null,
    };
  }
  if (adapterObservation.commandFingerprint !== prepared.commandFingerprint) {
    return {
      status: 'RECONCILIATION_REQUIRED',
      reason: 'FINGERPRINT_MISMATCH',
      retrySafe: false,
      preserved: true,
      journalEntry: null,
    };
  }

  const claimId = claim.authorizationId ?? claim.claimId ?? null;
  const preparedId = prepared.operationId ?? prepared.preparedId ?? null;
  const observationId = observation.observationId ?? observation.commandFingerprint ?? null;
  const journalEntry = {
    seq: existsSync(journalPath)
      ? readFileSync(journalPath, 'utf8').trimEnd().split('\n').filter(Boolean).length + 1
      : 1,
    at: now,
    source,
    status: 'CONFIRMED',
    operationId: adapterResult.operationId,
    sessionId: adapterResult.sessionId,
    provider: adapterResult.provider,
    model: adapterResult.model,
    workKey: claimWorkKey ?? null,
    claimId,
    preparedId,
    observationId,
    adapterResultFingerprint: sha256(JSON.stringify({
      operationId: adapterResult.operationId,
      sessionId: adapterResult.sessionId,
      provider: adapterResult.provider,
      model: adapterResult.model,
      hermesExitCode: adapterResult.hermesExitCode,
      commandFingerprint: adapterResult.commandFingerprint,
    })),
  };
  appendFileSync(journalPath, `${JSON.stringify(journalEntry)}\n`, { mode: 0o600 });
  return { status: 'CONFIRMED', journalEntry, retrySafe: false, preserved: true };
}