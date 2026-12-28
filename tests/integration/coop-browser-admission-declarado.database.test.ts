import { readFileSync } from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { expect, it, vi, beforeAll, afterAll } from 'vitest';
vi.mock('server-only',()=>({}));
const state=vi.hoisted(()=>({owner:'',viewer:{conta_id:'',sujeito_id:'',nome_publico:'Titular',titular_projeto:true}}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:async <T>(fn:(sql:Client)=>Promise<T>)=>{
  const db=new Client({host:process.env.DIGITAP_CODEX_FIXTURE_SOCKET,port:5432,user:'postgres',database:'digitap_codex_fixture'});
  await db.connect();await db.query('begin');
  try{const result=await fn(db);await db.query('commit');return result;}
  catch(error){await db.query('rollback');throw error;}
  finally{await db.end();}
}}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:async()=>({auth:{getUser:async()=>({data:{user:{id:state.owner,email_confirmed_at:'now'}},error:null})}})}));
vi.mock('../../src/lib/beta-admissions/admission.server',()=>({requireBetaOwner:async()=>{}}));
vi.mock('../../src/lib/discussions/service.server',()=>({access:async()=>state.viewer,permittedGroup:async()=>({id:'group'})}));
vi.mock('../../src/lib/discussions/codex-config',()=>({cooperationMcpEnabled:()=>true}));
import { requestBrowserAdmission,claimBrowserAdmission,decideBrowserAdmission,dailyBrowserOperation } from '../../src/lib/discussions/coop-browser-admission.server';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

const socket=process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixture=(name:string)=>readFileSync(new URL('../../operations/private-community/'+name,import.meta.url),'utf8');
const scope={ownerId:'',projectId:'',groupId:'',activityId:''};
let sourceCommentId:string;
let db:Client, agent:Client, human:string, operate:(blob:string,args:any,mode?:string,daily?:any)=>Promise<any>;

beforeAll(async()=>{
  if(!socket) return;
  db=new Client({host:socket,port:5432,user:'postgres',database:'digitap_codex_fixture'});
  await db.connect();
  const owner=randomUUID(),project=randomUUID(),group=randomUUID(),activity=randomUUID(),account=randomUUID(),subject=randomUUID();
  state.owner=owner;state.viewer={conta_id:account,sujeito_id:subject,nome_publico:'Titular',titular_projeto:true};
  scope.ownerId=owner;scope.projectId=project;scope.groupId=group;scope.activityId=activity;
  human=randomUUID();
  await db.query(`do $$ begin
      if not exists(select 1 from pg_roles where rolname='anon') then create role anon; end if;
      if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
      if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role; end if;
      end $$;
      create schema auth;
      create table auth.users(id uuid primary key);
      create table public.sujeitos_publicadores(id uuid primary key);
      create table public.projetos(id uuid primary key,sujeito_id uuid not null);
      create table public.vinculos_colaboracao(projeto_id uuid,status text);
      create table public.contas_acesso(id uuid primary key,auth_user_id uuid not null);
      create table public.atividades(id uuid primary key,titulo text not null,projeto_id uuid not null,
        criada_por_conta_id uuid not null,criado_por_sujeito_id uuid not null);
      create table public.contextos_memoria(registro_id uuid,projeto_id uuid);
      create table public.registros_memoria(id uuid,versao integer,publica boolean,primary key(id,versao));`);
  for (const f of ['schema-review.sql','schema-codex-review.sql','schema-coop-review.sql','schema-coop-memory-review.sql','schema-muse-regrant-review.sql','runtime-coop-role-review.sql','schema-coop-browser-admission-review.sql','schema-coop-browser-continuation-review.sql','schema-coop-browser-remembered-review.sql','schema-coop-browser-daily-review.sql','schema-coop-daily-activity-review.sql','schema-coop-activity-admission-review.sql','schema-coop-participant-review.sql']) {
    await db.query(fixture(f));
  }
  await db.query('insert into auth.users(id) values($1)',[owner]);
  await db.query('insert into public.sujeitos_publicadores(id) values($1)',[subject]);
  await db.query('insert into public.contas_acesso(id,auth_user_id) values($1,$2)',[account,owner]);
  await db.query('insert into public.projetos(id,sujeito_id) values($1,$2)',[project,subject]);
  await db.query("insert into public.comunidades_privadas(titular_id,nome) values($1,'Desenvolvimento')",[subject]);
  const community=(await db.query('select id from public.comunidades_privadas where titular_id=$1',[subject])).rows[0].id;
  await db.query("insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome) values($1,$2,$3,$4,'Desenvolvimento')",[group,community,subject,project]);
  await db.query("insert into public.atividades(id,titulo,projeto_id,criada_por_conta_id,criado_por_sujeito_id) values($1,'Cooperacao para desenvolver o DigItap',$2,$3,$4)",[activity,project,account,subject]);
  const {rows:[sourceComment]} = await db.query(
      `insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,tipo,autor_nome,autor_conta_id,autor_sujeito_id,pedido_id,texto)
      values($1,$2,$3,'comentario','Titular',$4,$5,$6,'Solicitacao autorizada na atividade')
      returning id`,
      [human,group,activity,account,subject,randomUUID()]);
  sourceCommentId=sourceComment.id;
  agent=new Client({host:socket,port:5432,user:'digitap_beta_coop',database:'digitap_codex_fixture'});
  await agent.connect();
  operate=createCodexGroupOperation(async <T>(work:(sql:Client)=>Promise<T>)=>{
    await agent!.query('begin');
    try{const result=await work(agent!);await agent!.query('commit');return result;}
    catch(error){await agent!.query('rollback');throw error;}
  },{cooperation:true,requireClientBinding:true,dailyActivity:true,reviews:()=>[]}) as any;
});
afterAll(async()=>{ await agent?.end(); await db?.end(); });

