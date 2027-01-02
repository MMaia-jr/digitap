import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {observationCommand,dailyObservation} from '../../src/lib/discussions/ale-observation.ts';
const scope={id:randomUUID(),group_id:randomUUID(),activity_id:randomUUID(),purpose:'responder',participant:{id:randomUUID()}};
const source=randomUUID(),attempt=randomUUID();
const cmd=(sequence=1,phase='RECEIVED')=>({action:'aleReport',attempt,sequence,phase});
function db({read=true,prior=null,rows=[]}={}){
 const calls=[];
 return {calls,query:async(sql,args)=>{
   calls.push({sql,args});
   if(sql.includes('coop_daily_reads'))return {rowCount:read?1:0};
   if(sql.includes('pg_advisory'))return {rows:[]};
   if(sql.includes('select attempt_id'))return {rows:prior?[prior]:[]};
   if(sql.includes('insert into'))return {rowCount:1};
   if(sql.includes('select participant_id'))return {rows};
   throw Error('unexpected query');
 }};
}
test('strict observation payload cannot assert authority, identity, date or result',()=>{
 assert.deepEqual(observationCommand(cmd()),cmd());
 for(const extra of [{participantId:randomUUID()},{reportedAt:new Date().toISOString()},{result:'PASS'},{sequence:65},{phase:'RUNNING'}])
   assert.equal(observationCommand({...cmd(),...extra}),null);
 assert.deepEqual(observationCommand({action:'aleObserve'}),{action:'aleObserve'});
});
test('report uses authenticated current mandate and source; no read receipt means no write',async()=>{
 const missing=db({read:false});
 assert.equal(await dailyObservation(missing,scope,source,cmd()),null);
 assert.equal(missing.calls.length,1);
 const accepted=db();
 assert.deepEqual(await dailyObservation(accepted,scope,source,cmd()),{status:'REPORTED',repeated:false});
 assert.deepEqual(accepted.calls.at(-1).args,[scope.id,scope.participant.id,scope.group_id,scope.activity_id,source,attempt,1,'RECEIVED']);
});
test('replay does not refresh presence; conflicting, backward or active replacement denied',async()=>{
 const prior={attempt_id:attempt,sequence:2,phase:'PREPARATION_REQUESTED',fresh:true};
 const replay=db({prior});
 assert.deepEqual(await dailyObservation(replay,scope,source,cmd(2,'PREPARATION_REQUESTED')),{status:'REPORTED',repeated:true});
 assert.ok(!replay.calls.some(c=>c.sql.includes('insert into')));
 for(const next of [cmd(1),cmd(3,'RECEIVED'),{...cmd(),attempt:randomUUID()}]){
   const port=db({prior});
   assert.equal(await dailyObservation(port,scope,source,next),null);
 }
});
test('observer is read-only and output means reported, not execution authority',async()=>{
 const port=db({rows:[{participantId:scope.participant.id,attemptId:attempt,phase:'PREPARED',freshness:'RECENT'}]});
 const result=await dailyObservation(port,scope,source,{action:'aleObserve'});
 assert.equal(result.provenance,'AUTHENTICATED_CLIENT_REPORTED');
 assert.equal(port.calls.length,1);
 assert.deepEqual(port.calls[0].args,[scope.group_id,scope.activity_id,source]);
});
