import {afterAll,beforeAll,beforeEach,expect,it,vi} from 'vitest';
import {Pool} from 'pg';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
vi.mock('server-only',()=>({}));
import {createInterpretationOperations} from '../../src/lib/proposals/operations.server';
import type {Transaction} from '../../src/lib/database.server';
let pool:Pool,owner:string,sid:string,other:string;
const sessions=new Map<string,string>();
const empty=()=>({estado:'revisao_humana_pendente' as const,verificacao:'nao_verificada' as const,dados:{sujeitos:[],projetos:[],atividades:[],capacidades:[],relacoes:[],fontes:[],informacoes_nao_verificadas:[]}});
const transaction:Transaction=async fn=>{const c=await pool.connect();try{await c.query('begin');const r=await fn(c);await c.query('commit');return r;}catch(e){await c.query('rollback');throw e;}finally{c.release();}};
const make=(interpret=vi.fn(async()=>empty()),policy=()=>true)=>({interpret,service:createInterpretationOperations({transaction,interpret,policy,requestSession:async actor=>sessions.get(actor)??''})});
beforeAll(()=>{const cfg=JSON.parse(readFileSync('supabase/.temp/com-01/status.json','utf8'));const u=new URL(cfg.DB_URL);if(u.hostname!=='127.0.0.1'||u.port!=='56252')throw Error('Local guard');u.pathname='/g5_operations_20261128';pool=new Pool({connectionString:u.toString(),max:4});});
beforeEach(async()=>{owner=randomUUID();other=randomUUID();await pool.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now()),($3,$4,now())',[owner,owner+'@example.invalid',other,other+'@example.invalid']);for(const id of [owner,other]){const session=randomUUID();sessions.set(id,session);await pool.query('insert into auth.sessions(id,user_id,created_at,updated_at) values($1,$2,now(),now())',[session,id]);}sid=(await pool.query("select public.criar_pf_com_sujeito($1,'G5 service synthetic') id",[owner])).rows[0].id;});
afterAll(async()=>{await pool.end();});
it('prepara snapshot revisável e duas instâncias não consomem a mesma autorização',async()=>{
 const a=make(),b=make();const p=await a.service.prepare(owner,'Minha oficina sintética',sid);
 expect(p.payload.text).toBe('Minha oficina sintética');expect(p.recipient).toBe('Vercel AI Gateway → Moonshot AI');
 const results=await Promise.allSettled([a.service.run(owner,p.id,p.digest),b.service.run(owner,p.id,p.digest)]);
 expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(a.interpret.mock.calls.length+b.interpret.mock.calls.length).toBe(1);
 expect((await pool.query('select status from public.interpretation_operations where id=$1',[p.id])).rows[0].status).toBe('disclosure_admitted');
});
it('outra conta, digest diferente e contexto editado não são admitidos',async()=>{
 const {service,interpret}=make();const p=await service.prepare(owner,'Uma oficina',sid);
 await expect(service.run(other,p.id,p.digest)).rejects.toMatchObject({status:404});
 await expect(service.run(owner,p.id,'0'.repeat(64))).rejects.toMatchObject({status:409});
 await pool.query("insert into public.capacidades(sujeito_id,criado_por_conta_id,descricao,categoria,condicoes) select $1,id,'Capacidade alterada sintética','cultura','' from public.contas_acesso where auth_user_id=$2",[sid,owner]);
 await expect(service.run(owner,p.id,p.digest)).rejects.toMatchObject({status:409});expect(interpret).not.toHaveBeenCalled();
});
it('RN antes de A impede envio; RN durante interpretação nega divulgação',async()=>{
 const before=make(),p=await before.service.prepare(owner,'Antes',sid);await pool.query("update public.vinculos_publicadores set situacao='revogado',revogada_em=clock_timestamp() where sujeito_id=$1 and atual",[sid]);
 await expect(before.service.run(owner,p.id,p.digest)).rejects.toMatchObject({status:403});expect(before.interpret).not.toHaveBeenCalled();
});
it('admitida pode processar após RN, mas não recebe nova autorização de divulgação',async()=>{
 const interpret=vi.fn(async()=>{await pool.query("update public.vinculos_publicadores set situacao='revogado',revogada_em=clock_timestamp() where sujeito_id=$1 and atual",[sid]);return empty();});
 const {service}=make(interpret),p=await service.prepare(owner,'Durante',sid);
 await expect(service.run(owner,p.id,p.digest)).rejects.toMatchObject({status:403});expect(interpret).toHaveBeenCalledOnce();
 expect((await pool.query('select disclosure_admitted_at from public.interpretation_operations where id=$1',[p.id])).rows[0].disclosure_admitted_at).toBeNull();
});
it('política desconhecida bloqueia; cancelamento não permite reuso',async()=>{
 await expect(make(undefined,()=>false).service.prepare(owner,'Sem garantia',sid)).rejects.toMatchObject({status:503});
 const {service,interpret}=make(),p=await service.prepare(owner,'Cancelar',sid);await service.cancel(owner,p.id);
 await expect(service.run(owner,p.id,p.digest)).rejects.toMatchObject({status:409});expect(interpret).not.toHaveBeenCalled();
});
it('recibo persiste em outra instância; outra conta não lê; logout impede nova divulgação',async()=>{
 const a=make(),p=await a.service.prepare(owner,'Recibo',sid);await a.service.run(owner,p.id,p.digest);
 expect((await make().service.read(owner,p.id)).status).toBe('disclosure_admitted');
 await expect(make().service.read(other,p.id)).rejects.toMatchObject({status:404});
 const b=make(),pending=await b.service.prepare(owner,'Sessão encerrada',sid);await pool.query('delete from auth.sessions where id=$1',[sessions.get(owner)]);
 await expect(b.service.run(owner,pending.id,pending.digest)).rejects.toMatchObject({status:403});expect(b.interpret).not.toHaveBeenCalled();
});
it('política expirada enquanto aguarda lock impede admissão e envio',async()=>{
 let allowed=true;const c=make(undefined,()=>allowed),p=await c.service.prepare(owner,'Política expira',sid),lock=await pool.connect();
 await lock.query('begin');await lock.query('select id from public.interpretation_operations where id=$1 for update',[p.id]);
 const pending=c.service.run(owner,p.id,p.digest);const caught=pending.catch(e=>e);
 try{
   let observed=false;for(let n=0;n<100;n++){const r=await pool.query("select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and pid<>pg_backend_pid()");if(r.rowCount){observed=true;break;}await new Promise(r=>setTimeout(r,10));}
   expect(observed).toBe(true);allowed=false;await lock.query('commit');expect((await caught).status).toBe(503);expect(c.interpret).not.toHaveBeenCalled();
 }finally{await lock.query('rollback');lock.release();}
});
it('modelo divergente bloqueia antes da admissão',async()=>{
 vi.stubEnv('AI_GATEWAY_MODEL','moonshotai/kimi-k2.5');try{await expect(make().service.prepare(owner,'Outro modelo',sid)).rejects.toMatchObject({status:503});}finally{vi.unstubAllEnvs();}
});
it('não expõe metadados internos de autorização na confirmação',async()=>{
 const p=await make().service.prepare(owner,'Confirmação legível',sid);
 expect(JSON.stringify(p)).not.toMatch(/sessionId|escopos|holderContext|owner_auth_user_id/);
});
it('encerramento da sessão durante processamento impede nova divulgação',async()=>{
 const interpret=vi.fn(async()=>{await pool.query('delete from auth.sessions where id=$1',[sessions.get(owner)]);return empty();});
 const c=make(interpret),p=await c.service.prepare(owner,'Encerrar sessão durante processamento',sid);
 await expect(c.service.run(owner,p.id,p.digest)).rejects.toMatchObject({status:403});expect(interpret).toHaveBeenCalledOnce();
 expect((await pool.query('select disclosure_admitted_at from public.interpretation_operations where id=$1',[p.id])).rows[0].disclosure_admitted_at).toBeNull();
});
it('autorização de divulgação e RN concorrentes são ordenadas por locks reais',async()=>{
 const c=make(),p=await c.service.prepare(owner,'Divulgação concorrente',sid);await c.service.admit(owner,p.id,p.digest);
 await pool.query("update public.interpretation_operations set status='completed' where id=$1",[p.id]);
 let reached!:()=>void,release!:()=>void;const point=new Promise<void>(r=>{reached=r;}),resume=new Promise<void>(r=>{release=r;});
 const paused:Transaction=async fn=>{const client=await pool.connect();try{await client.query('begin');const value=await fn(client);reached();await resume;await client.query('commit');return value;}catch(e){await client.query('rollback');throw e;}finally{client.release();}};
 const d=createInterpretationOperations({transaction:paused,policy:()=>true,requestSession:async actor=>sessions.get(actor)??''});
 const pending=d.disclose(owner,p.id);await point;const revoker=await pool.connect();
 try{
   await revoker.query('begin');const update=revoker.query("update public.vinculos_publicadores set situacao='revogado',revogada_em=clock_timestamp() where sujeito_id=$1 and atual",[sid]);
   let observed=false;for(let n=0;n<100;n++){const r=await pool.query("select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and pid<>pg_backend_pid()");if(r.rowCount){observed=true;break;}await new Promise(r=>setTimeout(r,10));}
   expect(observed).toBe(true);release();await pending;await update;await revoker.query('commit');
   expect((await pool.query('select status from public.interpretation_operations where id=$1',[p.id])).rows[0].status).toBe('disclosure_admitted');
 }finally{release();await revoker.query('rollback');revoker.release();}
});
