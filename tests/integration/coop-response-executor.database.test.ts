// Uses the existing DD01 synthetic bootstrap in a disposable local cluster.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

vi.mock('server-only',()=>({}));

const socket=process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const sha=(value:string)=>createHash('sha256').update(value).digest('hex');

// Reuse the schema preparation from coop-browser-admission-declarado.database.test.ts.
// The runner creates an empty private cluster; this bootstrap never reads Beta.
async function bootstrapEmptyFixture(db:Client) {
  const {rows:[catalog]}=await db.query(`select to_regnamespace('digitap_beta') is null as empty,
    to_regclass('public.projetos') is null and to_regclass('auth.users') is null as pristine`);
  if(!catalog.empty) return; // Explicitly prepared synthetic fixture is still supported.
  if(!catalog.pristine) throw Error('FIXTURE_NOT_EMPTY');
  const fixture=(name:string)=>readFileSync(new URL('../../operations/private-community/'+name,import.meta.url),'utf8');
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
  await db.query(readFileSync(new URL('../../supabase/migrations/20270101013000_ale_local_response.sql',import.meta.url),'utf8'));
  const owner=randomUUID(),subject=randomUUID(),account=randomUUID(),project=randomUUID(),
    group=randomUUID(),activity=randomUUID(),request=randomUUID(),consent=randomUUID(),
    binding=randomUUID(),participant=randomUUID(),mandate=randomUUID();
  await db.query('insert into auth.users(id) values($1)',[owner]);
  await db.query('insert into public.sujeitos_publicadores(id) values($1)',[subject]);
  await db.query('insert into public.contas_acesso(id,auth_user_id) values($1,$2)',[account,owner]);
  await db.query('insert into public.projetos(id,sujeito_id) values($1,$2)',[project,subject]);
  const {rows:[community]}=await db.query("insert into public.comunidades_privadas(titular_id,nome) values($1,'Desenvolvimento') returning id",[subject]);
  await db.query("insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome) values($1,$2,$3,$4,'Desenvolvimento')",[group,community.id,subject,project]);
  await db.query("insert into public.atividades(id,titulo,projeto_id,criada_por_conta_id,criado_por_sujeito_id) values($1,'DD01 sintético',$2,$3,$4)",[activity,project,account,subject]);
  await db.query(`insert into digitap_beta.coop_browser_requests(id,session_digest,agent,group_id,activity_id,requested_purpose,declaration)
    values($1,repeat('d',64),'declarado',$2,$3,'responder','{"provider":"sintetico","model":"local"}')`,[request,group,activity]);
  await db.query(`insert into public.comentarios_grupo_privado(id,grupo_id,atividade_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
    values($1,$2,$3,$4,$5,'Curadoria',$6,'comentario','Consentimento sintético')`,[consent,group,activity,account,subject,request]);
  await db.query("insert into public.vinculos_clientes_coop(id,agente,emissor,sujeito_externo) values($1,'declarado','digitap-owner-attested-relation-v1',$2)",[binding,participant]);
  await db.query(`insert into public.mandatos_codex_grupo(id,grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
    values($1,$2,$3,repeat('e',64),clock_timestamp()+interval '30 minutes','declarado','responder',$4)`,[mandate,group,consent,binding]);
  await db.query(`update digitap_beta.coop_browser_requests set status='approved',source_id=$2,binding_id=$3,mandate_id=$4,
    decided_by=$5,decided_at=clock_timestamp(),approved_minutes=1440,remembered=true where id=$1`,[request,consent,binding,mandate,owner]);
  await db.query(`update digitap_beta.coop_browser_requests set claimed_at=clock_timestamp(),remembered_last_used=clock_timestamp(),
    remembered_digest=repeat('b',64) where id=$1`,[request]);
  await db.query(`insert into public.comentarios_grupo_privado(grupo_id,atividade_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
    values($1,$2,$3,$4,'Curadoria',$5,'comentario','Demanda sintética de continuidade')`,[group,activity,account,subject,randomUUID()]);
}

