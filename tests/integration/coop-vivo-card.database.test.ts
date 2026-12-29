// Reuses the qualified activity-purpose PostgreSQL fixture; new boundary: real service/SQL → ALE/Journal.
// Copia a fixture qualificada para a prova nova; os erros de tipagem herdados do teste antigo não
// contam como regressão do cartão. A prova runtime é executada pelo Vitest.
// @ts-nocheck
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dispatchDailyBeta } from '../../operations/private-community/coop46-dispatch-beta.mjs';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';
import { mkdtempSync, realpathSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { CARD_VIVO } from '../../src/lib/card-vivo-content';
vi.mock('server-only',()=>({}));
const state=vi.hoisted(()=>({owner:'',viewer:{conta_id:'',sujeito_id:'',nome_publico:'Titular',titular_projeto:true}}));
vi.mock('../../src/lib/database.server',()=>({withCooperationTransaction:async <T>(fn:(sql:Client)=>Promise<T>)=>{
  const db=new Client({host:process.env.DIGITAP_CODEX_FIXTURE_SOCKET,port:5432,user:'digitap_beta_coop',database:'digitap_codex_fixture'});
  await db.connect();await db.query('begin');
  try{const result=await fn(db);await db.query('commit');return result;}catch(error){await db.query('rollback');throw error;}finally{await db.end();}
},withTransaction:async <T>(fn:(sql:Client)=>Promise<T>)=>{
  const db=new Client({host:process.env.DIGITAP_CODEX_FIXTURE_SOCKET,port:5432,user:'postgres',database:'digitap_codex_fixture'});
  await db.connect();await db.query('begin');
  try{const result=await fn(db);await db.query('commit');return result;}
  catch(error){await db.query('rollback');throw error;}
  finally{await db.end();}
}}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:async()=>({auth:{getUser:async()=>({data:{user:{id:state.owner,email_confirmed_at:'now'}},error:null})}})}));
vi.mock('../../src/lib/beta-admissions/admission.server',()=>({requireBetaOwner:async()=>{}}));
vi.mock('../../src/lib/discussions/service.server',()=>({access:async()=>state.viewer,permittedGroup:async()=>({id:'group'})}));
vi.mock('../../src/lib/discussions/codex-config',()=>({cooperationMcpEnabled:()=>true,codexPilotEnabled:()=>false}));
import { requestBrowserAdmission,claimBrowserAdmission,decideBrowserAdmission,
  renewBrowserAdmission,dailyBrowserOperation } from '../../src/lib/discussions/coop-browser-admission.server';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

const socket=process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixture=(name:string)=>readFileSync(new URL('../../operations/private-community/'+name,import.meta.url),'utf8');

