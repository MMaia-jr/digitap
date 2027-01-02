import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {mkdtempSync,rmSync,writeFileSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {localResponse,answerCommand} from '../../src/lib/discussions/ale-response.ts';
import {validateProfile,authorizedClient} from '../../operations/private-community/ale-uds.mjs';
import {dispatchDailyBeta} from '../../operations/private-community/coop46-dispatch-beta.mjs';
import {superviseCycle} from '../../operations/private-community/coop-dd01-supervisor.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex');
function fixture(t){
  const dir=realpathSync(mkdtempSync(join(tmpdir(),'ale-')));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const daily={version:1,agent:'declarado',purpose:'responder',externalInferenceAuthorized:true,
    participantId:randomUUID(),mandateId:randomUUID(),activityId:randomUUID(),groupId:randomUUID(),
    projectId:randomUUID(),commit:'a'.repeat(40),startsAt:new Date(Date.now()-1000).toISOString(),
    consentDecidedAt:new Date(Date.now()-1000).toISOString(),expiresAt:new Date(Date.now()+600000).toISOString(),
    model:'qwen2.5-coder:3b',origin:'https://beta-homolog.digitap.com.br',operationAuthority:'ale-uds-v1',inferenceMode:'llama-uds'};
  const path=join(dir,'daily-dispatch.json');
  writeFileSync(path,JSON.stringify(daily),{mode:0o600});
  const config={dailyDispatchPath:path,clientOrigin:daily.origin,prepareStdin:true,executorKind:'LocalUDS',
    declaration:{model:'qwen2.5-coder-3b',provider:'llama-uds'},prepareCommand:[process.execPath,
      fileURLToPath(new URL('../../operations/private-community/run-local-codex.mjs',import.meta.url)),
      '--prepare-daily-json',path]};
  const participant={id:daily.participantId,client:daily.agent};
  const sources=['first','second','unapproved'].map((text,i)=>({text,id:randomUUID(),created:new Date(Date.now()-100+i)}));
  const rows=sources.slice(0,2).map(s=>({source_id:s.id,id:randomUUID(),source_sha:hash(s.text),attempt_id:null,executor:'llama-uds'}));
  const db={async query(sql,args){
    if(sql.includes('pg_advisory'))return {};
    if(sql.includes('source_sha,executor'))return {rows:rows.filter(r=>!r.revoked&&r.executor===args[3])};
    const row=rows.find(r=>r.source_id===args[3]&&r.source_sha===args[4]&&r.executor===args[6]&&!r.revoked);
    if(!row)return {rows:[]};
    if(sql.startsWith('update')){
      assert.match(sql,/attempt_id is null/);
      if(row.attempt_id)return {rows:[]};
      row.attempt_id=args[5];
    }
    return {rows:row.attempt_id===args[5]?[row]:[]};
  }};
  const client=authorizedClient({async authority(payload,source){
    const cmd=answerCommand(payload);
    const r=await localResponse(db,{...daily,id:daily.mandateId,participant},
      sources.filter(s=>!source||s.id===source),cmd,hash);
    if(!r)return null;
    const out={...daily,...r,participant:r.participant??participant};
    for (const key of ['agent','purpose','mandateId','projectId','groupId','activityId','participantId','expiresAt','executor']) {
      if(out[key]===undefined)out[key]=key==='executor'?'llama-uds':daily[key];
    }
    return out;
  }},daily);
  const receipt=s=>({...daily,participant,request:{...s,version:1,activityId:daily.activityId,
    participant:{id:randomUUID(),client:'declarado'}}});
  return {dir,daily,config,sources,rows,client,receipt};
}
test('two authorized requests progress through the actual dispatcher and Journal, once each',async t=>{
  const {dir,daily,sources,client,receipt}=fixture(t);
  const entries=new Map();
  client.operate=async(action,source)=>{
    const r=receipt(sources.find(s=>s.id===source));
    if(action.action==='read')return r;
    if(action.action==='contribute'){
      assert.ok(!entries.has(source));
      entries.set(source,{...action,id:randomUUID(),source,participant:r.participant,author:daily.agent,
        activityId:daily.activityId,mandateId:daily.mandateId});
      return {entryId:entries.get(source).id};
    }
    if(action.action==='recover')return {...daily,entries:entries.has(source)?[entries.get(source)]:[]};
    if(action.action==='confirm')return {status:'CONFIRMADA',entryId:entries.get(source).id};
    assert.fail();
  };
  const prepare=async r=>{
    await client.reserve(r,randomUUID());
    return {text:'fixture '+r.request.text,commit:daily.commit};
  };
  for(const source of sources.slice(0,2)){
    const selected=await dispatchDailyBeta(dir,{client,prepare,discoverOnly:true});
    assert.equal(selected.source,source.id);
    const r=await dispatchDailyBeta(dir,{client,prepare,attemptId:randomUUID()});
    assert.equal(r.status,'RESULT_RECORDED',JSON.stringify(r));
  }
  assert.equal((await dispatchDailyBeta(dir,{client,prepare,discoverOnly:true})).status,'NO_ELIGIBLE_TASK');
  assert.equal(entries.size,2);
});
test('reject changed text, duplicate attempts, and revoked grants',async t=>{
  const {client,receipt,sources,rows}=fixture(t);
  await client.list();
  const r=receipt(sources[0]),attempt=randomUUID();
  await assert.rejects(client.reserve(receipt({...sources[0],text:'other'}),attempt));
  await client.reserve(r,attempt);
  await client.list();
  await assert.rejects(client.reserve(r,randomUUID()));
  rows[0].revoked=true;
  await assert.rejects(client.check(r,attempt));
  assert.equal((await client.list()).tasks.length,1);
});
test('withdrawn selection releases the next source before effects',async t=>{
  const {dir,client,rows,sources}=fixture(t);
  client.operate=async()=>assert.fail();
  const step=()=>dispatchDailyBeta(dir,{client,prepare:async()=>assert.fail(),discoverOnly:true});
  assert.equal((await step()).source,sources[0].id);
  rows[0].revoked=true;
  assert.equal((await step()).status,'SELECTION_WITHDRAWN');
  assert.equal((await step()).source,sources[1].id);
  assert.equal(superviseCycle('',()=> 'DORMANT_UNCERTAIN'),'DORMANT_UNCERTAIN');
});
test('no alternative command, shared model route, or implicit grant',t=>{
  const {config,daily}=fixture(t);
  validateProfile(config,daily);
  assert.throws(()=>validateProfile({...config,prepareCommand:['hermes']},daily));
  assert.throws(()=>validateProfile(config,{...daily,inferenceMode:'ollama-direct'}));
  assert.throws(()=>validateProfile(config,{...daily,operationAuthority:undefined}));
  assert.equal(answerCommand({action:'aleList',commit:daily.commit,executor:'shell'}),null);
});
