import {afterAll,afterEach,beforeAll,beforeEach,expect,it,vi} from 'vitest';
import {Client} from 'pg';
import {readFileSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
vi.mock('server-only',()=>({}));
import {ownedProfile} from '../../src/lib/queries/profiles.server';
import {createE4Service} from '../../src/lib/capabilities/service.server';
const results:unknown[]=[];
let url:string,observer:Client,owner:string,sid:string,other:string;
const clients:Client[]=[];
async function connection(){const c=new Client(url);await c.connect();clients.push(c);return c;}
async function prepared(c:Client=observer){const id=randomUUID();await c.query(`insert into public.interpretation_operations(id,owner_auth_user_id,subject_id,purpose,recipient,model,allowed_providers,zero_data_retention,disallow_prompt_training,contract_version,authorized_payload,source_snapshot,payload_sha256,confirmation_expires_at) values($1,$2,$3,'interpretar_proposta','vercel-ai-gateway','moonshotai/kimi-k2.6',array['moonshotai'],true,true,'g5-operation-2026-11-28','{"text":"SYNTHETIC"}','{}',$4,clock_timestamp()+interval '9 minutes')`,[id,owner,sid,'a'.repeat(64)]);return id;}
async function admit(c:Client,id:string,actor=owner){
 const context=await createE4Service({verifyUser:async()=>({id:actor,email_confirmed_at:'synthetic'}),transaction:async fn=>fn(c)}).context(sid);
 expect(context.subjectId).toBe(sid);
 return (await c.query(`update public.interpretation_operations set status='admitted' where id=$1 and owner_auth_user_id=$2 and status='prepared' returning id`,[id,actor])).rowCount;
}
async function blocked(c:Client){const pid=(c as unknown as {processID:number}).processID;for(let n=0;n<100;n++){const r=await observer.query('select cardinality(pg_blocking_pids($1)) n',[pid]);if(r.rows[0].n>0)return;await new Promise(r=>setTimeout(r,10));}throw Error('Expected real PostgreSQL lock wait');}
beforeAll(async()=>{
 const cfg=JSON.parse(readFileSync('supabase/.temp/com-01/status.json','utf8'));const u=new URL(cfg.DB_URL);
 if(u.hostname!=='127.0.0.1'||u.port!=='56252'||u.pathname!=='/postgres')throw Error('Unexpected local credential source');
 u.pathname='/g5_operations_20261128';url=u.toString();observer=await connection();
 expect((await observer.query('select current_database() db')).rows[0].db).toBe('g5_operations_20261128');
},30000);
beforeEach(async()=>{
 owner=randomUUID();other=randomUUID();await observer.query('insert into auth.users(id,email) values($1,$2),($3,$4)',[owner,'g5-'+owner+'@example.invalid',other,'g5-'+other+'@example.invalid']);
 sid=(await observer.query("select public.criar_pf_com_sujeito($1,'G5 operação sintética') id",[owner])).rows[0].id;
});
afterEach(async()=>{for(const c of clients)await c.query('rollback');});
afterAll(async()=>{writeFileSync('operations/garagem30-g5-gateway-operation/physical-results.json',JSON.stringify({environment:'LOCAL scratch g5_operations_20261128 only',concurrency:'independent pg clients; pg_blocking_pids observed',inference:false,results},null,2)+'\n');for(const c of clients)await c.end();});
it('RLS/grants e snapshot imutável',async()=>{
 const id=await prepared();const c=await connection();
 for(const role of ['anon','authenticated']){await c.query('begin');await c.query('set local role '+role);await expect(c.query('select * from public.interpretation_operations')).rejects.toMatchObject({code:'42501'});await c.query('rollback');}
 await expect(observer.query(`update public.interpretation_operations set authorized_payload='{}' where id=$1`,[id])).rejects.toMatchObject({code:'23514'});
 await expect(observer.query(`update public.interpretation_operations set generation_id='early' where id=$1`,[id])).rejects.toMatchObject({code:'23514'});
 const flags=(await observer.query("select relrowsecurity,relforcerowsecurity from pg_class where oid='public.interpretation_operations'::regclass")).rows[0];expect(flags).toEqual({relrowsecurity:true,relforcerowsecurity:true});results.push({case:'rls-grants-immutable',status:'PASS'});
});
it('dois consumidores: CAS e autorização E4 no mesmo commit, com espera física',async()=>{
 const id=await prepared(),a=await connection(),b=await connection();await a.query('begin');expect(await admit(a,id)).toBe(1);
 await b.query('begin');const second=admit(b,id);await blocked(b);await a.query('commit');expect(await second).toBe(0);await b.query('commit');
 results.push({case:'one-admission-two-clients-real-lock',status:'PASS'});
});
it('RN vence a admissão: consulta E4 aguarda lock e nega após commit',async()=>{
 const id=await prepared(),r=await connection(),a=await connection();await r.query('begin');
 await r.query("update public.vinculos_publicadores set situacao='revogado',revogada_em=clock_timestamp() where sujeito_id=$1 and atual",[sid]);
 await a.query('begin');const pending=admit(a,id);const caught=pending.catch(e=>e);await blocked(a);await r.query('commit');expect((await caught).status).toBe(403);await a.query('rollback');
 expect((await observer.query('select status from public.interpretation_operations where id=$1',[id])).rows[0].status).toBe('prepared');
 // Revoked versions are not reactivated; each case receives a new synthetic PF.
 results.push({case:'revocation-first-E4-rejects-after-lock',status:'PASS'});
});
it('admissão vence RN; envio antigo permitido, nova divulgação negada',async()=>{
 const id=await prepared(),a=await connection(),r=await connection();await a.query('begin');expect(await admit(a,id)).toBe(1);
 await r.query('begin');const revocation=r.query("update public.vinculos_publicadores set situacao='revogado',revogada_em=clock_timestamp() where sujeito_id=$1 and atual",[sid]);
 await blocked(r);await a.query('commit');await revocation;await r.query('commit');
 // Simulated handoff AFTER RN is permitted only by the revised contract.
 const body=(await observer.query('select authorized_payload from public.interpretation_operations where id=$1',[id])).rows[0].authorized_payload;expect(body.text).toBe('SYNTHETIC');
 await observer.query("update public.interpretation_operations set status='completed' where id=$1 and status='admitted'",[id]);
 await a.query('begin');expect(await ownedProfile(a,owner,sid,true)).toBeNull();await a.query('rollback');
 expect((await observer.query('select disclosure_admitted_at from public.interpretation_operations where id=$1',[id])).rows[0].disclosure_admitted_at).toBeNull();
 results.push({case:'admission-first-old-send-new-disclosure-denied',status:'PASS'});
});
it('outra conta não admite; rollback não consome; operação admitida não volta a preparada',async()=>{
 const id=await prepared(),a=await connection();await a.query('begin');await expect(admit(a,id,other)).rejects.toMatchObject({status:403});await a.query('rollback');
 await a.query('begin');expect(await admit(a,id)).toBe(1);await a.query('rollback');expect((await observer.query('select status from public.interpretation_operations where id=$1',[id])).rows[0].status).toBe('prepared');
 await a.query('begin');expect(await admit(a,id)).toBe(1);await a.query('commit');await expect(observer.query("update public.interpretation_operations set status='prepared',admitted_at=null where id=$1",[id])).rejects.toMatchObject({code:'23514'});results.push({case:'actor-rollback-replay',status:'PASS'});
});
