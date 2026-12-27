/** One bounded tick of the historical vigia → ALE → Codex dispatch contract. */
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { StateStore } from '../connect-01/ale-001/formation-state.mjs';
import { advanceNativeCooperation, nativeCooperationPort } from '../connect-01/ale-001/cooperation-native.mjs';
import { runLocalCodex } from './run-local-codex.mjs';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const need = (valid, code) => { if (!valid) throw Error(code); };
const origin = 'https://beta-homolog.digitap.com.br';

function privateConfig(dir) {
  need(isAbsolute(dir), 'PRIVATE_DIR');
  const base = lstatSync(dir);
  need(base.isDirectory() && base.uid === process.getuid() && !(base.mode & 0o077), 'PRIVATE_DIR');
  const path = join(dir, 'connect.json');
  const file = lstatSync(path);
  need(file.isFile() && file.uid === process.getuid() && !(file.mode & 0o077) && file.size <= 16384,
    'PRIVATE_FILE');
  const config = JSON.parse(readFileSync(path, 'utf8'));
  const start = Date.parse(config.startsAt), end = Date.parse(config.expiresAt);
  need(config.scope === 'private-connect-beta' && config.endpoint === origin + '/api/beta/codex' &&
    config.approvedOrigin === origin && [config.requestId, config.activityId, config.projectId,
      config.groupId, config.mandateId].every(id => typeof id === 'string' && uuid.test(id)) &&
    typeof config.token === 'string' && /^[a-f0-9]{64}$/.test(config.token) &&
    typeof config.commit === 'string' && /^[a-f0-9]{40}$/.test(config.commit) &&
    ['issuer', 'subject'].every(key => typeof config[key] === 'string' &&
      config[key].length > 0 && config[key].length <= 255) &&
    Number.isSafeInteger(start) && Number.isSafeInteger(end) && end > start && end - start <= 3600000 &&
    config.externalInferenceAuthorized === true && config.protectionBypass === undefined &&
    config.discoverRequest !== true, 'DISPATCH_SCOPE');
  return { config, start, end };
}

/** The vigia calls this once per tick. The Journal claim blocks duplicate model starts. */
export async function dispatchBeta(dir, { transport = fetch, execute, now = Date.now } = {}) {
  const { config, start, end } = privateConfig(dir);
  const journal = join(dir, 'journal');
  if (!existsSync(join(journal, '00000001.json')) &&
      ['claimed.json', 'contribution.json', 'receipt.json'].some(file => existsSync(join(dir, file)))) {
    throw Error('STALE_RUNNER_SLOT');
  }
  const scope = {
    request: config.requestId, activity: config.activityId, project: config.projectId,
    group: config.groupId, startsAt: start, expiresAt: end,
    contributor: { agent: 'Codex', issuer: config.issuer, subject: config.subject,
      mandateId: config.mandateId },
  };
  const deliver = async intent => {
    const receipt = execute
      ? await runLocalCodex(dir, execute)
      : await runLocalCodex(dir);
    if (!receipt) return null;
    return { ...intent, entryId: receipt.entryId };
  };
  const port = nativeCooperationPort({ origin, participant: scope.contributor,
    credential: async () => config.token,
    start: deliver,
    lookup: async intent => {
      // The runner writes claimed.json before inference. A crash before that claim is safe to resume;
      // a claimed but unpersisted model turn must never be invoked a second time.
      if (existsSync(join(dir, 'claimed.json')) &&
          !existsSync(join(dir, 'contribution.json')) && !existsSync(join(dir, 'receipt.json'))) return null;
      return deliver(intent);
    },
    transport,
  });
  const store = new StateStore(journal);
  return advanceNativeCooperation(store, scope, { contributor: port }, now);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  dispatchBeta(process.argv[2]).then(result => {
    console.log(JSON.stringify(result));
  }).catch(error => {
    console.error(/^[A-Z0-9_]+$/.test(error.message) ? error.message : 'DISPATCH_BLOCKED_OR_UNCERTAIN');
    process.exitCode = 1;
  });
}
