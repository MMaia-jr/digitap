import {randomUUID} from 'node:crypto';
import {mkdtempSync,realpathSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dispatchDailyBeta} from '../../operations/private-community/coop46-dispatch-beta.mjs';
import { journalResultSource } from '../../operations/private-community/ale-journal-source.mjs';
import {supervisorDecision} from '../../operations/private-community/coop-dd01-supervisor.mjs';
import {StateStore} from '../../operations/connect-01/ale-001/formation-state.mjs';
function fixture(t, {serverSaved=true}={}){
  const dir=mkdtempSync(join(realpathSync(tmpdir()),'ale-recovery-review-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const source=randomUUID(),participantId=randomUUID(),now=Date.now(),daily={version:1,agent:'declarado',purpose:'responder',externalInferenceAuthorized:true,participantId,mandateId:randomUUID(),activityId:randomUUID(),groupId:randomUUID(),projectId:randomUUID(),commit:'a'.repeat(40),startsAt:new Date(now-1000).toISOString(),expiresAt:new Date(now+600000).toISOString(),origin:'https://beta-homolog.digitap.com.br'};
  writeFileSync(join(dir,'daily-dispatch.json'),JSON.stringify(daily),{mode:0o600});
  const participant={id:participantId,client:daily.agent};let entry=null,reserved=false,revoked=false;
  let post=0,recover=0,confirm=0,prepareCount=0,read=0;
  const client={list:async()=>({...daily,participant,tasks:revoked?[]:[{id:source,createdAt:new Date(now).toISOString(),reserved}]}),operate:async action=>{
    if(action.action==='read'){read++;return {...daily,participant,request:{id:source,version:1,activityId:daily.activityId,text:'fixture'}};}
    if(action.action==='contribute'){post++;if(serverSaved)entry={...action,id:randomUUID(),source,activityId:daily.activityId,mandateId:daily.mandateId,author:daily.agent,participant};throw Error('TRANSPORT_UNAVAILABLE');}
    if(action.action==='recover'){recover++;return {...daily,entries:entry?[entry]:[]};}
    if(action.action==='confirm'){confirm++;return {status:'CONFIRMADA',entryId:entry.id};}
    throw Error('unexpected');
  }};
  const prepare=async()=>{prepareCount++;reserved=true;return {text:'fixture response',commit:daily.commit}};
  const step=(opts={})=>dispatchDailyBeta(dir,{client,prepare,attemptId:randomUUID(),...opts});
  const state=()=>new StateStore(join(dir,'journal')).read();
  const stats=()=>({post,recover,confirm,prepareCount,read});
  return {source,step,state,stats,daily,now,revoke:()=>{revoked=true}};
}
test('lost POST response then read-only recovery, one inference and one POST',async t=>{
  const f=fixture(t);assert.equal((await f.step()).status,'AWAITING_CONTRIBUTION_RECEIPT');
  assert.equal(supervisorDecision({now:f.now,daily:f.daily,state:{...f.state(),preparationClaims:1},budget:{remaining:1,exhausted:false},claimed:true,executorQualified:true,discoveryQualified:true}),'RECOVERY_ONLY');
  assert.equal((await f.step({recoveryOnly:true})).status,'RESULT_RECORDED');
  assert.deepEqual(f.stats(),{post:1,recover:1,confirm:1,prepareCount:1,read:1});
  assert.ok(f.state().dailyDispatch.completed[f.source]);
});
test('lost POST, no receipt: never resend or infer',async t=>{
  const f=fixture(t,{serverSaved:false});assert.equal((await f.step()).status,'AWAITING_CONTRIBUTION_RECEIPT');
  assert.equal((await f.step({recoveryOnly:true})).status,'AWAITING_CONTRIBUTION_RECEIPT');
  assert.deepEqual(f.stats(),{post:1,recover:1,confirm:0,prepareCount:1,read:1});
});
test('recovery-only without prior claim cannot select or execute',async t=>{
  const f=fixture(t);assert.equal((await f.step({recoveryOnly:true})).status,'RECOVERY_NOT_ELIGIBLE');
  assert.deepEqual(f.stats(),{post:0,recover:0,confirm:0,prepareCount:0,read:0});
});
test('tick requires an explicit source and never infers history', async () => {
  const a='11111111-1111-4111-8111-111111111111';
  const journal={dailyDispatch:{completed:{[a]:'entry-a'}}, nativeCooperation:{[a]:{claims:{contributor:{observedEntryId:'entry-a'}}}}};
  assert.equal(journalResultSource({status:'RESULT_RECORDED',source:a,contribution:'entry-a'}, journal).source,a);
  assert.throws(() => journalResultSource({status:'RESULT_RECORDED',source:a,contribution:'entry-b'}, journal), /SOURCE_DIVERGENCE/);
  assert.equal(journalResultSource({status:'RESULT_RECORDED',contribution:'entry-b'}, journal).source, undefined);
});


test('tick keeps the explicit source and never infers a historical one', async () => {
  const a='11111111-1111-4111-8111-111111111111';
  const b='55555555-5555-4555-8555-555555555555';
  const journal={dailyDispatch:{completed:{[a]:'entry-a',[b]:'entry-b'}}};
  const result=journalResultSource({status:'RESULT_RECORDED',source:b,contribution:'entry-b'}, journal);
  assert.equal(result.source,b);
  assert.throws(() => journalResultSource({status:'RESULT_RECORDED',source:a,contribution:'entry-b'}, journal), /SOURCE_DIVERGENCE/);
  assert.equal(journalResultSource({status:'RESULT_RECORDED',contribution:'entry-b'}, journal).source, undefined);
});


test('two sequential sources publish distinct FINISHED and receipts', {timeout:40000}, async () => {
  const root=mkdtempSync(join(realpathSync(tmpdir()),'dd01-two-finished-'));
  const expiresAt = new Date(Date.now()+120000).toISOString();
  const {stubProcess,origin}=await startStub(expiresAt);
  try {
    await postAdmin(origin,'/__admin/tasks',{clear:true});
    writeDaily(root,expiresAt);
    const configPath=join(root,'tick.json'), resultFile=join(root,'result.json');
    const cfg=writeTick(configPath,{dailyDispatchPath:join(root,'daily-dispatch.json'),clientOrigin:origin,workdir:join(root,'client'),resultFile,logFile:join(root,'tick.jsonl')});
    writeFileSync(configPath,JSON.stringify({...cfg,remoteObservability:true}),{mode:0o600});
    const results=[];
    for(const source of [first,second]){
      await postAdmin(origin,'/__admin/tasks',{source});
      const run=runTick(configPath);
      assert.equal(run.status,0,JSON.stringify(run));
      const result=readJson(resultFile);
      assert.equal(result.status,'RESULT_RECORDED',JSON.stringify(result));
      assert.equal(result.source,source);
      assert.ok(result.entryId);
      results.push(result);
    }
    assert.notEqual(results[0].entryId,results[1].entryId);
    const stats=await stubStats(origin);
    assert.deepEqual(stats.observations.filter(e=>e.phase==='FINISHED').map(e=>e.source),[first,second]);
    assert.deepEqual(stats.entries.map(e=>e.id),results.map(e=>e.entryId));
    assert.equal(stats.counts.contribute[first],1);
    assert.equal(stats.counts.contribute[second],1);
    const journal=new StateStore(join(root,'journal')).read();
    assert.equal(journal.dailyDispatch.active,null);
    for(const item of results) assert.equal(journal.dailyDispatch.completed[item.source],item.entryId);
    console.log(JSON.stringify({result:'TWO_SEQUENTIAL_FINISHED_PASS',results:results.map(r=>({source:r.source,entryId:r.entryId})),observations:stats.observations,counts:stats.counts}));
  } finally {stubProcess.kill();rmSync(root,{recursive:true,force:true});}
});

test('revoked source cannot recover or write via active grant list',async t=>{
  const f=fixture(t);await f.step();f.revoke();
  assert.equal((await f.step({recoveryOnly:true})).status,'TASK_NOT_ELIGIBLE');
  assert.deepEqual(f.stats(),{post:1,recover:0,confirm:0,prepareCount:1,read:1});
});
test('expired mandate rejects recovery even with a native claim',async t=>{
  const f=fixture(t);await f.step();
  assert.equal(supervisorDecision({now:Date.parse(f.daily.expiresAt),daily:f.daily,state:f.state(),budget:{remaining:0,exhausted:true},claimed:true,executorQualified:true,discoveryQualified:true}),'MANDATE_EXPIRED');
  assert.equal((await f.step({recoveryOnly:true,now:()=>Date.parse(f.daily.expiresAt)})).status,'WINDOW_CLOSED');
});

