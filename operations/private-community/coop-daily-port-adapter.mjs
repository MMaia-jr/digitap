import { spawnSync } from 'node:child_process';
import { lstatSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DEFAULT_CLIENT = 'operations/private-community/coop-daily-http-client.py';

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
  const configPath = join(workdir, 'config.json');

  function run(payload, mandateId, source) {
    const config = {
      origin: clientOrigin,
      agent,
      declaration: agent === 'declarado' ? declaration : undefined,
      purpose,
      cookies,
      state,
      deadlineEpoch: Math.floor(Date.now() / 1000) + deadlineSeconds,
      payload,
    };
    if (mandateId) config.mandateId = mandateId;
    if (source) config.source = source;
    writeFileSync(configPath, JSON.stringify(config), { mode: 0o600 });
    const result = spawnSync(python, [clientScript, configPath], { encoding: 'utf8', timeout: 20000 });
    if (result.error) throw Error('TRANSPORT_UNAVAILABLE');
    if (result.status !== 0) {
      let out = null;
      try { out = JSON.parse(result.stdout); } catch { throw Error('CLIENT_OUTPUT_INVALID'); }
      if (out?.status !== 'BLOCKED') throw Error('CLIENT_OUTPUT_INVALID');
      if (out.reason === 'ADMISSION_DENIED' || out.reason === 'ADMISSION_REVOKED') throw Error('AUTHORITY_DENIED');
      throw Error(out.reason || 'CLIENT_BLOCKED');
    }
    try { return JSON.parse(result.stdout); } catch { throw Error('CLIENT_OUTPUT_INVALID'); }
  }

  function confirm(result) {
    if (result?.status !== 'CONFIRMADA' || typeof result.receipt !== 'string') {
      throw Error(result?.reason || 'CLIENT_OUTPUT_INVALID');
    }
    return result;
  }

  return {
    async list() {
      const out = run({ action: 'list' });
      if (out?.status !== 'LISTED') throw Error(out?.reason || 'CLIENT_OUTPUT_INVALID');
      return out;
    },
    async operate(action, source, mandate) {
      const kind = action?.action;
      if (kind === 'read') return run({ action: 'read', source }, mandate, source);
      if (kind === 'contribute') {
        const out = confirm(run({ action: 'contribute', source, request: action.request,
          text: action.text, commit: action.commit }, mandate, source));
        return { entryId: out.receipt, repeated: false };
      }
      if (kind === 'confirm') {
        let out;
        try {
          out = run({ action: 'confirm', source, request: action.request,
            text: action.text, commit: action.commit }, mandate, source);
        } catch (error) {
          const reason = String(error?.message || '');
          if (reason.startsWith('CONFIRM_')) {
            const status = reason.slice('CONFIRM_'.length);
            if (['AUSENTE', 'INDETERMINADA', 'DIVERGENTE'].includes(status)) return { status };
          }
          throw error;
        }
        return { status: 'CONFIRMADA', entryId: out.receipt };
      }
      if (kind === 'recover') {
        const out = run({ action: 'recover', source }, mandate, source);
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