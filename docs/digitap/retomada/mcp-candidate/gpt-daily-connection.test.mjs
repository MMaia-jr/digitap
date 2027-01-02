import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import {createGptDailyConnection, requiredScope, dailyMcpOptions} from './gpt-daily-connection.ts';

function fixture() {
  const now=Date.parse('2027-01-01T12:00:00Z');
  const policy={issuer:'https://issuer.invalid',audience:'digitap',clientId:'fixture-client',
    projectId:randomUUID(),groupId:randomUUID(),activityId:randomUUID(),purpose:'solicitar'};
  const grant={...policy, bindingId:randomUUID(),requestId:randomUUID(),participantId:randomUUID(),
    mandateId:randomUUID(),agent:'GPT',expiresAt:'2027-01-01T13:00:00Z',active:true};
  const identity={issuer:policy.issuer,subject:'fixture-gpt',audience:policy.audience,clientId:policy.clientId,sessionId:randomUUID(),
    expiresAt:'2027-01-01T12:30:00Z',scopes:[requiredScope]};
  const cookie='a'.repeat(64);
  let stored=null, writes=0, lists=0, current={...grant}, listed=null;
  const tokens=new Map([['Bearer good',identity]]);
  const tx={
    async proveOrigin(proof){return proof===cookie?current:null},
    async find(id){return stored?.identity.subject===id.subject?stored:null},
    async insertExact(a){assert.equal(stored,null);stored=a;writes++},
    async current(){return current},
    async list(pin){lists++;return listed??{agent:pin.agent,purpose:pin.purpose,projectId:pin.projectId,groupId:pin.groupId,
      activityId:pin.activityId,mandateId:pin.mandateId,expiresAt:pin.expiresAt,participant:{id:pin.participantId},tasks:[{id:'sample'}]}}
  };
  const api=createGptDailyConnection({verifyAuthorization:async h=>tokens.get(h)??null,
    transaction:async fn=>fn(tx)},policy,()=>now);
  return {api,grant,identity,tokens,cookie,counts:()=>({writes,lists}),change:patch=>current={...current,...patch},response:r=>listed=r,
    associate:()=>api.associate('Bearer good',cookie,grant.mandateId)};
}

test('same mandate, idempotent association, then list',async()=>{
  const f=fixture(); await f.associate(); await f.associate();
  const r=await f.api.list('Bearer good'); assert.equal(r.mandateId,f.grant.mandateId);
  assert.equal(r.participant.id,f.grant.participantId);assert.deepEqual(f.counts(),{writes:1,lists:1});
});
test('no original proof',async()=>{const f=fixture();await assert.rejects(f.api.associate('Bearer good','b'.repeat(64),f.grant.mandateId));assert.equal(f.counts().writes,0)});
test('no association',async()=>{const f=fixture();await assert.rejects(f.api.list('Bearer good'));assert.equal(f.counts().lists,0)});
test('another subject',async()=>{const f=fixture();await f.associate();f.tokens.set('Bearer other',{...f.identity,subject:'other'});await assert.rejects(f.api.list('Bearer other'));assert.equal(f.counts().lists,0)});
for(const [name,patch] of [
  ['revoked',{active:false}],['expired',{expiresAt:'2027-01-01T11:59:59Z'}],
  ['rotated mandate',{mandateId:randomUUID()}],['other activity',{activityId:randomUUID()}],
  ['other purpose',{purpose:'cooperar'}],['other participant',{participantId:randomUUID()}]
]) test(name,async()=>{const f=fixture();await f.associate();f.change(patch);await assert.rejects(f.api.list('Bearer good'));assert.equal(f.counts().lists,0)});
for(const [name,patch] of [
  ['wrong issuer',{issuer:'https://other.invalid'}],['wrong audience',{audience:'other'}],
  ['wrong client',{clientId:'other'}],['different session',{sessionId:randomUUID()}],['missing scope',{scopes:[]}],['expired token',{expiresAt:'2027-01-01T11:00:00Z'}]
]) test(name,async()=>{const f=fixture();await f.associate();f.tokens.set('Bearer good',{...f.identity,...patch});await assert.rejects(f.api.list('Bearer good'));assert.equal(f.counts().lists,0)});
test('response scope mismatch does not expose result',async()=>{const f=fixture();await f.associate();f.response({tasks:[{private:true}]});await assert.rejects(f.api.list('Bearer good'))});
test('no association replacement on mandate rotation',async()=>{const f=fixture();await f.associate();const next=randomUUID();f.change({mandateId:next});await assert.rejects(f.api.associate('Bearer good',f.cookie,next));assert.equal(f.counts().writes,1)});

test('MCP options authorize without list; list only; no contribution or pairing',async()=>{
  const f=fixture();await f.associate();const options=dailyMcpOptions('https://beta.example.invalid',f.api);
  const info=await options.authorize('Bearer good');assert.equal(info.mandateId,f.grant.mandateId);
  assert.equal(f.counts().lists,0);
  for(const operation of [{action:'contribute'},{action:'associate'},{action:'list',cookie:'fake'}]) {
    await assert.rejects(options.operate('Bearer good',operation));
  }
  assert.equal(f.counts().lists,0);
  const data=await options.operate('Bearer good',{action:'list'});
  assert.equal(data.mandateId,info.mandateId);
  f.change({active:false});
  await assert.rejects(options.operate('Bearer good',{action:'list'}));
  assert.equal(f.counts().lists,1);
});
