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
  renewBrowserAdmission,dailyBrowserOperation } from '../../src/lib/discussions/coop-browser-admission.server';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

const socket=process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixture=(name:string)=>readFileSync(new URL('../../operations/private-community/'+name,import.meta.url),'utf8');

it.runIf(Boolean(socket))('admite Codex por atividade sem tarefa prévia e mantém isolamento, retomada e revogação',async()=>{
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
    await db.query(fixture('schema-coop-participant-review.sql'));
    const secret=randomBytes(32).toString('hex');
    const admission=await requestBrowserAdmission(scope,'Codex',secret);
    expect(await requestBrowserAdmission(scope,'Codex',secret)).toEqual(admission);
    // No agent contribution exists: only a historical human comment.
    await expect(decideBrowserAdmission(scope,admission.id,'approve','inline',60,undefined,'new'))
      .rejects.toMatchObject({status:404});
    await decideBrowserAdmission(scope,admission.id,'approve','inline',1440,undefined,'new',true);
    await expect(db.query(fixture('schema-coop-activity-admission-rollback.sql'))).rejects.toMatchObject({code:'23514'});
    await db.query('rollback');
    const grant=await claimBrowserAdmission(scope,secret);
    expect(grant.daily).toBe(true);
    const call=(id:string|undefined,input:unknown)=>dailyBrowserOperation(scope,grant.rememberedSecret!,id,input,operate);
    const initial=await call(undefined,{action:'list'}) as {tasks:{id:string}[];mandateId:string};
    expect(initial.tasks).toHaveLength(0); // consent is audit evidence, never a task
    expect(initial.tasks.map(t=>t.id)).not.toContain(human);
    await expect(call(human,{action:'read'})).rejects.toMatchObject({status:404});
    const next=await requestBrowserAdmission(scope,'Muse/TxAI',randomBytes(32).toString('hex'));
    await decideBrowserAdmission(scope,next.id,'approve','inline',1440,undefined,'new',true);
    expect((await call(undefined,{action:'list'}) as {tasks:unknown[]}).tasks).toEqual([]);
    const consents=(await db.query('select source_id from digitap_beta.coop_browser_requests where id=any($1::uuid[])',[[admission.id,next.id]])).rows;
    for(const consent of consents){
      await expect(call(consent.source_id,{action:'read'})).rejects.toMatchObject({status:404});
      await expect(call(consent.source_id,{action:'contribute',request:{id:consent.source_id,version:1},text:'Não executar consentimento',commit:'a'.repeat(40)})).rejects.toMatchObject({status:404});
    }
    const tasks=[randomUUID(),randomUUID()];
    for(const id of tasks)await db.query(`insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,tipo,autor_nome,autor_conta_id,autor_sujeito_id,pedido_id,texto)
      values($1,$2,$3,'comentario','Titular',$4,$5,$6,'Revisar o percurso de cooperação')`,
      [id,group,activity,account,subject,randomUUID()]);
    expect((await call(undefined,{action:'list'}) as {tasks:{id:string}[]}).tasks.map(t=>t.id).sort()).toEqual([...tasks].sort());
    for(const id of tasks){
      const read=await call(id,{action:'read'}) as {mandateId:string};
      expect(read.mandateId).toBe(initial.mandateId);
      const payload={request:{id,version:1},text:'Entrega focal '+id,commit:'a'.repeat(40)};
      const result=await call(id,{action:'contribute',...payload}) as {entryId:string};
      expect(await call(id,{action:'contribute',...payload})).toEqual({...result,repeated:true});
      expect(await call(id,{action:'confirm',...payload})).toEqual({status:'CONFIRMADA',entryId:result.entryId});
      expect((await call(id,{action:'recover'}) as {entries:{id:string}[]}).entries.map(e=>e.id)).toContain(result.entryId);
    }
    expect((await renewBrowserAdmission(scope,grant.rememberedSecret!,randomBytes(32).toString('hex'))).expiresAt).toBe(grant.expiresAt);
    expect((await call(undefined,{action:'list'}) as {mandateId:string}).mandateId).toBe(initial.mandateId);
    await expect(dailyBrowserOperation({...scope,activityId:randomUUID()},grant.rememberedSecret!,tasks[0],{action:'read'},operate)).rejects.toMatchObject({status:404});
    await expect(dailyBrowserOperation({...scope,groupId:randomUUID()},grant.rememberedSecret!,tasks[0],{action:'read'},operate)).rejects.toMatchObject({status:404});
    const foreign=randomUUID();
    await db.query(`insert into public.sujeitos_publicadores(id) values($1)`,[foreign]);
    const outsider=randomUUID();
    await expect(db.query(`insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,tipo,autor_nome,autor_sujeito_id,pedido_id,texto)
      values($1,$2,$3,'comentario','Outra pessoa',$4,$5,'Fora do escopo')`,
      [outsider,group,activity,foreign,randomUUID()])).rejects.toThrow('A atividade não pertence a este grupo e titular.');
    await expect(call(outsider,{action:'read'})).rejects.toMatchObject({status:404});
    state.owner=randomUUID();
    await expect(decideBrowserAdmission(scope,admission.id,'revokeRelation')).rejects.toMatchObject({status:404});
    state.owner=owner;
    const decision=(await db.query('select decided_at from digitap_beta.coop_browser_requests where id=$1',[admission.id])).rows[0].decided_at;
    await db.query(`update digitap_beta.coop_browser_requests set decided_at=clock_timestamp()-interval '25 hours' where id=$1`,[admission.id]);
    await expect(call(tasks[0],{action:'read'})).rejects.toMatchObject({status:404});
    await db.query('update digitap_beta.coop_browser_requests set decided_at=$2 where id=$1',[admission.id,decision]);
    await call(tasks[0],{action:'read'});
    await decideBrowserAdmission(scope,admission.id,'revokeRelation');
    await expect(call(tasks[0],{action:'read'})).rejects.toMatchObject({status:404});
    await expect(renewBrowserAdmission(scope,grant.rememberedSecret!,randomBytes(32).toString('hex'))).rejects.toMatchObject({status:404});
    expect((await db.query('select count(*)::int n from public.comentarios_grupo_privado where mandato_codex_id=$1',[initial.mandateId])).rows[0].n).toBe(2);
  }finally{if(agent)await agent.end();await db.end();}
});