const dec=(o:any)=>({provider:o.provider,model:o.model,version:o.version,environment:o.environment});

it.runIf(Boolean(socket))('1. primeiro ingresso declarado sem vinculo anterior',async()=>{
  const secret=randomBytes(32).toString('hex');
  const pending=await requestBrowserAdmission(scope,'declarado',secret,{declaration:dec({provider:'ProviderX',model:'ModelY',version:'1.2.3',environment:'mac-local'}),purpose:'solicitar'});
  expect(pending.status).toBe('pending');
  await expect(decideBrowserAdmission(scope,pending.id,'approve','inline',1440,undefined,'new-request',true)).resolves.toEqual({status:'approved'});
  const claim=await claimBrowserAdmission(scope,secret);
  expect(claim.agent).toBe('declarado');
  const {rows:[row]}=await db.query(`select participant_id,binding_id,mandate_id,agent from digitap_beta.coop_browser_requests where id=$1`,[pending.id]);
  expect(row.participant_id).toBeTruthy(); expect(row.binding_id).toBeTruthy(); expect(row.mandate_id).toBeTruthy();
  const {rows:[b]}=await db.query(`select agente from public.vinculos_clientes_coop where id=$1`,[row.binding_id]);
  expect(b.agente).toBe('declarado');
  const {rows:[m]}=await db.query(`select agente,finalidade from public.mandatos_codex_grupo where id=$1`,[row.mandate_id]);
  expect(m.agente).toBe('declarado'); expect(['solicitar','responder','revisar']).toContain(m.finalidade);
  const token=(claim as any).rememberedSecret ?? (claim as any).token ?? secret;
  const list=await operate('Bearer '+token,{action:'list'},'operation',{sourceId:null,groupId:scope.groupId,activityId:scope.activityId,expectedMandate:row.mandate_id});
  expect(list.tasks).toBeDefined();
  expect(list.mandateId).toBe(row.mandate_id);
});

it.runIf(Boolean(socket))('2. declaracao incompleta/invalida recusada e segredo alheio recusado',async()=>{
  await expect(requestBrowserAdmission(scope,'declarado',randomBytes(32).toString('hex'),{declaration:{provider:'P'}})).rejects.toMatchObject({status:422});
  await expect(requestBrowserAdmission(scope,'declarado',randomBytes(32).toString('hex'),{declaration:dec({provider:'P',model:'M',version:'1',environment:''})})).rejects.toMatchObject({status:422});
  await expect(claimBrowserAdmission(scope,randomBytes(32).toString('hex'))).rejects.toMatchObject({status:404});
});

it.runIf(Boolean(socket))('3. duas instancias declaradas ficam distintas',async()=>{
  const a=randomBytes(32).toString('hex'),b=randomBytes(32).toString('hex');
  const pa=await requestBrowserAdmission(scope,'declarado',a,{declaration:dec({provider:'P',model:'M',version:'1',environment:'e1'})});
  const pb=await requestBrowserAdmission(scope,'declarado',b,{declaration:dec({provider:'P',model:'M',version:'1',environment:'e2'})});
  await decideBrowserAdmission(scope,pa.id,'approve','inline',1440,undefined,'new-request',true);
  await decideBrowserAdmission(scope,pb.id,'approve','inline',1440,undefined,'new-request',true);
  const ca=await claimBrowserAdmission(scope,a), cb=await claimBrowserAdmission(scope,b);
  expect(ca.agent).toBe('declarado'); expect(cb.agent).toBe('declarado');
  const {rows:[ra,rb]}=await db.query(`select participant_id,binding_id,mandate_id from digitap_beta.coop_browser_requests where id in ($1,$2) order by id`,[pa.id,pb.id]);
  expect(ra.participant_id).not.toBe(rb.participant_id);
  expect(ra.binding_id).not.toBe(rb.binding_id);
  expect(ra.mandate_id).not.toBe(rb.mandate_id);
  expect(ca).not.toEqual(cb);
});

