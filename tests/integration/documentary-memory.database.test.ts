import {afterAll,beforeAll,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {Client} from 'pg';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import {createMemoryService} from '../../src/lib/memory/service.server';
import {createE4Service} from '../../src/lib/capabilities/service.server';
import {publicInitiative} from '../../src/lib/queries/initiatives.server';
import {createPublicMemory} from '../../src/lib/memory/read.server';
import {closeDatabasePool} from '../../src/lib/database.server';
vi.mock('server-only',()=>({}));
let db:Client,admin:SupabaseClient,a:string,b:string,sa:string,sb:string,pa:string,pb:string;
const users:string[]=[],entries:string[]=[];
const draft={title:'Experiência sintética de formação',text:'Exercício local de memória com autoria e data aproximada.',kind:'experiencia',qualification:'Autorrelato sintético',start:'2013',end:'2015',precision:'anos aproximados',sources:[{title:'Fonte sintética autorizada',author:'Pessoa fictícia',nature:'autorrelato',date:null,url:null,license:null,pages:null}],limits:'Sem certificação ou verificação externa.',public:false,projectIds:[]};
const service=(user:string,confirmed=true)=>createMemoryService({actor:async()=>({id:user,email_confirmed_at:confirmed?'2026-11-27':null})});
beforeAll(async()=>{
 const local=JSON.parse(readFileSync('/private/tmp/digitap-memory-local-status.json','utf8')),url=new URL(local.DB_URL);
 if(local.API_URL!=='http://127.0.0.1:56151'||url.hostname!=='127.0.0.1'||url.port!=='56152')throw Error('Somente stack local autorizada');
 process.env.SUPABASE_DB_URL=local.DB_URL;db=new Client(local.DB_URL);await db.connect();admin=createClient(local.API_URL,local.SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 async function person(){const created=await admin.auth.admin.createUser({email:'memoria-'+randomUUID()+'@example.invalid',password:randomUUID()+'Aa1!',email_confirm:true});if(created.error)throw created.error;const u=created.data.user!.id;users.push(u);const pf=await admin.rpc('criar_pf_com_sujeito',{p_auth_user_id:u,p_nome_publico:'Curador sintético'});if(pf.error)throw pf.error;return [u,pf.data];}
 [a,sa]=await person();[b,sb]=await person();
 pa=(await db.query("insert into public.projetos(sujeito_id,titulo,ano) values($1,'Acervo pessoal sintético',2026) returning id",[sa])).rows[0].id;
 pb=(await db.query("insert into public.projetos(sujeito_id,titulo,ano) values($1,'Acervo de outra presença sintética',2026) returning id",[sb])).rows[0].id;
},30000);
afterAll(async()=>{
 await closeDatabasePool();if(db){
  await db.query('begin');try{
   await db.query('delete from public.contextos_memoria where registro_id=any($1::uuid[])',[entries]);
   await db.query('delete from public.registros_memoria where id=any($1::uuid[])',[entries]);
   await db.query('delete from public.capacidades where sujeito_id=any($1::uuid[])',[[sa,sb].filter(Boolean)]);
   await db.query('delete from public.projetos where id=any($1::uuid[])',[[pa,pb].filter(Boolean)]);
   const subjects=[sa,sb].filter(Boolean);await db.query('delete from public.vinculos_publicadores where sujeito_id=any($1::uuid[])',[subjects]);await db.query('delete from public.pessoas_fisicas where sujeito_id=any($1::uuid[])',[subjects]);await db.query('delete from public.sujeitos_publicadores where id=any($1::uuid[])',[subjects]);await db.query('delete from public.contas_acesso where auth_user_id=any($1::uuid[])',[users]);await db.query('commit');
  }catch(e){await db.query('rollback');throw e;}finally{await db.end();}
 }for(const id of users)await admin.auth.admin.deleteUser(id);
},30000);
async function create(publica=false){const result=await service(a).save({subjectId:sa,expectedVersion:0,requestId:randomUUID(),content:{...draft,public:publica,projectIds:[pa]}});entries.push(result.id);return result;}
it('não cadastra por presença alheia nem permite publicar sem confirmação',async()=>{
 await expect(service(b).save({subjectId:sa,expectedVersion:0,requestId:randomUUID(),content:draft})).rejects.toMatchObject({status:404});
 await expect(service(a,false).own(sa)).rejects.toMatchObject({status:401});
});
it('privado persiste, titular recupera, visitante e outra conta não recebem',async()=>{
 const r=await create();expect((await service(a).own(sa)).some(x=>x.id===r.id)).toBe(true);
 await expect(service(b).history(r.id)).rejects.toMatchObject({status:404});await expect(createPublicMemory().get(r.id)).rejects.toMatchObject({status:404});
});
it('publicação e retirada afetam todas projeções; correção preserva versões privadas',async()=>{
 const r=await create(true);expect((await createPublicMemory().list({projectId:pa})).some(x=>x.id===r.id)).toBe(true);
 await service(a).save({id:r.id,subjectId:sa,expectedVersion:1,requestId:randomUUID(),content:{...draft,public:false,projectIds:[pa],text:'Correção sintética privada. O texto anterior continua no histórico autorizado.'}});
 await expect(createPublicMemory().get(r.id)).rejects.toMatchObject({status:404});expect((await createPublicMemory().list({projectId:pa})).some(x=>x.id===r.id)).toBe(false);
 const history=await service(a).history(r.id);expect(history.map(x=>x.version)).toEqual([2,1]);expect(history[1].text).toBe(draft.text);
});
it('iniciativa documental é pública apenas enquanto tem memória pública vigente',async()=>{
 const r=await create(true);expect((await publicInitiative(pa)).memories.some(x=>x.id===r.id)).toBe(true);
 await service(a).save({id:r.id,subjectId:sa,expectedVersion:1,requestId:randomUUID(),content:{...draft,projectIds:[pa]}});
 // Another independent public memory may remain, but this withdrawn record must disappear.
 const visible=await createPublicMemory().list({projectId:pa});
 if(visible.length)expect((await publicInitiative(pa)).memories.some(x=>x.id===r.id)).toBe(false);
 else await expect(publicInitiative(pa)).rejects.toMatchObject({status:404});
});
it('repetição concorrente do mesmo pedido não duplica',async()=>{
 const args={subjectId:sa,expectedVersion:0,requestId:randomUUID(),content:{...draft,projectIds:[pa]}};
 const [x,y]=await Promise.all([service(a).save(args),service(a).save(args)]);entries.push(x.id);expect(x.id).toBe(y.id);expect([x.repeated,y.repeated].sort()).toEqual([false,true]);
 expect((await db.query('select count(*)::int n from public.registros_memoria where pedido_id=$1',[args.requestId])).rows[0].n).toBe(1);
});
it('duas revisões da mesma versão não reescrevem uma à outra',async()=>{
 const r=await create();const results=await Promise.allSettled(['Primeira','Segunda'].map(word=>service(a).save({id:r.id,subjectId:sa,expectedVersion:1,requestId:randomUUID(),content:{...draft,text:word+' revisão sintética da experiência anterior.',projectIds:[pa]}})));
 expect(results.filter(x=>x.status==='fulfilled')).toHaveLength(1);expect((results.find(x=>x.status==='rejected') as PromiseRejectedResult).reason.status).toBe(409);
});
it('contexto não cria acesso, colaboração ou representação de outro curador',async()=>{
 await expect(service(a).save({subjectId:sa,expectedVersion:0,requestId:randomUUID(),content:{...draft,projectIds:[pb]}})).rejects.toMatchObject({status:403});
});
it('FK impede contexto cruzado mesmo em escrita privilegiada',async()=>{
 const r=await create();await expect(db.query('insert into public.contextos_memoria values($1,1,$2,$3)',[r.id,sa,pb])).rejects.toMatchObject({code:'23503'});
});
it('RLS forçada e grants limitados, sem leitura direta pública ou escrita do cliente',async()=>{
 const flags=(await db.query("select relname,relrowsecurity,relforcerowsecurity from pg_class where oid in ('public.registros_memoria'::regclass,'public.contextos_memoria'::regclass)")).rows;
 expect(flags).toHaveLength(2);expect(flags.every(x=>x.relrowsecurity&&x.relforcerowsecurity)).toBe(true);
 for(const table of ['registros_memoria','contextos_memoria'])for(const role of ['anon','authenticated'])expect((await db.query('select has_table_privilege($1,$2,$3) allowed',[role,'public.'+table,'SELECT'])).rows[0].allowed).toBe(false);
 for(const verb of ['UPDATE','DELETE'])expect((await db.query("select has_table_privilege('service_role','public.registros_memoria',$1) allowed",[verb])).rows[0].allowed).toBe(false);
});
it('pedido idempotente não pode ser transplantado a outro registro',async()=>{
 const req=randomUUID(),first=await service(a).save({subjectId:sa,expectedVersion:0,requestId:req,content:draft});entries.push(first.id);
 const other=await create();await expect(service(a).save({id:other.id,subjectId:sa,expectedVersion:0,requestId:req,content:draft})).rejects.toMatchObject({status:409});
});
it('conteúdo alterado fora do contrato não entra na projeção pública',async()=>{
 const r=await create(true);await db.query("update public.registros_memoria set texto='Texto alterado fora do contrato e sem hash correspondente.' where id=$1",[r.id]);
 await expect(createPublicMemory().get(r.id)).rejects.toMatchObject({status:404});
});
it('capacidade pública usa a memória vigente como elegibilidade, sem certificação automática',async()=>{
 const r=await create(true);const e4=createE4Service({verifyUser:async()=>({id:a,email_confirmed_at:'2026-11-27'})});
 const c=await e4.createCapability({subjectId:sa,description:'Capacidade declarada para organizar um acervo.',category:'gestao'});
 await e4.updateCapability({id:c.id,expectedVersion:1,description:'Capacidade declarada para organizar um acervo.',category:'gestao',visibility:'publica'});
 expect((await e4.publicCapabilities(sa)).some(x=>x.id===c.id)).toBe(true);
 const all=await service(a).own(sa);
 for(const current of all.filter(x=>x.public))await service(a).save({id:current.id,subjectId:sa,expectedVersion:current.version,requestId:randomUUID(),content:{...draft,projectIds:current.projectIds}});
 expect(await e4.publicCapabilities(sa)).toEqual([]);
 expect((await service(a).history(r.id))[0].public).toBe(false);
});
it('uma nova versão não pode trocar o sujeito autor nem por SQL privilegiado',async()=>{
 const r=await create();const row=(await db.query('select conta_id from public.contas_acesso c join public.vinculos_publicadores v on v.conta_id=c.id where c.auth_user_id=$1 limit 1',[b])).rows[0];
 await expect(db.query(`insert into public.registros_memoria(id,versao,sujeito_id,conta_id,pedido_id,titulo,texto,natureza,qualificacao,precisao,fontes,conteudo_sha256)
 select id,2,$2,$3,$4,titulo,texto,natureza,qualificacao,precisao,fontes,conteudo_sha256 from public.registros_memoria where id=$1 and versao=1`,[r.id,sb,row.conta_id,randomUUID()])).rejects.toMatchObject({code:'23503'});
});
it('presença institucional exige publicação e suspensão bloqueia até rascunhos',async()=>{
 const u=randomUUID();users.push(u);await db.query("insert into auth.users(id,email) values($1,$2)",[u,'memory-org-'+u+'@example.invalid']);
 let org:string|undefined,sid:string|undefined;
 try{
 org=(await db.query('select public.criar_organizacao_com_sujeito($1,$2,null) id',[u,'Instituição sintética memória'])).rows[0].id;
 await db.query("update public.organizacoes set estado_validacao='validada' where id=$1",[org]);
 sid=(await db.query('select id from public.sujeitos_publicadores where organizacao_legada_id=$1',[org])).rows[0].id;
 await db.query("update public.vinculos_publicadores set atual=false where sujeito_id=$1",[sid]);
 await db.query(`insert into public.vinculos_publicadores(id,versao,atual,sujeito_id,conta_id,papel_vinculo,escopos,situacao,origem,ativada_em)
 select id,versao+1,true,sujeito_id,conta_id,papel_vinculo,array['editar','ler_privado']::text[],'ativo',origem,clock_timestamp() from public.vinculos_publicadores where sujeito_id=$1 order by versao desc limit 1`,[sid]);
 const r=await service(u).save({subjectId:sid!,expectedVersion:0,requestId:randomUUID(),content:draft});entries.push(r.id);
 await expect(service(u).save({id:r.id,subjectId:sid!,expectedVersion:1,requestId:randomUUID(),content:{...draft,public:true}})).rejects.toMatchObject({status:403});
 await expect(service(b).own(sid!)).rejects.toMatchObject({status:404});
 await db.query("update public.organizacoes set estado_validacao='suspensa' where id=$1",[org]);
 await expect(service(u).own(sid!)).rejects.toMatchObject({status:404});
 await expect(service(u).save({id:r.id,subjectId:sid!,expectedVersion:1,requestId:randomUUID(),content:draft})).rejects.toMatchObject({status:404});
 }finally{
 await db.query('delete from public.registros_memoria where sujeito_id=$1',[sid??null]);
 await db.query('delete from public.vinculos_publicadores where sujeito_id=$1',[sid??null]);
 await db.query('delete from public.sujeitos_publicadores where id=$1',[sid??null]);
 await db.query('delete from public.contas_acesso where auth_user_id=$1',[u]);
 await db.query('delete from public.organizacoes where id=$1',[org??null]);
 }
});
it('revogação do vínculo impede nova revisão sem apagar memória histórica',async()=>{
 const r=await create(true);await db.query("update public.vinculos_publicadores set situacao='revogado',revogada_em=clock_timestamp(),atualizada_em=clock_timestamp() where sujeito_id=$1",[sa]);
 await expect(service(a).save({id:r.id,subjectId:sa,expectedVersion:1,requestId:randomUUID(),content:draft})).rejects.toMatchObject({status:404});expect((await createPublicMemory().get(r.id)).text).toBe(draft.text);
});
