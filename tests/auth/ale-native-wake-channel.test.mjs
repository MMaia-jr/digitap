import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { StateStore, digest } from '../../operations/connect-01/ale-001/formation-state.mjs';
import { nativeWakeReader, nativeWakeResult } from '../../operations/connect-01/ale-001/cooperation-native.mjs';
import { reserveWakeSignal, confirmWakeSignal, readWakeSignal, reconcileNativeWake }
  from '../../operations/private-community/coop-dd01-supervisor.mjs';
import { createHermesClient } from '../../operations/private-community/coop-daily-port-adapter.mjs';
import { dispatchDailyBeta } from '../../operations/private-community/coop46-dispatch-beta.mjs';

function fixture(t) {
  const dir=mkdtempSync(join(process.env.HOME, '.hermes/cache/scratch/dd01-native-wake-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const store=new StateStore(dir);
  const scope={activityId:randomUUID(),sourceId:randomUUID(),recipientId:randomUUID(),
    receiptId:randomUUID(),intent:'review',generation:1};
  const {key}=reserveWakeSignal(store,scope);
  confirmWakeSignal(store,key,123);
  const signal={...scope,signalKey:key,commentId:123};
  const observer={agent:'Muse/TxAI',mandateId:randomUUID()};
  const recipient={agent:'declarado',mandateId:randomUUID(),participantId:scope.recipientId};
  const receipt={agent:recipient.agent,mandateId:recipient.mandateId,activityId:scope.activityId,
    participant:{id:recipient.participantId,client:recipient.agent},request:{id:scope.sourceId}};
  const intent={source:scope.sourceId,mandateId:recipient.mandateId};
  const attemptId=randomUUID();
  const delivery={text:'Resultado útil original.',commit:'a'.repeat(40)};
  const result=nativeWakeResult(delivery,signal,receipt,intent,attemptId);
  const entry={id:randomUUID(),source:scope.sourceId,activityId:scope.activityId,
    mandateId:recipient.mandateId,author:recipient.agent,participant:receipt.participant,
    purpose:'responder',...result};
  const pair={status:'RECOVERED',accepted:true,provenance:'SERVER_AGENT',
    serverAgent:observer.agent,agent:observer.agent,mandateId:observer.mandateId,entries:[entry]};
  return {dir,store,key,signal,observer,recipient,receipt,intent,attemptId,delivery,entry,pair};
}

test('authenticated native recover can reconcile exact recipient result without a second contribution',async t=>{
  const f=fixture(t);
  const calls=[];
  const client={wakeReceiptReader({mandateId,recipient}){
    assert.equal(mandateId,f.observer.mandateId);
    return nativeWakeReader({observer:f.observer,recipient,recover:async(...args)=>{
      calls.push(args);return f.pair;
    }});
  }};
  assert.equal(await reconcileNativeWake(f.store,f.key,client,f.observer.mandateId,f.recipient),'RECEIVED');
  assert.deepEqual(calls,[[f.signal.sourceId,f.observer.mandateId]]);
  assert.equal(readWakeSignal(f.store,f.key).recipientReceipt.attemptId,f.attemptId);
  assert.ok(f.entry.text.startsWith(f.delivery.text+'\n\n'));
  assert.equal(f.store.read().inFlight,null);
  assert.deepEqual(f.store.read().attempts,[]);
});

test('native wake channel refuses mismatched identity and never promotes a plain result to signal ACK',async t=>{
  const f=fixture(t);
  const read=pair=>nativeWakeReader({observer:f.observer,recipient:f.recipient,recover:async()=>pair})(f.signal);
  for(const mutation of [{accepted:false},{mandateId:randomUUID()},{serverAgent:'GPT'}])
    await assert.rejects(read({...f.pair,...mutation}),/WAKE_READER_AUTHORITY/);
  for(const mutation of [{source:randomUUID()},{activityId:randomUUID()},
    {participant:{id:randomUUID(),client:f.recipient.agent}},{mandateId:randomUUID()},
    {text:f.delivery.text}])
    assert.equal(await read({...f.pair,entries:[{...f.entry,...mutation}]}),null);
  await assert.rejects(read({...f.pair,entries:[f.entry,{...f.entry,id:randomUUID()}]}),/WAKE_RESULT_AMBIGUOUS/);
  const changed=f.entry.text.replace('"generation":1','"generation":2');
  await assert.rejects(read({...f.pair,entries:[{...f.entry,text:changed}]}),/WAKE_RESULT_INVALID/);
  assert.throws(()=>nativeWakeResult(f.delivery,f.signal,{...f.receipt,participant:{
    id:randomUUID(),client:f.recipient.agent}},f.intent,f.attemptId),/WAKE_RECIPIENT_SCOPE/);
  assert.equal(readWakeSignal(f.store,f.key).status,'PUBLISHED');
});

test('real Python client read-only port refuses missing originating custody before admission',async t=>{
  const f=fixture(t);
  const dir=join(f.dir,'client');
  const client=createHermesClient({clientOrigin:'https://beta-homolog.digitap.com.br',
    agent:f.observer.agent,purpose:'solicitar',workdir:dir});
  await assert.rejects(reconcileNativeWake(f.store,f.key,client,f.observer.mandateId,f.recipient),
    /SESSION_UNAVAILABLE/);
  assert.equal(readWakeSignal(f.store,f.key).status,'PUBLISHED');
});

test('strict Python recover checks server mandate rather than copying local config',()=>{
  const script=`
import importlib.util, uuid
spec=importlib.util.spec_from_file_location('daily','operations/private-community/coop-daily-http-client.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
mandate=str(uuid.uuid4())
class Client:
    def call(self,*args):
        return 200, {'result': {'agent':'Muse/TxAI','mandateId':str(uuid.uuid4()),'entries':[]}}
try:
    m.recover_result(Client(),str(uuid.uuid4()),'Muse/TxAI',mandate,strict=True)
except m.Blocked as e:
    assert e.reason=='MANDATE_CHANGED'
else:
    raise AssertionError('wrong mandate accepted')
`;
  const run=spawnSync('python3',['-c',script],{encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
});

test('existing dispatch publishes one useful result with correlation and recovers it through the same pipe',async t=>{
  const f=fixture(t);
  const dir=join(f.dir,'dispatch');mkdirSync(dir,{mode:0o700});
  const now=Date.now(), startsAt=new Date(now-1000).toISOString(), expiresAt=new Date(now+60000).toISOString();
  const projectId=randomUUID(),groupId=randomUUID();
  const config={version:1,origin:'https://beta-homolog.digitap.com.br',activityId:f.signal.activityId,
    projectId,groupId,mandateId:f.recipient.mandateId,participantId:f.recipient.participantId,
    agent:f.recipient.agent,purpose:'responder',commit:f.delivery.commit,
    externalInferenceAuthorized:true,startsAt,expiresAt,expectedSourceId:f.signal.sourceId,wakeSignal:f.signal};
  writeFileSync(join(dir,'daily-dispatch.json'),JSON.stringify(config),{mode:0o600});
  const fullReceipt={...f.receipt,projectId,groupId,request:{id:f.signal.sourceId,version:1,
    activityId:f.signal.activityId,text:'Demanda sintética'}};
  const entryId=randomUUID();let entry, writes=0, preparations=0;
  const client={async list(){return {...fullReceipt,purpose:'responder',expiresAt,
    tasks:[{id:f.signal.sourceId,createdAt:startsAt}]};},async operate(action,source,mandate){
    assert.equal(source,f.signal.sourceId);assert.equal(mandate,f.recipient.mandateId);
    if(action.action==='read')return fullReceipt;
    if(action.action==='contribute'){
      writes++;
      entry={...f.entry,id:entryId,text:action.text,commit:action.commit};
      return {entryId};
    }
    if(action.action==='recover')return {mandateId:mandate,agent:f.recipient.agent,entries:entry?[entry]:[]};
    if(action.action==='confirm')return {status:'CONFIRMADA',entryId};
    throw Error('unexpected action');
  }};
  const result=await dispatchDailyBeta(dir,{client,attemptId:f.attemptId,now:()=>now,
    prepare:async()=>{preparations++;return f.delivery;}});
  assert.equal(result.status,'RESULT_RECORDED');
  assert.equal(writes,1);assert.equal(preparations,1);
  const reader=nativeWakeReader({observer:f.observer,recipient:f.recipient,
    recover:async()=>({...f.pair,entries:[entry]})});
  assert.equal((await reader(f.signal)).attemptId,f.attemptId);
  assert.equal((await dispatchDailyBeta(dir,{client,attemptId:randomUUID(),now:()=>now,
    prepare:async()=>{preparations++;return f.delivery;}})).status,'NO_ELIGIBLE_TASK');
  assert.equal(writes,1);assert.equal(preparations,1);
});


test('historical plain contributions do not make a unique marked receipt ambiguous',async t=>{
  const f=fixture(t);
  const prior={...f.entry,id:randomUUID(),text:f.delivery.text};
  const reader=entries=>nativeWakeReader({observer:f.observer,recipient:f.recipient,
    recover:async()=>({...f.pair,entries})})(f.signal);
  assert.equal((await reader([prior,f.entry])).attemptId,f.attemptId);
  assert.equal(await reader([prior]),null);
  await assert.rejects(reader([prior,f.entry,{...f.entry,id:randomUUID()}]),/WAKE_RESULT_AMBIGUOUS/);
});


test('wake result timestamp is captured after preparation',async t=>{
  const f=fixture(t);
  const dir=join(f.dir,'dispatch');mkdirSync(dir,{mode:0o700});
  let now=Date.now(); const startsAt=new Date(now-1000).toISOString(), expiresAt=new Date(now+60000).toISOString();
  const projectId=randomUUID(),groupId=randomUUID();
  const config={version:1,origin:'https://beta-homolog.digitap.com.br',activityId:f.signal.activityId,
    projectId,groupId,mandateId:f.recipient.mandateId,participantId:f.recipient.participantId,
    agent:f.recipient.agent,purpose:'responder',commit:f.delivery.commit,
    externalInferenceAuthorized:true,startsAt,expiresAt,expectedSourceId:f.signal.sourceId,wakeSignal:f.signal};
  writeFileSync(join(dir,'daily-dispatch.json'),JSON.stringify(config),{mode:0o600});
  const fullReceipt={...f.receipt,projectId,groupId,request:{id:f.signal.sourceId,version:1,
    activityId:f.signal.activityId,text:'Demanda sintética'}};
  const entryId=randomUUID();let entry, writes=0, preparations=0;
  const client={async list(){return {...fullReceipt,purpose:'responder',expiresAt,
    tasks:[{id:f.signal.sourceId,createdAt:startsAt}]};},async operate(action,source,mandate){
    assert.equal(source,f.signal.sourceId);assert.equal(mandate,f.recipient.mandateId);
    if(action.action==='read')return fullReceipt;
    if(action.action==='contribute'){
      writes++;
      entry={...f.entry,id:entryId,text:action.text,commit:action.commit};
      return {entryId};
    }
    if(action.action==='recover')return {mandateId:mandate,agent:f.recipient.agent,entries:entry?[entry]:[]};
    if(action.action==='confirm')return {status:'CONFIRMADA',entryId};
    throw Error('unexpected action');
  }};
  const result=await dispatchDailyBeta(dir,{client,attemptId:f.attemptId,now:()=>now,
    prepare:async()=>{preparations++;now+=2000;return f.delivery;}});
  assert.equal(result.status,'RESULT_RECORDED');
  assert.equal(writes,1);assert.equal(preparations,1);
  const reader=nativeWakeReader({observer:f.observer,recipient:f.recipient,
    recover:async()=>({...f.pair,entries:[entry]})});
  const proof=await reader(f.signal);
  assert.equal(proof.attemptId,f.attemptId);
  assert.equal(proof.observedAt,new Date(now).toISOString());
  assert.equal((await dispatchDailyBeta(dir,{client,attemptId:randomUUID(),now:()=>now,
    prepare:async()=>{preparations++;return f.delivery;}})).status,'NO_ELIGIBLE_TASK');
  assert.equal(writes,1);assert.equal(preparations,1);
});
