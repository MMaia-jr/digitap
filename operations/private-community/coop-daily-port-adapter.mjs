import { spawnSync } from 'node:child_process';
import { lstatSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { nativeWakeReader } from '../connect-01/ale-001/cooperation-native.mjs';

const DEFAULT_CLIENT = fileURLToPath(new URL('./coop-daily-http-client.py', import.meta.url));

function privateDirectory(path) {
  mkdirSync(path, { recursive: true, mode: 0o700 });
  const stat = lstatSync(path);
  if (!stat.isDirectory() || stat.uid !== process.getuid() || (stat.mode & 0o077) !== 0) {
    throw Error('PRIVATE_DIR_REQUIRED');
  }
}

/**
 * Adapts the proven Python daily client to the Astra dispatcher port:
 * client.list()/client.operate(action, source, mandate) over the real CLI,
 * private config/cookies/state, no secrets in argv and no model inference.
 */
export function createHermesClient({
  clientOrigin,
  agent = 'declarado',
  declaration,
  purpose = 'responder',
  workdir,
  clientScript = DEFAULT_CLIENT,
  python = 'python3',
  deadlineSeconds = 3600,
}) {
  privateDirectory(workdir);
  const cookies = join(workdir, 'cookies.txt');
  const state = join(workdir, 'state.json');

  function run(payload, mandateId, source, existingSessionOnly = false, timeoutMs = 20000) {
    const runConfigPath = join(workdir, `config-${randomUUID()}.json`);
    const config = {
      origin: clientOrigin,
      agent,
      declaration: agent === 'declarado' ? declaration : undefined,
      purpose,
      expectedPurpose: purpose,
      cookies,
      state,
      deadlineEpoch: Math.floor(Date.now() / 1000) + deadlineSeconds,
      payload,
      ...(existingSessionOnly ? { existingSessionOnly: true } : {}),
    };
    if (mandateId) config.mandateId = mandateId;
    if (source) config.source = source;
    writeFileSync(runConfigPath, JSON.stringify(config), { mode: 0o600 });
    try {
      const result = spawnSync(python, [clientScript, runConfigPath], { encoding: 'utf8', timeout: timeoutMs, maxBuffer: payload.action === 'pngFetch' ? 2 * 1024 * 1024 : 1024 * 1024 });
      if (result.error) throw Error('TRANSPORT_UNAVAILABLE');
      if (result.status !== 0) {
        let out = null;
        try { out = JSON.parse(result.stdout); } catch { throw Error('CLIENT_OUTPUT_INVALID'); }
        if (out?.status !== 'BLOCKED') throw Error('CLIENT_OUTPUT_INVALID');
        if (out.reason === 'ADMISSION_DENIED' || out.reason === 'ADMISSION_REVOKED') throw Error('AUTHORITY_DENIED');
        throw Error(out.reason || 'CLIENT_BLOCKED');
      }
      try { return JSON.parse(result.stdout); } catch { throw Error('CLIENT_OUTPUT_INVALID'); }
    } finally {
      rmSync(runConfigPath, { force: true });
    }
  }

  function confirm(result) {
    if (result?.status !== 'CONFIRMADA' || typeof result.receipt !== 'string') {
      throw Error(result?.reason || 'CLIENT_OUTPUT_INVALID');
    }
    return result;
  }

  return {
    // Reuse this client's remembered identity; this port cannot originate
    // admission or a mutation, even when local custody is absent.
    wakeReceiptReader({ mandateId, recipient }) {
      return nativeWakeReader({ observer: { agent, mandateId }, recipient,
        recover: (source, pinnedMandate) => run({ action: 'recover' }, pinnedMandate, source, true) });
    },
    // No new admission. A bounded report is a claim by the authenticated
    // client, not independent process evidence and not execution authority.
    reportObservation({attempt,sequence,phase},source,mandate) {
      return run({action:'aleReport',attempt,sequence,phase},mandate,source,false,3000);
    },
    observeSource(source,mandate) {
      return run({action:'aleObserve'},mandate,source,true);
    },
    async authority(payload, source, mandate) {
      if (!['aleList','aleReserve','aleCheck','pngList','pngReserve','pngFetch','pngFinish','pngRecover'].includes(payload.action)) throw Error('ACTION_DENIED');
      return run(payload, mandate, source);
    },
    async fetchPng({ source, attempt, baseCommit, sha256 }, mandate) {
      const result = run({ action: 'pngFetch', attempt, baseCommit, sha256 }, mandate, source);
      if (result.status !== 'CURRENT' || result.source !== source || result.attempt !== attempt ||
          result.baseCommit !== baseCommit || result.sha256 !== sha256 ||
          typeof result.png !== 'string' || result.png.length > 1048576)
        throw Error('PNG_ATTACHMENT_SCOPE');
      const bytes = Buffer.from(result.png, 'base64');
      if (bytes.length < 46 || bytes.length > 786432 ||
          createHash('sha256').update(bytes).digest('hex') !== sha256)
        throw Error('CODER_PNG_INTEGRITY');
      return { bytes, requesterId: result.requesterId };
    },
    async list() {
      const out = run({ action: 'list' });
      if (out?.status !== 'LISTED') throw Error(out?.reason || 'CLIENT_OUTPUT_INVALID');
      return out;
    },
    async operate(action, source, mandate) {
      const kind = action?.action;
      if (kind === 'read') return run({ action: 'read' }, mandate, source);
      if (kind === 'contribute') {
        const out = run({ action: 'contribute', request: action.request,
          text: action.text, commit: action.commit,
          ...(action.aleAttempt ? {aleAttempt:action.aleAttempt} : {}),
          ...(action.aleExecutor ? {aleExecutor:action.aleExecutor} : {}) }, mandate, source);
        // The Python client returns an ID observed from POST or a prior confirm.
        // Its CONFIRMADA label is not the ALE's final confirmation: ALE journals
        // this observed ID before its own read-only confirm/reconciliation.
        const observed = out?.status === 'SENT' ? out.entryId :
          out?.status === 'CONFIRMADA' && ['server-response', 'local-completed-state']
            .includes(out.origin) ? out.receipt : null;
        if (typeof observed !== 'string' ||
            !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(observed)) {
          throw Error('OBSERVATION_BEFORE_CONFIRM_REQUIRED');
        }
        return { entryId: observed, repeated: out.repeated === true ||
          out.origin === 'local-completed-state' };
      }
      if (kind === 'confirm') {
        try {
          const out = confirm(run({ action: 'confirm', request: action.request,
            text: action.text, commit: action.commit }, mandate, source));
          return { status: 'CONFIRMADA', entryId: out.receipt };
        } catch (error) {
          const status = /^CONFIRM_(AUSENTE|DIVERGENTE|INDETERMINADA)$/.exec(error?.message)?.[1];
          if (status) return { status };
          throw error;
        }
      }
      if (kind === 'recover') {
        const out = run({ action: 'recover' }, mandate, source);
        if (out?.status === 'RECOVER_DENIED' || out?.provenance !== 'SERVER_AGENT' || out?.accepted !== true) {
          return {
            status: 'PROVENANCE_DENIED',
            reason: out?.reason || 'PROVENANCE_DENIED',
            provenance: out?.provenance || 'INVALID',
            accepted: false,
            agent: out?.agent ?? null,
            serverAgent: out?.serverAgent ?? null,
            configAgent: out?.configAgent ?? null,
            mandateId: out?.mandateId ?? null,
            entries: out?.entries ?? null,
            responseCount: out?.responseCount ?? null,
          };
        }
        return {
          status: 'RECOVERED', agent: out.agent, mandateId: out.mandateId,
          entries: out.entries, provenance: out.provenance, accepted: out.accepted,
          configAgent: out.configAgent, agentMatchesConfig: out.agentMatchesConfig,
          serverAgent: out.serverAgent,
        };
      }
      throw Error('ACTION_DENIED');
    },
  };
}