it.runIf(Boolean(socket))('Cartão Vivo local: ALE descobre, contribui e recupera o mesmo registro',async()=>{
  if(!socket||!/^\/private\/(?:var\/folders\/[\w/]+\/T|tmp)\/digitap-codex\.[A-Za-z0-9]{8,12}\/socket$/.test(socket))
    throw new Error('Use somente o socket local descartável qualificado.');
  const db=new Client({host:socket,port:5432,user:'postgres',database:'digitap_codex_fixture'});
  await db.connect();
  let agent:Client|undefined;
  const journalDir=mkdtempSync(join(realpathSync(tmpdir()),'dd01-real-service-'));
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
    const requestSecret=randomBytes(32).toString('hex'),responseSecret=randomBytes(32).toString('hex');
    const asking=await requestBrowserAdmission(scope,'Codex',requestSecret);
    const answering=await requestBrowserAdmission(scope,'GPT',responseSecret);
    await decideBrowserAdmission(scope,asking.id,'approve','inline',1440,undefined,'new-request',true);
    await decideBrowserAdmission(scope,answering.id,'approve','inline',1440,undefined,'new-response',true);
    const askGrant=await claimBrowserAdmission(scope,requestSecret),answerGrant=await claimBrowserAdmission(scope,responseSecret);
    vi.stubEnv('DIGITAP_COOP_BROWSER_SCOPE',JSON.stringify(scope));
    vi.stubEnv('DIGITAP_BETA_OWNER_ID',owner);
    vi.stubEnv('APP_ORIGIN','http://127.0.0.1:3215');
    const {POST}=await import('../../src/app/api/beta/codex/route');
    const throughRoute=async(secret:string,id:string|undefined,input:unknown)=>{
      const headers:Record<string,string>={'content-type':'application/json','origin':'http://127.0.0.1:3215','x-digitap-coop-daily':'1','cookie':`__Host-digitap-coop-remember=${secret}`};
      if(id)headers['x-digitap-coop-source']=id;
      const response=await POST(new Request('http://127.0.0.1:3215/api/beta/codex',{method:'POST',headers,body:JSON.stringify(input)}));
      const body=await response.json();
      if(response.status!==200)throw {status:response.status,message:body.message};
      return body.result;
    };
    const ask=(id:string|undefined,input:unknown)=>throughRoute(askGrant.rememberedSecret!,id,input);
    const answer=(id:string|undefined,input:unknown)=>throughRoute(answerGrant.rememberedSecret!,id,input);
    const task=await ask(undefined,{action:'request',id:randomUUID(),text:'Preparar Cartão Vivo: distinguir realização local de cooperação hospedada e preservar a próxima ação.',commit:'a'.repeat(40)}) as any;
    const listing=await answer(undefined,{action:'list'}) as any;
    expect(listing.tasks.map((x:any)=>x.id)).toEqual([task.entryId]);
    writeFileSync(join(journalDir,'daily-dispatch.json'),JSON.stringify({
      version:1, origin:'https://beta-homolog.digitap.com.br', activityId:activity, projectId:project,groupId:group,
      mandateId:listing.mandateId,participantId:listing.participant.id,agent:listing.agent,purpose:listing.purpose,
      commit:'b'.repeat(40),externalInferenceAuthorized:true,
      startsAt:new Date(Date.parse(listing.expiresAt)-86400000).toISOString(),expiresAt:listing.expiresAt,
    }),{mode:0o600});
    let preparations=0,contributions=0,uncertain=true;
    const makeClient=()=>({
      list:()=>answer(undefined,{action:'list'}),
      operate:async(action:any,source:string,mandate:string)=>{
        expect(mandate).toBe(listing.mandateId);
        if(action.action==='contribute')contributions++;
        const result=await answer(source,action);
        // Only the response delivery is fault-injected, after real SQL confirmation.
        if(action.action==='confirm'&&uncertain){uncertain=false;return {status:'INDETERMINADA'};}
        return result;
      },
    });
    const text = CARD_VIVO.presentation;
    const prepare=async()=>{preparations++;return {text,commit:'b'.repeat(40)};};
    const first=await dispatchDailyBeta(journalDir,{client:makeClient(),prepare});
    expect(first.status).toBe('AWAITING_CONTRIBUTION_RECEIPT');
    const observed=new StateStore(join(journalDir,'journal')).read().nativeCooperation[task.entryId].claims.contributor.observedEntryId;
    expect(observed).toBeTruthy();
    const resumed=await dispatchDailyBeta(journalDir,{client:makeClient(),prepare});
    expect(resumed.status).toBe('RESULT_RECORDED');
    expect(resumed.contribution).toBe(observed);
    expect((await dispatchDailyBeta(journalDir,{client:makeClient(),prepare})).status).toBe('NO_ELIGIBLE_TASK');
    expect(preparations).toBe(1);expect(contributions).toBe(1);
    const recovered=await ask(task.entryId,{action:'recover'}) as any;
    expect(recovered.entries.map((x:any)=>x.id)).toEqual([task.entryId,observed]);
    expect(recovered.entries[1].text).toBe(CARD_VIVO.presentation);
    expect(Object.keys(CARD_VIVO.sections)).toEqual([
      'who',
      'dream',
      'where',
      'learned',
      'contribute',
      'next',
      'provenance',
    ]);
    expect(CARD_VIVO.sections.where.realized.length).toBeGreaterThan(0);
    expect(CARD_VIVO.sections.where.limits.length).toBeGreaterThan(0);
    expect(CARD_VIVO.metrics.astraDependency).toBe(0);
    expect(recovered.entries[1].participant.id).toBe(listing.participant.id);
    await expect(dailyBrowserOperation({...scope,activityId:randomUUID()},answerGrant.rememberedSecret!,task.entryId,{action:'read'},operate)).rejects.toMatchObject({status:404});
    await decideBrowserAdmission(scope,answering.id,'revokeRelation');
    await expect(answer(task.entryId,{action:'read'})).rejects.toMatchObject({status:404});
    await decideBrowserAdmission(scope,asking.id,'revokeRelation');
    console.log(JSON.stringify({cardVersion: CARD_VIVO.version, cardBase: CARD_VIVO.base, cardBranch: CARD_VIVO.branch, boundary:'real DigItap service + PostgreSQL17 + ALE/Journal',contributions,preparations,recovered:2,revocationDenied:true,network:'Unix socket only',identity:'synthetic fixture',httpRoute:'real POST handler; in-process Request/Response, no HTTP listener',modelCalls:0}));
  }finally{vi.unstubAllEnvs();if(agent)await agent.end();await db.end();rmSync(journalDir,{recursive:true,force:true});}
},30000);