it.runIf(Boolean(socket))('verifica seletor, reserva, contribuição e revogação no grant DD01', async()=>{
  if(!socket||!/^\/private\/(?:var\/folders\/[\w/]+\/T|tmp)\/digitap-codex\.[A-Za-z0-9]{8,12}\/socket$/.test(socket))
    throw Error('Use somente o socket local descartável qualificado.');
  const connection={host:socket,port:5432,database:'digitap_codex_fixture'};
  const owner=new Client({...connection,user:'postgres'});
  await owner.connect();
  const previousGate=process.env.DIGITAP_ALE_LOCAL_RESPONSE;
  try{
    const {rows:[target]}=await owner.query('select current_database() as name,inet_server_addr() is null as local');
    expect(target).toEqual({name:'digitap_codex_fixture',local:true});
    await bootstrapEmptyFixture(owner);
    const {rows}=await owner.query(`select r.mandate_id as mandate,r.participant_id as participant,
      r.group_id as "group",r.activity_id as activity,r.decided_by as owner,m.expira_em as expires,
      c.id as source,c.autor_conta_id as account,c.autor_sujeito_id as subject,c.texto as text
      from digitap_beta.coop_browser_requests r
      join public.mandatos_codex_grupo m on m.id=r.mandate_id
      join public.comentarios_grupo_privado c on c.grupo_id=r.group_id and c.atividade_id=r.activity_id
      where r.session_digest=repeat('d',64) and c.texto='Demanda sintética de continuidade'`);
    expect(rows).toHaveLength(1);
    const scope=rows[0];
    await owner.query(readFileSync(new URL('../../supabase/migrations/20270102120000_ale_response_executor_identifier.sql',import.meta.url),'utf8'));
    const token=randomBytes(32).toString('hex'), executor='response:third-client', commit='a'.repeat(40);
    const attempt=randomUUID(),revokedSource=randomUUID(),revokedAttempt=randomUUID();
    await owner.query('update digitap_beta.coop_browser_requests set remembered_digest=$1 where mandate_id=$2',[sha(token),scope.mandate]);
    await owner.query(`insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
      values($1,$2,$3,$4,$5,'Curadoria',$6,'comentario',$7)`,
    [revokedSource,scope.group,scope.activity,scope.account,scope.subject,randomUUID(),scope.text]);
    for(const source of [scope.source,revokedSource])await owner.query(`insert into digitap_beta.ale_local_response
      (mandate_id,source_id,owner_id,participant_id,activity_id,group_id,source_sha,base_commit,executor,expires_at)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [scope.mandate,source,scope.owner,scope.participant,scope.activity,scope.group,sha(scope.text),commit,executor,scope.expires]);

    process.env.DIGITAP_ALE_LOCAL_RESPONSE='enabled';
    const operate=createCodexGroupOperation(async <T>(work:(sql:Client)=>Promise<T>)=>{
      const db=new Client({...connection,user:'digitap_beta_coop'});
      await db.connect();
      try{
        await db.query('begin');
        const result=await work(db);
        await db.query('commit');
        return result;
      }catch(error){await db.query('rollback');throw error;}
      finally{await db.end();}
    },{cooperation:true,requireClientBinding:true,dailyActivity:true});
    const call=(sourceId:string|null,input:unknown)=>operate(`Bearer ${token}`,input,'operation',
      {sourceId,groupId:scope.group,activityId:scope.activity,expectedMandate:scope.mandate});
    const reserve={action:'aleReserve',attempt,commit,hash:sha(scope.text),executor};
    const answer=(source:string,id:string,selector:string)=>({action:'contribute',request:{id:source,version:1},
      text:'Resposta sintética com recibo verificável.',commit,aleAttempt:id,aleExecutor:selector});

    expect(await call(null,{action:'aleList',commit,executor})).toMatchObject({executor,participant:{id:scope.participant}});
    await expect(call(scope.source,{...reserve,executor:'response:other'})).rejects.toMatchObject({status:404});
    expect(await call(scope.source,reserve)).toMatchObject({executor,source:scope.source,attempt,status:'RESERVED'});
    await call(scope.source,{action:'read'});
    await expect(call(scope.source,answer(scope.source,attempt,'response:other'))).rejects.toMatchObject({status:404});
    await expect(call(scope.source,answer(scope.source,randomUUID(),executor))).rejects.toMatchObject({status:404});
    expect(await call(scope.source,answer(scope.source,attempt,executor))).toMatchObject({repeated:false});
    await expect(call(scope.source,answer(scope.source,attempt,'response:other'))).rejects.toMatchObject({status:404});
    const {rows:[count]}=await owner.query(`select count(*)::int as total from public.comentarios_grupo_privado
      where mandato_codex_id=$1 and coop_source_id=$2`,[scope.mandate,scope.source]);
    expect(count.total).toBe(1);

    await call(revokedSource,{action:'read'});
    await call(revokedSource,{...reserve,attempt:revokedAttempt});
    await owner.query('update digitap_beta.ale_local_response set revoked_at=clock_timestamp() where source_id=$1',[revokedSource]);
    await expect(call(revokedSource,{...reserve,action:'aleCheck',attempt:revokedAttempt})).rejects.toMatchObject({status:404});
    await expect(call(revokedSource,answer(revokedSource,revokedAttempt,executor))).rejects.toMatchObject({status:404});
  }finally{
    if(previousGate===undefined)delete process.env.DIGITAP_ALE_LOCAL_RESPONSE;
    else process.env.DIGITAP_ALE_LOCAL_RESPONSE=previousGate;
    await owner.end();
  }
},30000);

// Based on Hermes 960b158a. An unused source prevents false positives from replay.
it.runIf(Boolean(socket))('DD01_OMISSION_ONLY: primeira escrita sem tentativa nem seletor sob grant vigente', async()=>{
  if(!socket||!/^\/private\/(?:var\/folders\/[\w/]+\/T|tmp)\/digitap-codex\.[A-Za-z0-9]{8,12}\/socket$/.test(socket))
    throw Error('Use somente o socket local descartável qualificado.');
  const connection={host:socket,port:5432,database:'digitap_codex_fixture'};
  const owner=new Client({...connection,user:'postgres'});
  await owner.connect();
  const previousGate=process.env.DIGITAP_ALE_LOCAL_RESPONSE;
  try{
    const {rows:[target]}=await owner.query('select current_database() as name,inet_server_addr() is null as local');
    expect(target).toEqual({name:'digitap_codex_fixture',local:true});
    await bootstrapEmptyFixture(owner);
    const {rows}=await owner.query(`select r.mandate_id as mandate,r.participant_id as participant,
      r.group_id as "group",r.activity_id as activity,r.decided_by as owner,m.expira_em as expires,
      c.id as source,c.autor_conta_id as account,c.autor_sujeito_id as subject,c.texto as text
      from digitap_beta.coop_browser_requests r
      join public.mandatos_codex_grupo m on m.id=r.mandate_id
      join public.comentarios_grupo_privado c on c.grupo_id=r.group_id and c.atividade_id=r.activity_id
      where r.session_digest=repeat('d',64) and c.texto='Demanda sintética de continuidade'`);
    expect(rows).toHaveLength(1);
    const scope={...rows[0],source:randomUUID(),text:rows[0].text+' omissão'};
    await owner.query(`insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
      values($1,$2,$3,$4,$5,'Curadoria',$6,'comentario',$7)`,
      [scope.source,scope.group,scope.activity,scope.account,scope.subject,randomUUID(),scope.text]);
    // Independent of a prior answer or any other test. Refuse an already-used source.
    expect((await owner.query('select count(*)::int as n from public.comentarios_grupo_privado where coop_source_id=$1',
      [scope.source])).rows[0].n).toBe(0);
    const {rows:[constraint]}=await owner.query(`select pg_get_constraintdef(oid) as definition from pg_constraint
      where conrelid='digitap_beta.ale_local_response'::regclass and conname='ale_local_response_executor_check'`);
    if(!constraint.definition.includes('response:'))await owner.query(readFileSync(new URL('../../supabase/migrations/20270102120000_ale_response_executor_identifier.sql',import.meta.url),'utf8'));
    const token=randomBytes(32).toString('hex'), commit='a'.repeat(40);
    await owner.query(`insert into digitap_beta.ale_local_response
      (mandate_id,source_id,owner_id,participant_id,activity_id,group_id,source_sha,base_commit,executor,expires_at)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [scope.mandate,scope.source,scope.owner,scope.participant,scope.activity,scope.group,
        sha(scope.text),commit,'response:third-client',scope.expires]);
    await owner.query('update digitap_beta.coop_browser_requests set remembered_digest=$1 where mandate_id=$2',[sha(token),scope.mandate]);
    process.env.DIGITAP_ALE_LOCAL_RESPONSE='enabled';
    const operate=createCodexGroupOperation(async <T>(work:(sql:Client)=>Promise<T>)=>{
      const db=new Client({...connection,user:'digitap_beta_coop'});
      await db.connect();
      try{await db.query('begin');const result=await work(db);await db.query('commit');return result;}
      catch(error){await db.query('rollback');throw error;} finally{await db.end();}
    },{cooperation:true,requireClientBinding:true,dailyActivity:true});
    const call=(sourceId:string|null,input:unknown)=>operate(`Bearer ${token}`,input,'operation',
      {sourceId,groupId:scope.group,activityId:scope.activity,expectedMandate:scope.mandate});
    await call(scope.source,{action:'read'});
    await expect(call(scope.source,{
      action:'contribute',request:{id:scope.source,version:1},
      text:'Resposta sintética sem tentativa.',commit,
    })).rejects.toMatchObject({status:404});
    const {rows:[entries]}=await owner.query('select count(*)::int as n from public.comentarios_grupo_privado where coop_source_id=$1',[scope.source]);
    expect(entries.n).toBe(0);
    const {rows:[grant]}=await owner.query('select attempt_id,reserved_at from digitap_beta.ale_local_response where source_id=$1',[scope.source]);
    expect(grant).toEqual({attempt_id:null,reserved_at:null});
  } finally{
    if(previousGate===undefined)delete process.env.DIGITAP_ALE_LOCAL_RESPONSE;
    else process.env.DIGITAP_ALE_LOCAL_RESPONSE=previousGate;
    await owner.end();
  }
},30000);
