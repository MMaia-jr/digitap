import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { basename } from 'node:path';

const id = x => typeof x === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
const need = ok => { if (!ok) throw Error('ALE_UDS_AUTHORITY_DENIED'); };

export function validateProfile(config, daily) {
  const command = [process.execPath, fileURLToPath(new URL('./run-local-codex.mjs',import.meta.url)),
    '--prepare-daily-json',config.dailyDispatchPath];
  const hermesExecutor = config.executor === 'Hermes' || config.executorKind === 'Hermes';
  const aleUdsProfile = config.executorKind === 'LocalUDS' || hermesExecutor;
  need(aleUdsProfile
    && daily.operationAuthority === 'ale-uds-v1'
    && config.clientOrigin === 'https://beta-homolog.digitap.com.br' && daily.origin === config.clientOrigin &&
    !config.clientScript && !config.python && config.prepareStdin === true &&
    basename(config.dailyDispatchPath) === 'daily-dispatch.json' &&
    daily.agent === 'declarado' && daily.purpose === 'responder' && daily.externalInferenceAuthorized === true &&
    [daily.participantId,daily.mandateId,daily.activityId,daily.projectId,daily.groupId].every(id) &&
    (!daily.expectedSourceId && !config.allowedSourceId || (daily.expectedSourceId && config.allowedSourceId && daily.expectedSourceId === config.allowedSourceId)) &&
    Number.isFinite(Date.parse(daily.consentDecidedAt)) &&
    /^[0-9a-f]{40}$/.test(daily.commit) &&
    (hermesExecutor
      ? !daily.inferenceMode && !daily.model && config.prepareStdin === true
      : JSON.stringify(command) === JSON.stringify(config.prepareCommand) &&
        daily.inferenceMode === 'llama-uds' && daily.model === 'qwen2.5-coder:3b' &&
        config.declaration?.model === 'qwen2.5-coder-3b' && config.declaration?.provider === 'llama-uds'));
}

export function authorizedClient(client,daily,executor = 'llama-uds') {
  need(executor==='llama-uds'||(typeof executor==='string'&&/^response:[a-z0-9][a-z0-9-]{0,47}$/.test(executor)));
  const grants = new Map();
  async function call(payload, source) {
    const r = await client.authority({...payload,commit:daily.commit,...(executor==='llama-uds'?{}:{executor})},source,daily.mandateId);
    need(r?.executor === executor && r.participant?.id === daily.participantId &&
      ['agent','purpose','mandateId','projectId','groupId','activityId'].every(k=>r[k]===daily[k]) &&
      Date.parse(r.expiresAt) === Date.parse(daily.expiresAt) && Date.parse(r.expiresAt)>Date.now());
    return r;
  }
  return {
    async check(receipt,attempt){
      const source=receipt.request.id;
      const hash=createHash('sha256').update(receipt.request.text).digest('hex');
      const r=await call({action:'aleCheck',attempt,hash},source);
      need(id(r.grantId)&&r.status==='CURRENT'&&r.source===source&&r.attempt===attempt);
      return r.grantId;
    },
    async list() {
      grants.clear();
      const r=await call({action:'aleList'});
      need(Array.isArray(r.tasks));
      for(const task of r.tasks){
        need(id(task.id)&&id(task.grantId)&&typeof task.reserved==='boolean'&&!grants.has(task.id));
        grants.set(task.id,task);
      }
      return r;
    },
    async reserve(receipt, attempt) {
      const source=receipt.request.id, grant=grants.get(source);
      need(id(attempt)&&grant?.reserved===false&&receipt.request.version===1);
      const hash=createHash('sha256').update(receipt.request.text).digest('hex');
      for(const [action,status] of [['aleReserve','RESERVED'],['aleCheck','CURRENT']]){
        const r=await call({action,attempt,hash},source);
        need(r.status===status&&r.source===source&&r.grantId===grant.grantId&&r.attempt===attempt);
        grant.reserved=true;
      }
    }
  };
}