it.runIf(Boolean(socket))('4. finalidade explicita e revogacao',async()=>{
  const secret=randomBytes(32).toString('hex');
  const p=await requestBrowserAdmission(scope,'declarado',secret,{declaration:dec({provider:'P',model:'M',version:'1',environment:'e'}),purpose:'solicitar'});
  await decideBrowserAdmission(scope,p.id,'approve','inline',1440,undefined,'new-request',true);
  const {rows:[m]}=await db.query(`select m.finalidade from public.mandatos_codex_grupo m join digitap_beta.coop_browser_requests r on r.mandate_id=m.id where r.id=$1`,[p.id]);
  expect(m.finalidade).toBe('solicitar');
  await expect(decideBrowserAdmission(scope,p.id,'revoke','inline',1440,undefined,'new-request',true)).resolves.toEqual({status:'revoked'});
  await expect(claimBrowserAdmission(scope,secret)).rejects.toMatchObject({status:404});
});

it.runIf(Boolean(socket))('5. isolamento, autoria e revogacao individual', async () => {
  const sa = randomBytes(32).toString('hex'), sb = randomBytes(32).toString('hex');
  const pa = await requestBrowserAdmission(scope,'declarado',sa,{declaration:dec({provider:'P',model:'M',version:'1',environment:'e1'}),purpose:'solicitar'});
  const pb = await requestBrowserAdmission(scope,'declarado',sb,{declaration:dec({provider:'P',model:'M',version:'1',environment:'e2'}),purpose:'solicitar'});
  const approveDaily = (id:string) => decideBrowserAdmission(scope,id,'approve','inline',1440,undefined,'new-request',true);
  await approveDaily(pa.id);
  await approveDaily(pb.id);
  const ca = await claimBrowserAdmission(scope,sa);
  const cb = await claimBrowserAdmission(scope,sb);
  expect(ca).not.toEqual(cb);
  expect(cb.rememberedSecret!).toBeTruthy();

  const {rows:[ra]} = await db.query(`select r.mandate_id, r.participant_id from digitap_beta.coop_browser_requests r where r.id=$1`,[pa.id]);
  const {rows:[rb]} = await db.query(`select r.mandate_id, r.participant_id from digitap_beta.coop_browser_requests r where r.id=$1`,[pb.id]);
  const mandateA = ra.mandate_id, mandateB = rb.mandate_id;
  const scopeA = {ownerId: scope.ownerId, projectId: scope.projectId, sourceId: pa.id, groupId: scope.groupId, activityId: scope.activityId, expectedMandate: mandateA};
  const scopeB = {ownerId: scope.ownerId, projectId: scope.projectId, sourceId: pb.id, groupId: scope.groupId, activityId: scope.activityId, expectedMandate: mandateB};

  // B contribui pela operação diária, com seu próprio mandato
  const writeB:any = await dailyBrowserOperation(scopeB, cb.rememberedSecret!, undefined,
    {action:'request', id: randomUUID(), commit: randomBytes(20).toString('hex'), text:'contribuicao B'},
    operate, mandateB);
  expect(writeB.entryId).toBeDefined();
  const entryId = writeB.entryId;
  const {rows:[written]} = await db.query(`select autor_nome, mandato_codex_id from public.comentarios_grupo_privado where id=$1`,[entryId]);
  expect(written.autor_nome).toBe('declarado');
  expect(written.mandato_codex_id).toBe(mandateB);

  // B lê e recupera a própria entrada real
  const readB:any = await dailyBrowserOperation(scopeB, cb.rememberedSecret!, entryId, {action:'read'}, operate, mandateB);
  expect(readB.request.id).toBe(entryId);
  expect(readB.request.text).toBe('contribuicao B');
  expect(readB.mandateId).toBe(mandateB);
  expect(readB.participant.id).toBe(rb.participant_id);

  // A, com seu próprio mandato, não lê/recupera a entrada real de B antes da revogação
  const readsBefore = (await db.query(`select count(*)::int n from digitap_beta.coop_daily_reads where mandate_id in ($1,$2)`,[mandateA,mandateB])).rows[0].n;
  await expect(dailyBrowserOperation(scopeA, ca.rememberedSecret!, entryId, {action:'read'}, operate, mandateA)).rejects.toMatchObject({status:404});
  const readsAfter = (await db.query(`select count(*)::int n from digitap_beta.coop_daily_reads where mandate_id in ($1,$2)`,[mandateA,mandateB])).rows[0].n;
  expect(readsAfter).toBe(readsBefore);

  // revogar A; A negado; B mantém acesso efetivo à própria entrada
  await expect(decideBrowserAdmission(scope,pa.id,'revoke','inline',1440,undefined,'new-request',true)).resolves.toEqual({status:'revoked'});
  await expect(claimBrowserAdmission(scope,sa)).rejects.toMatchObject({status:404});
  await expect(dailyBrowserOperation(scopeA, ca.rememberedSecret!, entryId, {action:'read'}, operate, mandateA)).rejects.toMatchObject({status:404});
  const readBAfter:any = await dailyBrowserOperation(scopeB, cb.rememberedSecret!, entryId, {action:'read'}, operate, mandateB);
  expect(readBAfter.request.id).toBe(entryId);
  expect(readBAfter.participant.id).toBe(rb.participant_id);
  const listB:any = await dailyBrowserOperation(scopeB, cb.rememberedSecret!, undefined, {action:'list'}, operate, mandateB);
  expect(listB.tasks.map((t:any)=>t.id)).toContain(entryId);
  expect(listB.mandateId).toBe(mandateB);
});