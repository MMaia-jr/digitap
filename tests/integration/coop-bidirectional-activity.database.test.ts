import { readFileSync } from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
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
import { requestBrowserAdmission,claimBrowserAdmission,decideBrowserAdmission,
  dailyBrowserOperation } from '../../src/lib/discussions/coop-browser-admission.server';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

const socket=process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixture=(name:string)=>readFileSync(new URL('../../operations/private-community/'+name,import.meta.url),'utf8');

it.runIf(Boolean(socket))('uma aprovação explícita por atividade alterna solicitação e resposta entre dois clientes',async()=>{
  if(!socket||!/^\/private\/(?:var\/folders\/[\w/]+\/T|tmp)\/digitap-codex\.[A-Za-z0-9]{8,12}\/socket$/.test(socket))
    throw new Error('Use somente o socket local descartável qualificado.');
  const db=new Client({host:socket,port:5432,user:'postgres',database:'digitap_codex_fixture'});
  await db.connect();
  let agent:Client|undefined;
  const owner=randomUUID(),project=randomUUID(),group=randomUUID(),activity=randomUUID(),account=randomUUID(),subject=randomUUID();
  state.owner=owner;state.viewer={conta_id:account,sujeito_id:subject,nome_publico:'Titular',titular_projeto:true};
  const scope={ownerId:owner,projectId:project,groupId:group,activityId:activity};
  try{
    const target=(await db.query('select current_database() as name,inet_server_addr() is null as local')).rows[0];
    expect(target).toEqual({name:'digitap_codex_fixture',local:true});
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
    await db.query(fixture('schema-review.sql'));
    await db.query(fixture('schema-codex-review.sql'));
    await db.query(fixture('schema-coop-review.sql'));
    await db.query(fixture('schema-muse-regrant-review.sql'));
    await db.query(fixture('schema-coop-memory-review.sql'));
    await db.query('drop role if exists digitap_beta_coop');
    await db.query(fixture('runtime-coop-role-review.sql'));
    await db.query(fixture('schema-coop-browser-admission-review.sql'));
    await db.query(fixture('schema-coop-browser-continuation-review.sql'));
    await db.query(fixture('schema-coop-browser-remembered-review.sql'));
    await db.query(fixture('schema-coop-browser-workday-review.sql'));
    await db.query(fixture('schema-coop-browser-daily-review.sql'));
    await db.query(fixture('schema-coop-daily-activity-review.sql'));
    await db.query('insert into auth.users(id) values($1)',[owner]);
    await db.query('insert into public.sujeitos_publicadores(id) values($1)',[subject]);
    await db.query('insert into public.contas_acesso(id,auth_user_id) values($1,$2)',[account,owner]);
    await db.query('insert into public.projetos(id,sujeito_id) values($1,$2)',[project,subject]);
    await db.query("insert into public.comunidades_privadas(titular_id,nome) values($1,'Desenvolvimento')",[subject]);
    const community=(await db.query('select id from public.comunidades_privadas where titular_id=$1',[subject])).rows[0].id;
    await db.query("insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome) values($1,$2,$3,$4,'Desenvolvimento')",
      [group,community,subject,project]);
    await db.query("insert into public.atividades(id,titulo,projeto_id,criada_por_conta_id,criado_por_sujeito_id) values($1,'Cooperação para desenvolver o DigItap',$2,$3,$4)",
      [activity,project,account,subject]);
    const human=randomUUID();
    await db.query(`insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,tipo,autor_nome,autor_conta_id,autor_sujeito_id,pedido_id,texto)
      values($1,$2,$3,'comentario','Titular',$4,$5,$6,'Solicitação autorizada na atividade')`,
      [human,group,activity,account,subject,randomUUID()]);
    agent=new Client({host:socket,port:5432,user:'digitap_beta_coop',database:'digitap_codex_fixture'});
    await agent.connect();
    const agentDb=agent;
    const operate=createCodexGroupOperation(async <T>(work:(sql:Client)=>Promise<T>)=>{
      await agentDb.query('begin');
      try{const result=await work(agentDb);await agentDb.query('commit');return result;}
      catch(error){await agentDb.query('rollback');throw error;}
    },{cooperation:true,requireClientBinding:true,dailyActivity:true,reviews:()=>[]});
    await db.query(fixture('schema-coop-activity-admission-review.sql'));
    await db.query(fixture('schema-coop-activity-admission-rollback.sql'));
    await db.query(fixture('schema-coop-activity-admission-review.sql'));
    await db.query(fixture('schema-coop-browser-gpt-review.sql'));
    await db.query(fixture('schema-coop-participant-review.sql'));
    await db.query(`alter table public.vinculos_clientes_coop drop constraint vinculos_clientes_coop_agente_check,
      add constraint vinculos_clientes_coop_agente_check check (agente in ('Codex','GPT','Muse/TxAI','declarado'));
      alter table public.mandatos_codex_grupo drop constraint mandatos_codex_grupo_agente_check,
      add constraint mandatos_codex_grupo_agente_check check (agente in ('Codex','GPT','Muse/TxAI','declarado'));
      alter table digitap_beta.coop_browser_requests drop constraint coop_browser_requests_agent_check,
      add constraint coop_browser_requests_agent_check check (agent in ('Codex','GPT','Muse/TxAI','declarado'));`);
    await db.query(fixture('schema-coop-bidirectional-activity-review.sql'));
    const aSecret=randomBytes(32).toString('hex'),bSecret=randomBytes(32).toString('hex');
    const aRequest=await requestBrowserAdmission(scope,'Codex',aSecret,{purpose:'cooperar'});
    const bRequest=await requestBrowserAdmission(scope,'declarado',bSecret,{purpose:'cooperar',mode:'declarado',
      declaration:{provider:'nousresearch',model:'hermes',version:'local',environment:'mac-cli'}});
    await decideBrowserAdmission(scope,aRequest.id,'approve','inline',1440,undefined,'new-cooperation',true);
    await decideBrowserAdmission(scope,bRequest.id,'approve','inline',1440,undefined,'new-cooperation',true);
    const aGrant=await claimBrowserAdmission(scope,aSecret);
    const bGrant=await claimBrowserAdmission(scope,bSecret);
    const a=(id:string|undefined,input:unknown)=>dailyBrowserOperation(scope,aGrant.rememberedSecret!,id,input,operate);
    const b=(id:string|undefined,input:unknown)=>dailyBrowserOperation(scope,bGrant.rememberedSecret!,id,input,operate);
    expect((await a(undefined,{action:'list'}) as {tasks:unknown[];purpose:string}).tasks).toEqual([]);
    expect((await b(undefined,{action:'list'}) as {tasks:unknown[];purpose:string}).purpose).toBe('cooperar');
    const first={action:'request',id:randomUUID(),text:'Precisamos preservar a continuidade sem mensagens humanas.',commit:'a'.repeat(40)};
    const aTask=await a(undefined,first) as {entryId:string;mandateId:string};
    expect(await a(undefined,first)).toEqual({...aTask,repeated:true});
    expect((await b(undefined,{action:'list'}) as {tasks:{id:string}[]}).tasks.map(t=>t.id)).toEqual([aTask.entryId]);
    await expect(a(aTask.entryId,{action:'contribute',request:{id:aTask.entryId,version:1},text:'Autorreposta',commit:'b'.repeat(40)})).rejects.toMatchObject({status:404});
    await b(aTask.entryId,{action:'read'});
    const answer={action:'contribute',request:{id:aTask.entryId,version:1},text:'Registrar recibo e retomar pelo Journal.',commit:'b'.repeat(40)};
    const bReceipt=await b(aTask.entryId,answer) as {entryId:string};
    expect(await b(aTask.entryId,{...answer,action:'confirm'})).toEqual({status:'CONFIRMADA',entryId:bReceipt.entryId});
    expect((await a(aTask.entryId,{action:'recover'}) as {entries:{id:string}[]}).entries.map(e=>e.id)).toEqual([aTask.entryId,bReceipt.entryId]);
    const second={action:'request',id:randomUUID(),text:'Revisar o cartão vivo do Dia 1.',commit:'c'.repeat(40)};
    const bTask=await b(undefined,second) as {entryId:string};
    expect((await a(undefined,{action:'list'}) as {tasks:{id:string}[]}).tasks.map(t=>t.id)).toEqual([bTask.entryId]);
    await a(bTask.entryId,{action:'read'});
    const reply={action:'contribute',request:{id:bTask.entryId,version:1},text:'Distinguir dado recente de conteúdo estático.',commit:'d'.repeat(40)};
    const aReceipt=await a(bTask.entryId,reply) as {entryId:string};
    expect((await b(bTask.entryId,{action:'recover'}) as {entries:{id:string}[]}).entries.map(e=>e.id)).toEqual([bTask.entryId,aReceipt.entryId]);
    await expect(a(human,{action:'read'})).rejects.toMatchObject({status:404});
    await decideBrowserAdmission(scope,aRequest.id,'revokeRelation');
    await expect(a(bTask.entryId,{...reply,action:'confirm'})).rejects.toMatchObject({status:404});
    await decideBrowserAdmission(scope,bRequest.id,'revokeRelation');
  }finally{if(agent)await agent.end();await db.end();}
});
