import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID,createHash} from 'node:crypto';
import {createSupabaseVerifier} from './supabase-verifier.ts';
import {postgresPorts} from './postgres-ports.ts';
import {requiredScope} from '../gpt-daily-connection.ts';
const policy={issuer:'https://fixture.invalid/auth/v1',audience:'https://fixture.invalid/api/beta/codex',clientId:randomUUID()};
const claims={iss:policy.issuer,aud:policy.audience,client_id:policy.clientId,role:'authenticated',
  is_anonymous:false,sub:randomUUID(),session_id:randomUUID(),exp:Math.floor(Date.now()/1000)+3600,digitap_daily_list:true};
const header='Bearer aa.bb.cc';
const sdk=(patch={},user=claims.sub,error=null)=>({auth:{
  getClaims:async token=>{assert.equal(token,'aa.bb.cc');return {data:{claims:{...claims,...patch}},error}},
  getUser:async token=>{assert.equal(token,'aa.bb.cc');return {data:{user:{id:user}},error:null}}
}});
test('verified Supabase claims and validated Auth user',async()=>{
 const c=await createSupabaseVerifier(sdk(),policy)(header);
 assert.equal(c.subject,claims.sub); assert.equal(c.sessionId,claims.session_id);assert.deepEqual(c.scopes,[requiredScope]);
});
for (const [name,patch] of [
 ['ordinary user token',{client_id:undefined}],['different client',{client_id:randomUUID()}],
 ['wrong resource',{aud:'authenticated'}],['wrong issuer',{iss:'https://other.invalid/auth/v1'}],
 ['no signed permission',{digitap_daily_list:undefined,user_metadata:{digitap_daily_list:true}}],
 ['anonymous',{is_anonymous:true}],['expired',{exp:1}],['missing session',{session_id:undefined}]
])test(name,async()=>assert.equal(await createSupabaseVerifier(sdk(patch),policy)(header),null));
test('failed signature check or user mismatch',async()=>{
 assert.equal(await createSupabaseVerifier(sdk({},claims.sub,Error('signature')),policy)(header),null);
 assert.equal(await createSupabaseVerifier(sdk({},randomUUID()),policy)(header),null);
});
test('database adapter: actual SQL call, capability separated from cookie, one transaction',async()=>{
 const c=await createSupabaseVerifier(sdk(),policy)(header);
 const calls=[];let transactions=0;
 const pin={mandateId:randomUUID()};
 const db=async fn=>{transactions++;return fn({query:async(text,values)=>{
   calls.push({text,values});return {rows:[{result:values[0]==='origin'?{...pin,active:true}:values[0]==='bind'?{associated:true}:pin}]};
 }})};
 const ports=postgresPorts(db,async()=>c,'a'.repeat(64));
 await assert.rejects(ports.transaction(async()=>null));
 await ports.verifyAuthorization(header);
 await ports.transaction(async tx=>{
   assert.ok(await tx.proveOrigin('b'.repeat(64)));
   await tx.insertExact({identity:c,pin});
   await tx.find(c);await tx.current(pin);await tx.list(pin);
 });
 assert.equal(transactions,1);
 assert.deepEqual(calls.map(x=>x.values[0]),['origin','bind','find','current','list']);
 assert.equal(calls[0].values[4],createHash('sha256').update('b'.repeat(64)).digest('hex'));
 assert.ok(calls.every(x=>x.values[1]===calls[0].values[1] && x.values[1]!=='b'.repeat(64)));
 assert.ok(calls.every(x=>!JSON.stringify(x).includes('aa.bb.cc')));
});
test('rotated token same session has stable proof; different session changes proof',async()=>{
 const c=await createSupabaseVerifier(sdk(),policy)(header);
 const caps=[];
 const db=async fn=>fn({query:async(_,v)=>{caps.push(v[1]);return {rows:[{result:null}]}}});
 for(const identity of [c,{...c,expiresAt:new Date(Date.now()+7200000).toISOString()},{...c,sessionId:randomUUID()}]){
   const p=postgresPorts(db,async()=>identity,'c'.repeat(64));
   await p.verifyAuthorization(header);await p.transaction(tx=>tx.find(identity));
 }
 assert.equal(caps[0],caps[1]);assert.notEqual(caps[0],caps[2]);
});
test('null database response fails closed for list and association',async()=>{
 const c=await createSupabaseVerifier(sdk(),policy)(header);
 const p=postgresPorts(async fn=>fn({query:async()=>({rows:[{result:null}]})}),async()=>c,'d'.repeat(64));
 await p.verifyAuthorization(header);
 await assert.rejects(p.transaction(tx=>tx.list({})));
 await assert.rejects(p.transaction(tx=>tx.insertExact({identity:c,pin:{}})));
});
