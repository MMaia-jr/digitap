import { readFileSync } from 'node:fs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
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
  browserAdmissionStatus,listBrowserAdmissions,rememberedBrowserStatus,
  renewBrowserAdmission,dailyBrowserOperation } from '../../src/lib/discussions/coop-browser-admission.server';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

const socket=process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixture=(name:string)=>readFileSync(new URL('../../operations/private-community/'+name,import.meta.url),'utf8');
const digest=(value:string)=>createHash('sha256').update(value).digest('hex');

it.runIf(Boolean(socket))('qualifica o delta de pedido, decisão, claim, negativa, revogação e reversão sem apagar autoria',async()=>{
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
    await db.query(fixture('schema-coop-browser-continuation-rollback.sql'));
    await db.query(fixture('schema-coop-browser-continuation-review.sql'));
    await db.query(fixture('schema-coop-browser-remembered-review.sql'));
    await db.query(fixture('schema-coop-browser-workday-review.sql'));
    await db.query(fixture('schema-coop-browser-workday-rollback.sql'));
    await db.query(fixture('schema-coop-browser-workday-review.sql'));
    await db.query(fixture('schema-coop-browser-daily-review.sql'));
    await db.query(fixture('schema-coop-browser-daily-rollback.sql'));
    await db.query(fixture('schema-coop-browser-daily-review.sql'));
    await db.query(fixture('schema-coop-daily-parent-review.sql'));
    await db.query(fixture('schema-coop-daily-parent-rollback.sql'));
    await db.query(fixture('schema-coop-daily-parent-review.sql'));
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
    },{cooperation:true,requireClientBinding:true,dailyParent:true,reviews:()=>[]});
    const museSecret=randomBytes(32).toString('hex'),otherSecret=randomBytes(32).toString('hex');
    const pending=await requestBrowserAdmission(scope,'Muse/TxAI',museSecret);
    expect(pending.status).toBe('pending');
    expect((await requestBrowserAdmission(scope,'Muse/TxAI',museSecret)).id).toBe(pending.id);
    await expect(claimBrowserAdmission(scope,museSecret)).rejects.toMatchObject({status:404});
    await expect(claimBrowserAdmission(scope,otherSecret)).rejects.toMatchObject({status:404});
    state.viewer.titular_projeto=false;
    await expect(decideBrowserAdmission(scope,pending.id,'approve',human,15)).rejects.toMatchObject({status:404});
    state.viewer.titular_projeto=true;
    expect(await decideBrowserAdmission(scope,pending.id,'approve',human,15)).toEqual({status:'approved'});
    expect(await decideBrowserAdmission(scope,pending.id,'approve',human,15)).toEqual({status:'approved'});
    await expect(decideBrowserAdmission(scope,pending.id,'approve',human,60)).rejects.toMatchObject({status:409});
    expect((await claimBrowserAdmission(scope,museSecret)).agent).toBe('Muse/TxAI');
    expect((await db.query('select claimed_at is not null as claimed from digitap_beta.coop_browser_requests where id=$1',[pending.id])).rows[0].claimed).toBe(true);
    const authorized=await operate('Bearer '+museSecret,null,'authorize') as {issuer:string;subject:string};
    expect(authorized.issuer).toBe('digitap-owner-attested-relation-v1');
    expect(authorized.subject).not.toBe(digest(museSecret));
    const {rows:[museMandate]}=await db.query<{id:string}>(`select id from public.mandatos_codex_grupo where credencial_sha256=$1`,[digest(museSecret)]);
    expect(museMandate.id).toBeTruthy();
    const museRead=await operate('Bearer '+museSecret,{action:'read'}) as {request:{id:string;activityId:string}};
    expect(museRead.request).toMatchObject({id:human,activityId:activity});
    const museWrite=await operate('Bearer '+museSecret,{action:'contribute',request:{id:human,version:1},
      text:'Solicitação Muse',commit:'a'.repeat(40)}) as {entryId:string;repeated:boolean};
    expect(museWrite.repeated).toBe(false);
    const museContribution=museWrite.entryId;
    const codexSecret=randomBytes(32).toString('hex');
    const codexPending=await requestBrowserAdmission(scope,'Codex',codexSecret);
    expect(await decideBrowserAdmission(scope,codexPending.id,'approve',museContribution,5)).toEqual({status:'approved'});
    expect((await claimBrowserAdmission(scope,codexSecret)).agent).toBe('Codex');
    const codexRead=await operate('Bearer '+codexSecret,{action:'read'}) as {request:{id:string;activityId:string}};
    expect(codexRead.request).toMatchObject({id:museContribution,activityId:activity});
    const codexWrite=await operate('Bearer '+codexSecret,{action:'contribute',
      request:{id:museContribution,version:1},text:'Resposta Codex',commit:'b'.repeat(40)}) as {entryId:string;repeated:boolean};
    expect(codexWrite.repeated).toBe(false);
    const museRecovery=await operate('Bearer '+museSecret,{action:'recover'}) as {entries:{author:string}[]};
    expect(museRecovery.entries.map(entry=>entry.author)).toEqual(['Muse/TxAI','Codex']);
    const codexRecovery=await operate('Bearer '+codexSecret,{action:'recover'}) as {entries:{author:string}[]};
    expect(codexRecovery.entries.map(entry=>entry.author)).toEqual(['Muse/TxAI','Codex']);
    const otherHuman=randomUUID(),otherMuseSecret=randomBytes(32).toString('hex');
    await db.query(`insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,tipo,autor_nome,autor_conta_id,autor_sujeito_id,pedido_id,texto)
      values($1,$2,$3,'comentario','Titular',$4,$5,$6,'Outra fonte autorizada')`,
      [otherHuman,group,activity,account,subject,randomUUID()]);
    const otherPending=await requestBrowserAdmission(scope,'Muse/TxAI',otherMuseSecret);
    await expect(decideBrowserAdmission(scope,otherPending.id,'approve',museContribution,5))
      .rejects.toMatchObject({status:404});
    expect(await decideBrowserAdmission(scope,otherPending.id,'approve',otherHuman,5)).toEqual({status:'approved'});
    expect(((await operate('Bearer '+otherMuseSecret,{action:'recover'})) as {entries:unknown[]}).entries).toEqual([]);
    expect(((await operate('Bearer '+museSecret,{action:'recover'})) as {entries:{author:string}[]})
      .entries.map(entry=>entry.author)).toEqual(['Muse/TxAI','Codex']);
    const duplicate=await requestBrowserAdmission(scope,'Muse/TxAI',randomBytes(32).toString('hex'));
    await expect(decideBrowserAdmission(scope,duplicate.id,'approve',otherHuman,5))
      .rejects.toMatchObject({status:409});
    const {rows:[count]}=await db.query<{n:number}>(`select count(*)::int n from public.mandatos_codex_grupo`);
    expect(count.n).toBe(3);
    expect(await decideBrowserAdmission(scope,pending.id,'revoke')).toEqual({status:'revoked'});
    await expect(claimBrowserAdmission(scope,museSecret)).rejects.toMatchObject({status:404});
    await expect(operate('Bearer '+museSecret,{action:'recover'})).rejects.toMatchObject({status:404});
    expect(((await operate('Bearer '+codexSecret,{action:'recover'})) as {entries:{author:string}[]})
      .entries.map(entry=>entry.author)).toEqual(['Muse/TxAI','Codex']);
    const oldBinding=(await db.query('select vinculo_cliente from public.mandatos_codex_grupo where id=$1',[museMandate.id])).rows[0].vinculo_cliente;
    expect((await listBrowserAdmissions(scope)).relations.some(relation=>relation.id===oldBinding)).toBe(true);
    const nextMuseSecret=randomBytes(32).toString('hex');
    const resumed=await requestBrowserAdmission(scope,'Muse/TxAI',nextMuseSecret);
    const oldHumanId=(await db.query(`select solicitacao_id from public.mandatos_codex_grupo where id=$1`,[museMandate.id])).rows[0].solicitacao_id;
    await expect(decideBrowserAdmission(scope,resumed.id,'approve',oldHumanId,5,oldBinding,codexWrite.entryId))
      .rejects.toMatchObject({status:404});
    await expect(decideBrowserAdmission(scope,resumed.id,'approve','inline',5,oldBinding))
      .rejects.toMatchObject({status:404});
    expect(await decideBrowserAdmission(scope,resumed.id,'approve','inline',5,oldBinding,codexWrite.entryId,true)).toEqual({status:'approved'});
    const {rows:[beforeRetry]}=await db.query<{sources:number;mandates:number}>(`select
      (select count(*)::int from public.comentarios_grupo_privado) as sources,
      (select count(*)::int from public.mandatos_codex_grupo) as mandates`);
    expect(await decideBrowserAdmission(scope,resumed.id,'approve','inline',5,oldBinding,codexWrite.entryId,true)).toEqual({status:'approved'});
    const {rows:[afterRetry]}=await db.query<{sources:number;mandates:number}>(`select
      (select count(*)::int from public.comentarios_grupo_privado) as sources,
      (select count(*)::int from public.mandatos_codex_grupo) as mandates`);
    expect(afterRetry).toEqual(beforeRetry);
    const freshSource=(await db.query(`select c.id,c.tipo,c.atividade_id as activity,c.texto as text from public.comentarios_grupo_privado c
      join digitap_beta.coop_browser_requests r on r.source_id=c.id where r.id=$1`,[resumed.id])).rows[0];
    expect(freshSource).toMatchObject({tipo:'comentario',activity});
    expect(freshSource.id).not.toBe(human);
    expect(freshSource.text).toContain(codexWrite.entryId);
    expect(freshSource.text).toContain('Mandato inicial de até 5 minutos');
    expect(freshSource.text).toContain('30 dias sem uso');
    expect(freshSource.text).toContain('novos mandatos de 60 minutos');
    expect(freshSource.text).toContain('revogar a relação');
    await expect(decideBrowserAdmission(scope,resumed.id,'approve','inline',5,oldBinding,museContribution))
      .rejects.toMatchObject({status:409});
    const rememberedSecret=(await claimBrowserAdmission(scope,nextMuseSecret)).rememberedSecret!;
    expect(rememberedSecret).toMatch(/^[a-f0-9]{64}$/);
    expect(rememberedSecret).not.toBe(nextMuseSecret);
    const firstDigest=(await db.query(`select remembered_digest from digitap_beta.coop_browser_requests
      where id=$1`,[resumed.id])).rows[0].remembered_digest;
    expect((await claimBrowserAdmission(scope,nextMuseSecret)).rememberedSecret).toBeUndefined();
    expect((await db.query(`select remembered_digest from digitap_beta.coop_browser_requests
      where id=$1`,[resumed.id])).rows[0].remembered_digest).toBe(firstDigest);
    await expect(operate('Bearer '+rememberedSecret,{action:'recover'})).rejects.toMatchObject({status:404});
    expect(await rememberedBrowserStatus(scope,rememberedSecret)).toBe(true);
    await db.query(`update digitap_beta.coop_browser_requests
      set remembered_last_used=clock_timestamp()-interval '31 days' where id=$1`,[resumed.id]);
    expect(await rememberedBrowserStatus(scope,rememberedSecret)).toBe(false);
    await expect(renewBrowserAdmission(scope,rememberedSecret,randomBytes(32).toString('hex'))).rejects.toMatchObject({status:404});
    await db.query(`update digitap_beta.coop_browser_requests
      set remembered_last_used=clock_timestamp() where id=$1`,[resumed.id]);
    // Normal expiry differs from an explicit owner revocation. Repoint only this
    // disposable fixture to a valid but expired mandate with the same scope.
    const firstResumedMandate=(await db.query(`select mandate_id from digitap_beta.coop_browser_requests
      where id=$1`,[resumed.id])).rows[0].mandate_id;
    await db.query(`update public.mandatos_codex_grupo set revogado_em=clock_timestamp()
      where id=$1`,[firstResumedMandate]);
    const {rows:[expired]}=await db.query<{id:string}>(`insert into public.mandatos_codex_grupo
      (grupo_id,solicitacao_id,credencial_sha256,criado_em,expira_em,agente,finalidade,vinculo_cliente)
      values($1,$2,$3,clock_timestamp()-interval '2 minutes',clock_timestamp()-interval '1 minute',
        'Muse/TxAI','revisar',$4) returning id`,
      [group,codexWrite.entryId,digest(randomBytes(32).toString('hex')),oldBinding]);
    await db.query(`update digitap_beta.coop_browser_requests set mandate_id=$2 where id=$1`,[resumed.id,expired.id]);
    expect(await rememberedBrowserStatus(scope,rememberedSecret)).toBe(true);
    const nextSessionSecret=randomBytes(32).toString('hex');
    const oldRenewal=await renewBrowserAdmission(scope,rememberedSecret,nextSessionSecret);
    expect(oldRenewal.remembered).toBe(true);
    expect(Date.parse(oldRenewal.expiresAt)-Date.now()).toBeLessThan(5*60_000);
    await expect(operate('Bearer '+nextMuseSecret,{action:'recover'})).rejects.toMatchObject({status:404});
    const newIdentity=await operate('Bearer '+nextSessionSecret,null,'authorize') as {issuer:string;subject:string};
    expect(newIdentity.issuer).toBe(authorized.issuer);
    expect(newIdentity.subject).toBe(authorized.subject);
    expect((await operate('Bearer '+nextSessionSecret,{action:'read'}) as {request:{id:string}}).request.id).toBe(codexWrite.entryId);
    const recoveredPair=(await operate('Bearer '+nextSessionSecret,{action:'recover'})) as {entries:{id:string;author:string}[]};
    expect(recoveredPair.entries.map(entry=>entry.id)).toEqual([museContribution,codexWrite.entryId]);
    expect(recoveredPair.entries.map(entry=>entry.author)).toEqual(['Muse/TxAI','Codex']);
    const reviewText='Retomada Muse',reviewCommit='c'.repeat(40);
    const reviewed=await operate('Bearer '+nextSessionSecret,{action:'contribute',
      request:{id:codexWrite.entryId,version:1},text:reviewText,commit:reviewCommit}) as {entryId:string};
    expect(await operate('Bearer '+nextSessionSecret,{action:'confirm',
      request:{id:codexWrite.entryId,version:1},text:reviewText,commit:reviewCommit}))
      .toMatchObject({status:'CONFIRMADA',entryId:reviewed.entryId});
    expect(((await operate('Bearer '+nextSessionSecret,{action:'recover'})) as {entries:{author:string}[]})
      .entries.map(entry=>entry.author)).toEqual(['Muse/TxAI','Codex']);
    expect((await listBrowserAdmissions(scope)).sources.some(item=>item.id===reviewed.entryId)).toBe(true);
    // A fresh Codex mandate may answer the exact review selected by the owner.
    // The review mandate points to the historical Codex answer; its distinct
    // human source is kept on the admitted browser request.
    const reviewCodexSecret=randomBytes(32).toString('hex');
    const reviewCodex=await requestBrowserAdmission(scope,'Codex',reviewCodexSecret);
    expect(await decideBrowserAdmission(scope,reviewCodex.id,'approve',reviewed.entryId,5))
      .toEqual({status:'approved'});
    expect((await claimBrowserAdmission(scope,reviewCodexSecret)).agent).toBe('Codex');
    expect((await operate('Bearer '+reviewCodexSecret,{action:'read'}) as {request:{id:string}})
      .request.id).toBe(reviewed.entryId);
    const replyText='Resposta Codex à avaliação Muse',replyCommit='d'.repeat(40);
    const reply=await operate('Bearer '+reviewCodexSecret,{action:'contribute',
      request:{id:reviewed.entryId,version:1},text:replyText,commit:replyCommit}) as {entryId:string};
    expect(await operate('Bearer '+reviewCodexSecret,{action:'confirm',
      request:{id:reviewed.entryId,version:1},text:replyText,commit:replyCommit}))
      .toMatchObject({status:'CONFIRMADA',entryId:reply.entryId});
    expect(await decideBrowserAdmission(scope,reviewCodex.id,'revoke')).toEqual({status:'revoked'});
    await expect(operate('Bearer '+reviewCodexSecret,{action:'read'})).rejects.toMatchObject({status:404});
    const codexRelation=(await listBrowserAdmissions(scope)).relations.find(item=>item.request_id===reviewCodex.id);
    expect(codexRelation).toMatchObject({remembered_eligible:false,active_mandate:false});
    const renewedAfterReply=randomBytes(32).toString('hex');
    expect((await renewBrowserAdmission(scope,rememberedSecret,renewedAfterReply)).remembered).toBe(true);
    await expect(operate('Bearer '+nextSessionSecret,{action:'read'})).rejects.toMatchObject({status:404});
    const latest=(await listBrowserAdmissions(scope)).continuations;
    expect(latest.some(item=>item.id===reply.entryId)).toBe(true);
    const receiveSecret=randomBytes(32).toString('hex');
    const receive=await requestBrowserAdmission(scope,'Muse/TxAI',receiveSecret);
    expect(await decideBrowserAdmission(scope,receive.id,'approve','inline',5,undefined,reply.entryId))
      .toEqual({status:'approved'});
    expect((await claimBrowserAdmission(scope,receiveSecret)).agent).toBe('Muse/TxAI');
    expect((await operate('Bearer '+receiveSecret,{action:'read'}) as {request:{id:string}})
      .request.id).toBe(reply.entryId);
    expect((await operate('Bearer '+receiveSecret,{action:'recover'}) as {entries:{id:string}[]})
      .entries.map(entry=>entry.id)).toEqual([reviewed.entryId,reply.entryId]);
    expect(await decideBrowserAdmission(scope,receive.id,'revoke')).toEqual({status:'revoked'});
    await expect(operate('Bearer '+receiveSecret,{action:'read'})).rejects.toMatchObject({status:404});
    const sameRelationSecret=randomBytes(32).toString('hex');
    const sameRelation=await requestBrowserAdmission(scope,'Muse/TxAI',sameRelationSecret);
    expect(await decideBrowserAdmission(scope,sameRelation.id,'approve','inline',5,oldBinding,'new'))
      .toEqual({status:'approved'});
    expect(((await operate('Bearer '+sameRelationSecret,{action:'recover'})) as {entries:unknown[]}).entries)
      .toEqual([]);
    const parallelSecret=randomBytes(32).toString('hex');
    const parallel=await Promise.allSettled([
      renewBrowserAdmission(scope,rememberedSecret,parallelSecret),
      decideBrowserAdmission(scope,sameRelation.id,'revoke'),
    ]);
    expect(parallel).toMatchObject([{status:'fulfilled'},{status:'fulfilled',value:{status:'revoked'}}]);
    await expect(operate('Bearer '+sameRelationSecret,{action:'recover'})).rejects.toMatchObject({status:404});
    expect(((await operate('Bearer '+parallelSecret,{action:'recover'})) as {entries:{author:string}[]})
      .entries.map(entry=>entry.author)).toEqual(['Muse/TxAI','Codex']);
    const individualSecret=randomBytes(32).toString('hex');
    const individual=await requestBrowserAdmission(scope,'Muse/TxAI',individualSecret);
    expect(await decideBrowserAdmission(scope,individual.id,'approve','inline',5,undefined,codexWrite.entryId,true))
      .toEqual({status:'approved'});
    const individualRemembered=(await claimBrowserAdmission(scope,individualSecret)).rememberedSecret!;
    const individualRaceSecret=randomBytes(32).toString('hex');
    const individualRace=await Promise.allSettled([
      renewBrowserAdmission(scope,individualRemembered,individualRaceSecret),
      decideBrowserAdmission(scope,individual.id,'revoke'),
    ]);
    expect(individualRace[1]).toMatchObject({status:'fulfilled',value:{status:'revoked'}});
    if(individualRace[0].status==='rejected')expect(individualRace[0].reason).toMatchObject({status:404});
    await expect(operate('Bearer '+individualRaceSecret,{action:'recover'})).rejects.toMatchObject({status:404});
    await expect(renewBrowserAdmission(scope,individualRemembered,randomBytes(32).toString('hex')))
      .rejects.toMatchObject({status:404});
    expect(await decideBrowserAdmission(scope,individual.id,'revokeRelation')).toEqual({status:'revoked'});
    for(let n=0;n<21;n++){
      const extra=await requestBrowserAdmission(scope,'Codex',randomBytes(32).toString('hex'));
      expect(await decideBrowserAdmission(scope,extra.id,'deny')).toEqual({status:'denied'});
    }
    const longList=await listBrowserAdmissions(scope);
    expect(longList.requests.some(request=>request.id===resumed.id)).toBe(false);
    expect(longList.relations.some(relation=>relation.id===oldBinding&&relation.request_id===sameRelation.id)).toBe(true);
    const concurrentSecret=randomBytes(32).toString('hex');
    const concurrent=await Promise.allSettled([
      renewBrowserAdmission(scope,rememberedSecret,concurrentSecret),
      decideBrowserAdmission(scope,pending.id,'revokeRelation'),
    ]);
    expect(concurrent[1]).toMatchObject({status:'fulfilled',value:{status:'revoked'}});
    if(concurrent[0].status==='rejected')expect(concurrent[0].reason).toMatchObject({status:404});
    await expect(operate('Bearer '+concurrentSecret,{action:'recover'})).rejects.toMatchObject({status:404});
    expect(await rememberedBrowserStatus(scope,rememberedSecret)).toBe(false);
    await expect(renewBrowserAdmission(scope,rememberedSecret,randomBytes(32).toString('hex'))).rejects.toMatchObject({status:404});
    await expect(operate('Bearer '+nextSessionSecret,{action:'recover'})).rejects.toMatchObject({status:404});
    expect((await listBrowserAdmissions(scope)).sources.some(item=>item.id===reviewed.entryId)).toBe(false);
    const afterRevocation=randomUUID();
    await db.query(`insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,tipo,autor_nome,autor_conta_id,autor_sujeito_id,pedido_id,texto)
      values($1,$2,$3,'comentario','Titular',$4,$5,$6,'Fonte após revogação')`,
      [afterRevocation,group,activity,account,subject,randomUUID()]);
    const blockedReuse=await requestBrowserAdmission(scope,'Muse/TxAI',randomBytes(32).toString('hex'));
    await expect(decideBrowserAdmission(scope,blockedReuse.id,'approve',afterRevocation,5,oldBinding))
      .rejects.toMatchObject({status:404});
    expect((await browserAdmissionStatus(scope,museSecret)).status).toBe('revoked');
    expect((await db.query('select count(*)::int n from public.comentarios_grupo_privado')).rows[0].n).toBe(11);
    expect((await db.query("select has_table_privilege('digitap_beta_coop','digitap_beta.coop_browser_requests','SELECT') as readable")).rows[0].readable).toBe(false);
    await expect(db.query(fixture('schema-coop-browser-remembered-rollback.sql'))).rejects.toMatchObject({code:'23514'});
    await db.query('rollback');
    await expect(db.query(fixture('schema-coop-browser-continuation-rollback.sql'))).rejects.toMatchObject({code:'23514'});
    await db.query('rollback');
    expect((await db.query("select exists(select 1 from information_schema.columns where table_schema='digitap_beta' and table_name='coop_browser_requests' and column_name='continuation_id') as kept")).rows[0].kept).toBe(true);
    await expect(db.query(fixture('schema-coop-browser-admission-rollback.sql'))).rejects.toMatchObject({code:'23514'});
    await db.query('rollback');
    expect((await db.query("select to_regclass('digitap_beta.coop_browser_requests') is not null as kept")).rows[0].kept).toBe(true);
    // GPT uses its own browser relation and a new human source. Codex responds
    // only to that exact contribution; no Muse credential or mandate is reused.
    await db.query(fixture('schema-coop-browser-gpt-review.sql'));
    await db.query(fixture('schema-coop-browser-gpt-rollback.sql'));
    await db.query(fixture('schema-coop-browser-gpt-review.sql'));
    const gptSecret=randomBytes(32).toString('hex');
    const gptPending=await requestBrowserAdmission(scope,'GPT',gptSecret);
    await expect(claimBrowserAdmission(scope,gptSecret)).rejects.toMatchObject({status:404});
    expect(await decideBrowserAdmission(scope,gptPending.id,'approve','inline',15,undefined,'new'))
      .toEqual({status:'approved'});
    expect((await claimBrowserAdmission(scope,gptSecret)).agent).toBe('GPT');
    const gptRead=await operate('Bearer '+gptSecret,{action:'read'}) as {request:{id:string;activityId:string}};
    expect(gptRead.request.activityId).toBe(activity);
    const gptWrite=await operate('Bearer '+gptSecret,{action:'contribute',request:{id:gptRead.request.id,version:1},
      text:'Proposta GPT própria',commit:'c'.repeat(40)}) as {entryId:string;repeated:boolean};
    expect(gptWrite.repeated).toBe(false);
    expect(await operate('Bearer '+gptSecret,{action:'confirm',request:{id:gptRead.request.id,version:1},
      text:'Proposta GPT própria',commit:'c'.repeat(40)})).toEqual({status:'CONFIRMADA',entryId:gptWrite.entryId});
    expect((await listBrowserAdmissions(scope)).sources.some(source=>
      source.id===gptWrite.entryId&&source.author==='GPT')).toBe(true);
    await expect(operate('Bearer '+gptSecret,{action:'contribute',request:{id:human,version:1},
      text:'Fora do escopo',commit:'c'.repeat(40)})).rejects.toMatchObject({status:409});
    const gptCodexSecret=randomBytes(32).toString('hex');
    const gptCodex=await requestBrowserAdmission(scope,'Codex',gptCodexSecret);
    expect(await decideBrowserAdmission(scope,gptCodex.id,'approve',gptWrite.entryId,5))
      .toEqual({status:'approved'});
    expect((await claimBrowserAdmission(scope,gptCodexSecret)).agent).toBe('Codex');
    const gptCodexRead=await operate('Bearer '+gptCodexSecret,{action:'read'}) as {request:{id:string}};
    expect(gptCodexRead.request.id).toBe(gptWrite.entryId);
    const gptCodexWrite=await operate('Bearer '+gptCodexSecret,{action:'contribute',
      request:{id:gptWrite.entryId,version:1},text:'Resposta Codex ao GPT',commit:'d'.repeat(40)}) as {entryId:string};
    expect((await listBrowserAdmissions(scope)).continuations.some(answer=>
      answer.id===gptCodexWrite.entryId&&answer.requester==='GPT')).toBe(true);
    expect(((await operate('Bearer '+gptSecret,{action:'recover'})) as {entries:{author:string}[]})
      .entries.map(entry=>entry.author)).toEqual(['GPT','Codex']);
    expect(((await operate('Bearer '+gptCodexSecret,{action:'recover'})) as {entries:{author:string}[]})
      .entries.map(entry=>entry.author)).toEqual(['GPT','Codex']);
    const extraBinding=(await db.query<{id:string}>(`insert into public.vinculos_clientes_coop
      (agente,emissor,sujeito_externo) values('Codex','legacy-test-v1',$1) returning id`,[randomUUID()])).rows[0].id;
    const extraMandate=(await db.query<{id:string}>(`insert into public.mandatos_codex_grupo
      (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
      values($1,$2,$3,clock_timestamp()+interval '5 minutes','Codex','responder',$4) returning id`,
      [group,gptWrite.entryId,digest(randomBytes(32).toString('hex')),extraBinding])).rows[0].id;
    await db.query(`insert into public.comentarios_grupo_privado
      (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit,atividade_id)
      values($1,$2,'Codex',$2,'comentario','Outra resposta contratual',$3,$4)`,
      [group,extraMandate,'e'.repeat(40),activity]);
    await expect(operate('Bearer '+gptSecret,{action:'recover'})).rejects.toMatchObject({status:404});
    const gptContinuationSecret=randomBytes(32).toString('hex');
    const gptContinuation=await requestBrowserAdmission(scope,'GPT',gptContinuationSecret);
    expect(await decideBrowserAdmission(scope,gptContinuation.id,'approve','inline',60,undefined,gptCodexWrite.entryId,true))
      .toEqual({status:'approved'});
    const gptRemembered=(await claimBrowserAdmission(scope,gptContinuationSecret)).rememberedSecret!;
    expect(gptRemembered).toMatch(/^[a-f0-9]{64}$/);
    await expect(operate('Bearer '+gptRemembered,{action:'read'})).rejects.toMatchObject({status:404});
    expect(((await operate('Bearer '+gptContinuationSecret,{action:'recover'})) as {entries:{author:string}[]})
      .entries.map(entry=>entry.author)).toEqual(['GPT','Codex']);
    expect(((await operate('Bearer '+gptContinuationSecret,{action:'read'})) as {request:{id:string}})
      .request.id).toBe(gptCodexWrite.entryId);
    const gptReview=await operate('Bearer '+gptContinuationSecret,{action:'contribute',
      request:{id:gptCodexWrite.entryId,version:1},text:'Avaliação GPT preservada',
      commit:'2'.repeat(40)}) as {entryId:string};
    const gptNextSecret=randomBytes(32).toString('hex');
    const freshRenewal=await renewBrowserAdmission(scope,gptRemembered,gptNextSecret);
    expect(freshRenewal.agent).toBe('GPT');
    expect(Date.parse(freshRenewal.expiresAt)-Date.now()).toBeGreaterThan(59*60_000);
    expect((await listBrowserAdmissions(scope)).sources.some(source=>source.id===gptReview.entryId)).toBe(true);
    const gptReviewCodexSecret=randomBytes(32).toString('hex');
    const reviewCodexPending=await requestBrowserAdmission(scope,'Codex',gptReviewCodexSecret);
    expect(await decideBrowserAdmission(scope,reviewCodexPending.id,'approve',gptReview.entryId,480))
      .toEqual({status:'approved'});
    await claimBrowserAdmission(scope,gptReviewCodexSecret);
    expect(((await operate('Bearer '+gptReviewCodexSecret,{action:'read'})) as {request:{id:string}})
      .request.id).toBe(gptReview.entryId);
    expect(((await operate('Bearer '+gptNextSecret,{action:'recover'})) as {entries:{author:string}[]})
      .entries.map(entry=>entry.author)).toEqual(['GPT','Codex']);
    // Two remembered admissions on one binding must never substitute for each
    // other's provenance after mandate rotation or individual revocation.
    const olderSecret=randomBytes(32).toString('hex');
    const older=await requestBrowserAdmission(scope,'GPT',olderSecret);
    expect(await decideBrowserAdmission(scope,older.id,'approve','inline',60,undefined,gptCodexWrite.entryId,true))
      .toEqual({status:'approved'});
    const olderRemembered=(await claimBrowserAdmission(scope,olderSecret)).rememberedSecret!;
    const sharedBinding=(await db.query<{binding_id:string}>(`select binding_id
      from digitap_beta.coop_browser_requests where id=$1`,[older.id])).rows[0].binding_id;
    const newerSecret=randomBytes(32).toString('hex');
    const newer=await requestBrowserAdmission(scope,'GPT',newerSecret);
    expect(await decideBrowserAdmission(scope,newer.id,'approve','inline',60,sharedBinding,gptCodexWrite.entryId,true))
      .toEqual({status:'approved'});
    const newerRemembered=(await claimBrowserAdmission(scope,newerSecret)).rememberedSecret!;
    await operate('Bearer '+newerSecret,{action:'read'});
    const ambiguousReview=await operate('Bearer '+newerSecret,{action:'contribute',
      request:{id:gptCodexWrite.entryId,version:1},text:'Revisão com duas admissões',
      commit:'3'.repeat(40)}) as {entryId:string};
    await renewBrowserAdmission(scope,newerRemembered,randomBytes(32).toString('hex'));
    expect((await listBrowserAdmissions(scope)).sources.some(source=>source.id===ambiguousReview.entryId)).toBe(false);
    const ambiguousCodex=await requestBrowserAdmission(scope,'Codex',randomBytes(32).toString('hex'));
    await expect(decideBrowserAdmission(scope,ambiguousCodex.id,'approve',ambiguousReview.entryId,480))
      .rejects.toMatchObject({status:404});
    expect(await decideBrowserAdmission(scope,newer.id,'revoke')).toEqual({status:'revoked'});
    expect(await rememberedBrowserStatus(scope,olderRemembered)).toBe(true);
    expect((await listBrowserAdmissions(scope)).sources.some(source=>source.id===ambiguousReview.entryId)).toBe(false);
    await expect(decideBrowserAdmission(scope,ambiguousCodex.id,'approve',ambiguousReview.entryId,480))
      .rejects.toMatchObject({status:404});
    expect(await decideBrowserAdmission(scope,gptContinuation.id,'revokeRelation')).toEqual({status:'revoked'});
    const revokedReview=await requestBrowserAdmission(scope,'Codex',randomBytes(32).toString('hex'));
    await expect(decideBrowserAdmission(scope,revokedReview.id,'approve',gptReview.entryId,480))
      .rejects.toMatchObject({status:404});
    await expect(operate('Bearer '+gptNextSecret,{action:'recover'})).rejects.toMatchObject({status:404});
    await expect(renewBrowserAdmission(scope,gptRemembered,randomBytes(32).toString('hex')))
      .rejects.toMatchObject({status:404});
    await expect(db.query(fixture('schema-coop-browser-gpt-rollback.sql'))).rejects.toMatchObject({code:'23514'});
    await db.query('rollback');
    // Saved work remains eligible after the requester's ordinary lease ends.
    // Only the exact contribution can be read and answered under a fresh owner decision.
    const workSecret=randomBytes(32).toString('hex');
    const workRequest=await requestBrowserAdmission(scope,'GPT',workSecret);
    await expect(decideBrowserAdmission(scope,workRequest.id,'approve','inline',480,undefined,'new'))
      .rejects.toMatchObject({status:404});
    expect(await decideBrowserAdmission(scope,workRequest.id,'approve','inline',60,undefined,'new'))
      .toEqual({status:'approved'});
    await claimBrowserAdmission(scope,workSecret);
    // The fixture inserts a historical expired lease because provenance guards
    // correctly forbid changing the expiry of an existing mandate.
    const workOrigin=(await db.query<{source_id:string;binding_id:string}>(`select source_id,binding_id
      from digitap_beta.coop_browser_requests where id=$1`,[workRequest.id])).rows[0];
    const historicalMandate=(await db.query<{id:string}>(`insert into public.mandatos_codex_grupo
      (grupo_id,solicitacao_id,credencial_sha256,criado_em,expira_em,agente,finalidade,vinculo_cliente)
      values($1,$2,$3,clock_timestamp()-interval '2 hours',clock_timestamp()-interval '1 hour',
        'GPT','solicitar',$4) returning id`,[group,workOrigin.source_id,
      digest(randomBytes(32).toString('hex')),workOrigin.binding_id])).rows[0].id;
    const historicalWrite=(await db.query<{id:string}>(`insert into public.comentarios_grupo_privado
      (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit,atividade_id)
      values($1,$2,'GPT',$2,'comentario','Trabalho GPT preservado',$3,$4) returning id`,
      [group,historicalMandate,'f'.repeat(40),activity])).rows[0].id;
    expect((await listBrowserAdmissions(scope)).sources.some(source=>source.id===historicalWrite)).toBe(true);
    const workCodexSecret=randomBytes(32).toString('hex');
    const workCodex=await requestBrowserAdmission(scope,'Codex',workCodexSecret);
    expect(await decideBrowserAdmission(scope,workCodex.id,'approve',historicalWrite,480))
      .toEqual({status:'approved'});
    await claimBrowserAdmission(scope,workCodexSecret);
    const workCodexMandate=(await db.query<{expires:Date}>(`select m.expira_em as expires
      from public.mandatos_codex_grupo m join digitap_beta.coop_browser_requests r on r.mandate_id=m.id
      where r.id=$1`,[workCodex.id])).rows[0];
    expect(workCodexMandate.expires.getTime()-Date.now()).toBeGreaterThan(7*3_600_000);
    expect(((await operate('Bearer '+workCodexSecret,{action:'read'})) as {request:{id:string}})
      .request.id).toBe(historicalWrite);
    const workReply=await operate('Bearer '+workCodexSecret,{action:'contribute',
      request:{id:historicalWrite,version:1},text:'Resposta após o turno anterior',
      commit:'1'.repeat(40)}) as {entryId:string};
    expect(workReply.entryId).toMatch(/^[0-9a-f-]{36}$/);
    expect((await db.query(`select count(*)::int n from public.comentarios_grupo_privado
      where id=$1`,[historicalWrite])).rows[0].n).toBe(1);
    expect(await decideBrowserAdmission(scope,workRequest.id,'revokeRelation')).toEqual({status:'revoked'});
    const afterWorkRevocation=await requestBrowserAdmission(scope,'Codex',randomBytes(32).toString('hex'));
    await expect(decideBrowserAdmission(scope,afterWorkRevocation.id,'approve',historicalWrite,480))
      .rejects.toMatchObject({status:404});
    await expect(db.query(fixture('schema-coop-browser-workday-rollback.sql')))
      .rejects.toMatchObject({code:'23514'});
    await db.query('rollback');
    // A single owner decision grants a bounded day. The one-use invitation is
    // longer than the old ten-minute window but never grants authority itself.
    const dailySecret=randomBytes(32).toString('hex');
    const daily=await requestBrowserAdmission(scope,'GPT',dailySecret);
    const invitation=(await db.query<{seconds:number}>(`select extract(epoch from claim_deadline-created_at)::int as seconds
      from digitap_beta.coop_browser_requests where id=$1`,[daily.id])).rows[0];
    expect(invitation.seconds).toBeGreaterThanOrEqual(7199);
    expect(await decideBrowserAdmission(scope,daily.id,'approve','inline',1440,undefined,'new',true))
      .toEqual({status:'approved'});
    const approvedWindow=(await db.query<{claim_deadline:Date;grant_expiry:Date}>(`
      select r.claim_deadline,m.expira_em as grant_expiry
      from digitap_beta.coop_browser_requests r
      join public.mandatos_codex_grupo m on m.id=r.mandate_id where r.id=$1`,[daily.id])).rows[0];
    expect(approvedWindow.grant_expiry.getTime()).toBeGreaterThan(approvedWindow.claim_deadline.getTime());
    await expect(operate('Bearer '+dailySecret,{action:'read'})).rejects.toMatchObject({status:404});
    // The application clock advances past the former 15m operational TTL;
    // the disposable DB still enforces its own real invitation and 24h bounds.
    const clock=vi.spyOn(Date,'now').mockImplementation(()=>approvedWindow.grant_expiry.getTime()-23*3_600_000);
    let firstGrant:Awaited<ReturnType<typeof claimBrowserAdmission>>;
    try { firstGrant=await claimBrowserAdmission(scope,dailySecret); }
    finally { clock.mockRestore(); }
    expect(firstGrant.operationalSecret).toMatch(/^[a-f0-9]{64}$/);
    expect(firstGrant.operationalSecret).not.toBe(dailySecret);
    await expect(claimBrowserAdmission(scope,dailySecret)).rejects.toMatchObject({status:409});
    // Focal parent/child SQL proof uses the existing real PG17 fixture.
    await db.query('begin');
    const parentRow=(await db.query<{binding_id:string;decided_at:Date}>(
      `select binding_id,decided_at from digitap_beta.coop_browser_requests where id=$1`,[daily.id])).rows[0];
    const parent=(await db.query<{id:string}>(`insert into digitap_beta.coop_daily_authorities
      (binding_id,group_id,activity_id,agent,purpose,consent_request_id,approved_at,expires_at)
      select $1,$2,$3,'GPT','solicitar',r.id,r.decided_at,r.decided_at+interval '24 hours'
      from digitap_beta.coop_browser_requests r where r.id=$4 returning id`,
      [parentRow.binding_id,group,activity,daily.id])).rows[0];
    const secondHuman=randomUUID();
    await db.query(`insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,tipo,autor_nome,autor_conta_id,autor_sujeito_id,pedido_id,texto)
      values($1,$2,$3,'comentario','Titular',$4,$5,$6,'Segunda solicitação')`,
      [secondHuman,group,activity,account,subject,randomUUID()]);
    const child=(await db.query<{id:string}>(`insert into public.mandatos_codex_grupo
      (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,autoridade_diaria_id)
      values($1,$2,$3,clock_timestamp()+interval '1 hour','GPT','solicitar',$4,$5) returning id`,
      [group,secondHuman,digest(randomBytes(32).toString('hex')),parentRow.binding_id,parent.id])).rows[0];
    expect(child.id).toMatch(/^[0-9a-f-]{36}$/);
    await db.query('savepoint historical_source');
    await expect(db.query(`insert into public.mandatos_codex_grupo
      (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,autoridade_diaria_id)
      values($1,$2,$3,clock_timestamp()+interval '1 hour','GPT','solicitar',$4,$5)`,
      [group,human,digest(randomBytes(32).toString('hex')),parentRow.binding_id,parent.id]))
      .rejects.toMatchObject({code:'42501'});
    await db.query('rollback to savepoint historical_source');
    await db.query('savepoint wrong_activity');
    const outsideActivity=randomUUID();
    await db.query(`insert into public.atividades(id,titulo,projeto_id,criada_por_conta_id,criado_por_sujeito_id)
      values($1,'Outra atividade',$2,$3,$4)`,[outsideActivity,project,account,subject]);
    const outsideSource=randomUUID();
    await db.query(`insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,tipo,autor_nome,autor_conta_id,autor_sujeito_id,pedido_id,texto)
      values($1,$2,$3,'comentario','Titular',$4,$5,$6,'Fora do escopo')`,
      [outsideSource,group,outsideActivity,account,subject,randomUUID()]);
    await expect(db.query(`insert into public.mandatos_codex_grupo
      (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,autoridade_diaria_id)
      values($1,$2,$3,clock_timestamp()+interval '1 hour','GPT','solicitar',$4,$5)`,
      [group,outsideSource,digest(randomBytes(32).toString('hex')),parentRow.binding_id,parent.id]))
      .rejects.toMatchObject({code:'42501'});
    await db.query('rollback to savepoint wrong_activity');
    await db.query(`update digitap_beta.coop_daily_authorities set revoked_at=clock_timestamp() where id=$1`,[parent.id]);
    await db.query('savepoint revoked_parent');
    await expect(db.query(`insert into public.mandatos_codex_grupo
      (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,autoridade_diaria_id)
      values($1,$2,$3,clock_timestamp()+interval '1 hour','GPT','solicitar',$4,$5)`,
      [group,secondHuman,digest(randomBytes(32).toString('hex')),parentRow.binding_id,parent.id]))
      .rejects.toMatchObject({code:'42501'});
    await db.query('rollback to savepoint revoked_parent');
    await db.query('savepoint wrong_scope');
    await expect(db.query(`update public.mandatos_codex_grupo set autoridade_diaria_id=null where id=$1`,[child.id]))
      .rejects.toMatchObject({code:'23514'});
    await db.query('rollback to savepoint wrong_scope');
    await db.query('rollback');
    expect(firstGrant.rememberedSecret).toMatch(/^[a-f0-9]{64}$/);
    const dailyTaskA=randomUUID(),dailyTaskB=randomUUID();
    for (const [id,label] of [[dailyTaskA,'Tarefa A'],[dailyTaskB,'Tarefa B']]) {
      await db.query(`insert into public.comentarios_grupo_privado
        (id,grupo_id,atividade_id,tipo,autor_nome,autor_conta_id,autor_sujeito_id,pedido_id,texto)
        values($1,$2,$3,'comentario','Titular',$4,$5,$6,$7)`,
        [id,group,activity,account,subject,randomUUID(),label]);
    }
    const dailyCookie=firstGrant.rememberedSecret!;
    await expect(agent.query('select id from digitap_beta.coop_daily_authorities'))
      .rejects.toMatchObject({code:'42501'});
    const tasks=await dailyBrowserOperation(scope,dailyCookie,undefined,{action:'list'},operate) as {tasks:{id:string}[]};
    expect(tasks.tasks.map(task=>task.id)).toEqual(expect.arrayContaining([dailyTaskA,dailyTaskB]));
    expect(tasks.tasks.map(task=>task.id)).not.toContain(human);
    await expect(dailyBrowserOperation(scope,dailyCookie,human,{action:'read'},operate))
      .rejects.toMatchObject({status:404});
    const taskA={request:{id:dailyTaskA,version:1},text:'Entrega A',commit:'a'.repeat(40)};
    const taskB={request:{id:dailyTaskB,version:1},text:'Entrega B',commit:'b'.repeat(40)};
    const slot0=Math.floor(Date.now()/900_000)*900_000;
    const inSlot=()=>slot0;
    const nextSlot=()=>slot0+900_000;
    expect((await dailyBrowserOperation(scope,dailyCookie,dailyTaskA,{action:'read'},operate,inSlot) as {request:{id:string}}).request.id).toBe(dailyTaskA);
    await expect(dailyBrowserOperation(scope,dailyCookie,dailyTaskB,{action:'contribute',...taskB},operate))
      .rejects.toMatchObject({status:409});
    const resultA=await dailyBrowserOperation(scope,dailyCookie,dailyTaskA,{action:'contribute',...taskA},operate,nextSlot) as {entryId:string};
    expect((await dailyBrowserOperation(scope,dailyCookie,dailyTaskB,{action:'read'},operate) as {request:{id:string}}).request.id).toBe(dailyTaskB);
    const resultB=await dailyBrowserOperation(scope,dailyCookie,dailyTaskB,{action:'contribute',...taskB},operate) as {entryId:string};
    expect(resultB.entryId).not.toBe(resultA.entryId);
    expect(await dailyBrowserOperation(scope,dailyCookie,dailyTaskA,{action:'confirm',...taskA},operate))
      .toEqual({status:'CONFIRMADA',entryId:resultA.entryId});
    expect((await dailyBrowserOperation(scope,dailyCookie,dailyTaskA,{action:'recover'},operate,nextSlot) as {entries:{id:string}[]})
      .entries.map(entry=>entry.id)).toEqual([resultA.entryId]);
    expect(await dailyBrowserOperation(scope,dailyCookie,dailyTaskB,{action:'contribute',...taskB},operate))
      .toEqual({entryId:resultB.entryId,repeated:true});
    const childMandates=(await db.query<{n:number}>(`select count(*)::int as n
      from public.mandatos_codex_grupo m join digitap_beta.coop_daily_authorities a
        on a.id=m.autoridade_diaria_id
      where a.consent_request_id=$1 and m.solicitacao_id=any($2::uuid[])`,
      [daily.id,[dailyTaskA,dailyTaskB]])).rows[0];
    expect(childMandates.n).toBeGreaterThanOrEqual(3);
    await expect(dailyBrowserOperation(scope,dailyCookie,randomUUID(),{action:'read'},operate))
      .rejects.toMatchObject({status:404});
    await expect(db.query(fixture('schema-coop-daily-parent-rollback.sql')))
      .rejects.toMatchObject({code:'P0001'});
    await db.query('rollback');
    expect(Date.parse(firstGrant.expiresAt)-Date.now()).toBeGreaterThan(14*60_000);
    await expect(operate('Bearer '+dailySecret,{action:'read'})).rejects.toMatchObject({status:404});
    const dailySource=(await operate('Bearer '+firstGrant.operationalSecret,{action:'read'})) as {request:{id:string}};
    const dailyPayload={request:{id:dailySource.request.id,version:1},text:'Trabalho GPT desta janela',commit:'a'.repeat(40)};
    const dailyReceipt=await operate('Bearer '+firstGrant.operationalSecret,{action:'contribute',...dailyPayload}) as {entryId:string};
    const nextSecret=randomBytes(32).toString('hex');
    const renewedDaily=await renewBrowserAdmission(scope,firstGrant.rememberedSecret!,nextSecret);
    expect(Date.parse(renewedDaily.expiresAt)-Date.now()).toBeGreaterThan(14*60_000);
    await expect(operate('Bearer '+firstGrant.operationalSecret,{action:'read'})).rejects.toMatchObject({status:404});
    expect((await operate('Bearer '+nextSecret,{action:'read'})) as object).toHaveProperty('request');
    expect(await operate('Bearer '+nextSecret,{action:'confirm',...dailyPayload}))
      .toEqual({status:'CONFIRMADA',entryId:dailyReceipt.entryId});
    expect(await operate('Bearer '+nextSecret,{action:'contribute',...dailyPayload}))
      .toEqual({entryId:dailyReceipt.entryId,repeated:true});
    await expect(operate('Bearer '+nextSecret,{action:'contribute',...dailyPayload,text:'Outro texto'}))
      .rejects.toMatchObject({status:409});
    expect((await db.query<{n:number}>(`select count(*)::int as n from public.comentarios_grupo_privado
      where id=$1`,[dailyReceipt.entryId])).rows[0].n).toBe(1);
    // Earlier negative fixtures left pending Codex requests. Advance only
    // their disposable clock so the longer invitation does not hide this proof.
    await db.query(`update digitap_beta.coop_browser_requests
      set created_at=clock_timestamp()-interval '3 hours',
        claim_deadline=clock_timestamp()-interval '1 hour'
      where agent='Codex' and status='pending'`);
    const dailyCodexSecret=randomBytes(32).toString('hex');
    const dailyCodex=await requestBrowserAdmission(scope,'Codex',dailyCodexSecret);
    expect(await decideBrowserAdmission(scope,dailyCodex.id,'approve',resultA.entryId,1440,
      undefined,undefined,true)).toEqual({status:'approved'});
    await expect(operate('Bearer '+dailyCodexSecret,{action:'read'})).rejects.toMatchObject({status:404});
    const codexGrant=await claimBrowserAdmission(scope,dailyCodexSecret);
    expect(codexGrant.operationalSecret).toMatch(/^[a-f0-9]{64}$/);
    expect(Date.parse(codexGrant.expiresAt)-Date.now()).toBeGreaterThan(14*60_000);
    await expect(operate('Bearer '+dailyCodexSecret,{action:'read'})).rejects.toMatchObject({status:404});
    expect(((await operate('Bearer '+codexGrant.operationalSecret,{action:'read'})) as {request:{id:string}})
      .request.id).toBe(resultA.entryId);
    const codexPayload={request:{id:resultA.entryId,version:1},text:'Resposta Codex de trabalho real',commit:'b'.repeat(40)};
    const codexReceipt=await operate('Bearer '+codexGrant.operationalSecret,{action:'contribute',...codexPayload}) as {entryId:string};
    const codexDaily=codexGrant.rememberedSecret!;
    const codexTasks=await dailyBrowserOperation(scope,codexDaily,undefined,{action:'list'},operate) as {tasks:{id:string}[]};
    expect(codexTasks.tasks.map(task=>task.id)).toContain(resultA.entryId);
    expect(codexTasks.tasks.map(task=>task.id)).not.toContain(resultB.entryId);
    await expect(dailyBrowserOperation(scope,codexDaily,resultB.entryId,{action:'read'},operate))
      .rejects.toMatchObject({status:404});
    const dailyTaskC=randomUUID();
    await db.query(`insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,tipo,autor_nome,autor_conta_id,autor_sujeito_id,pedido_id,texto)
      values($1,$2,$3,'comentario','Titular',$4,$5,$6,'Tarefa C após autorização Codex')`,
      [dailyTaskC,group,activity,account,subject,randomUUID()]);
    const taskC={request:{id:dailyTaskC,version:1},text:'Entrega C',commit:'c'.repeat(40)};
    await dailyBrowserOperation(scope,dailyCookie,dailyTaskC,{action:'read'},operate);
    const resultC=await dailyBrowserOperation(scope,dailyCookie,dailyTaskC,{action:'contribute',...taskC},operate) as {entryId:string};
    expect((await dailyBrowserOperation(scope,codexDaily,resultC.entryId,{action:'read'},operate,inSlot) as {request:{id:string}})
      .request.id).toBe(resultC.entryId);
    const codexPayloadC={request:{id:resultC.entryId,version:1},text:'Resposta Codex à tarefa C',commit:'d'.repeat(40)};
    const codexReceiptC=await dailyBrowserOperation(scope,codexDaily,resultC.entryId,
      {action:'contribute',...codexPayloadC},operate,nextSlot) as {entryId:string};
    expect(codexReceiptC.entryId).not.toBe(codexReceipt.entryId);
    const pairA=await dailyBrowserOperation(scope,dailyCookie,dailyTaskA,{action:'recover'},operate) as {entries:{id:string}[]};
    const pairB=await dailyBrowserOperation(scope,dailyCookie,dailyTaskB,{action:'recover'},operate) as {entries:{id:string}[]};
    const pairC=await dailyBrowserOperation(scope,dailyCookie,dailyTaskC,{action:'recover'},operate) as {entries:{id:string}[]};
    expect(pairA.entries.map(entry=>entry.id)).toEqual([resultA.entryId,codexReceipt.entryId]);
    expect(pairB.entries.map(entry=>entry.id)).toEqual([resultB.entryId]);
    expect(pairC.entries.map(entry=>entry.id)).toEqual([resultC.entryId,codexReceiptC.entryId]);
    const codexNextSecret=randomBytes(32).toString('hex');
    await renewBrowserAdmission(scope,codexGrant.rememberedSecret!,codexNextSecret);
    await expect(operate('Bearer '+codexGrant.operationalSecret,{action:'read'})).rejects.toMatchObject({status:404});
    await operate('Bearer '+codexNextSecret,{action:'read'});
    expect(await operate('Bearer '+codexNextSecret,{action:'confirm',...codexPayload}))
      .toEqual({status:'CONFIRMADA',entryId:codexReceipt.entryId});
    await db.query(`update digitap_beta.coop_daily_authorities set revoked_at=clock_timestamp()
      where consent_request_id=$1`,[dailyCodex.id]);
    const revokedView=await listBrowserAdmissions(scope);
    expect(revokedView.relations.find(relation=>relation.agent==='Codex')).toMatchObject({
      remembered_eligible:false});
    expect(revokedView.requests.find(request=>request.id===dailyCodex.id)).toMatchObject({
      daily_revoked:expect.any(Date)});
    await expect(operate('Bearer '+codexGrant.operationalSecret,{action:'read'})).rejects.toMatchObject({status:404});
    await expect(operate('Bearer '+codexNextSecret,{action:'read'})).rejects.toMatchObject({status:404});
    await expect(dailyBrowserOperation(scope,codexDaily,resultC.entryId,{action:'read'},operate))
      .rejects.toMatchObject({status:404});
    expect(await decideBrowserAdmission(scope,dailyCodex.id,'revokeRelation')).toEqual({status:'revoked'});
    await expect(operate('Bearer '+codexNextSecret,{action:'read'})).rejects.toMatchObject({status:404});
    await db.query(`update digitap_beta.coop_browser_requests set decided_at=clock_timestamp()-interval '25 hours'
      where id=$1`,[daily.id]);
    expect(await rememberedBrowserStatus(scope,firstGrant.rememberedSecret!)).toBe(false);
    await expect(dailyBrowserOperation(scope,dailyCookie,dailyTaskA,{action:'read'},operate))
      .rejects.toMatchObject({status:404});
    await expect(renewBrowserAdmission(scope,firstGrant.rememberedSecret!,randomBytes(32).toString('hex')))
      .rejects.toMatchObject({status:404});
    await db.query(`update digitap_beta.coop_browser_requests set decided_at=clock_timestamp()
      where id=$1`,[daily.id]);
    expect(await decideBrowserAdmission(scope,daily.id,'revokeRelation')).toEqual({status:'revoked'});
    await expect(dailyBrowserOperation(scope,dailyCookie,dailyTaskA,{action:'read'},operate))
      .rejects.toMatchObject({status:404});
    await expect(operate('Bearer '+nextSecret,{action:'read'})).rejects.toMatchObject({status:404});
    await expect(renewBrowserAdmission(scope,firstGrant.rememberedSecret!,randomBytes(32).toString('hex')))
      .rejects.toMatchObject({status:404});
    await expect(db.query(fixture('schema-coop-browser-daily-rollback.sql')))
      .rejects.toMatchObject({code:'23514'});
    await db.query('rollback');
  }finally{if(agent)await agent.end();await db.end();}
});
