import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Client } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Only the local socket and the synthetic owner's authenticated session replace
// infrastructure. Exercise the handlers, decisions, transactions and RLS themselves.
vi.mock('server-only', () => ({}));
const owner = vi.hoisted(() => ({ id: '', email_confirmed_at: 'synthetic' }));
vi.mock('../../src/lib/supabase/server', () => ({
  userClient: async () => ({ auth: { getUser: async () => ({ data: { user: owner }, error: null }) } }),
}));
vi.mock('../../src/lib/database.server', () => ({
  withTransaction: (work: Work) => transaction('postgres', work),
  withCooperationTransaction: (work: Work) => transaction('digitap_beta_coop', work),
}));
import * as ingress from '../../src/app/api/beta/coop-ingress/route';
import * as panel from '../../src/app/meu-espaco/beta/coop/route';
import { POST as daily } from '../../src/app/api/beta/codex/route';
import { createProjectDiscussion } from '../../src/lib/discussions/service.server';
import { createMemoryService } from '../../src/lib/memory/service.server';
import { findCapabilityMatches } from '../../src/lib/capabilities/matching';
import { describeTechnology } from '../../src/lib/discussions/participant-presentation';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';
import { advanceNativeCooperation, dailyCooperationPort, dailyParticipant }
  from '../../operations/connect-01/ale-001/cooperation-native.mjs';

const socket = process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const origin = 'http://127.0.0.1:3215';
const account = randomUUID(), subject = randomUUID(), project = randomUUID(), group = randomUUID();
let activity: string;
let db: Client;
const sql = (file: string) => readFileSync(new URL('../../operations/private-community/' + file, import.meta.url), 'utf8');

function localDatabase(user: string) {
  if (!socket || !/^\/private\/tmp\/digitap-codex\.[A-Za-z0-9]{8,12}\/socket$/.test(socket))
    throw Error('Use o PostgreSQL descartável do harness.');
  return new Client({ host: socket, port: 5432, user, database: 'digitap_codex_fixture' });
}
type Work = (client: Client) => Promise<unknown>;
async function transaction(user: string, work: Work) {
  const client = localDatabase(user);
  await client.connect();
  try {
    await client.query('begin');
    const result = await work(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally { await client.end(); }
}

async function prepare() {
  db = localDatabase('postgres');
  await db.connect();
  expect((await db.query('select current_database() as db,inet_server_addr() is null as local')).rows)
    .toEqual([{ db: 'digitap_codex_fixture', local: true }]);
  owner.id = randomUUID();
  for (const [name, value] of Object.entries({
    NODE_ENV: 'development', APP_ORIGIN: origin, DIGITAP_BETA_PERIMETER: 'closed',
    DIGITAP_ACCESS_MODE: 'invite-only', DIGITAP_BETA_ADMISSIONS: 'database', DIGITAP_BETA_OWNER_ID: owner.id,
    DIGITAP_AGENT_COOP_PILOT: 'enabled', DIGITAP_CODEX_GROUP_PILOT: 'enabled',
    DIGITAP_PRIVATE_COMMUNITY: 'enabled', DIGITAP_BETA_PROJECT_DISCUSSION: 'enabled',
  })) vi.stubEnv(name, value);
  await db.query(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users(id uuid primary key);
    create table public.contas_acesso(id uuid primary key,auth_user_id uuid,papel text,situacao text,organizacao_id uuid);
    create table public.sujeitos_publicadores(id uuid primary key,criado_por_conta_id uuid,nome_publico text,
      tipo text,estado text,organizacao_legada_id uuid,bio text);
    create table public.pessoas_fisicas(conta_id uuid,sujeito_id uuid);
    create table public.vinculos_publicadores(conta_id uuid,sujeito_id uuid,atual boolean,situacao text,
      papel_vinculo text,escopos text[]);
    create table public.organizacoes(id uuid,canal_publico text,estado_validacao text);
    create table public.projetos(id uuid primary key,sujeito_id uuid not null,titulo text,unique(id,sujeito_id));
    create table public.vinculos_colaboracao(id uuid,projeto_id uuid,sujeito_id uuid,status text);
    create table public.atividades(id uuid primary key,titulo text not null,projeto_id uuid not null,
      criada_por_conta_id uuid not null,criado_por_sujeito_id uuid not null);`);
  await db.query(sql('../../supabase/migrations/20261127143000_documentary_memory.sql'));
  for (const name of ['schema', 'schema-codex', 'schema-coop', 'schema-muse-regrant', 'schema-coop-memory',
    'runtime-coop-role', 'schema-coop-browser-admission', 'schema-coop-browser-continuation',
    'schema-coop-browser-remembered', 'schema-coop-browser-workday', 'schema-coop-browser-daily',
    'schema-coop-daily-activity', 'schema-coop-browser-gpt', 'schema-coop-activity-admission']) {
    await db.query(sql(name + '-review.sql'));
  }
  await db.query(sql('schema-coop-participant-review.sql'));
  await db.query(sql('schema-coop-participant-rollback.sql'));
  await db.query(sql('schema-coop-participant-review.sql'));
  await db.query('insert into auth.users values($1)', [owner.id]);
  await db.query("insert into public.contas_acesso values($1,$2,'publicador','ativa',null)", [account,owner.id]);
  await db.query("insert into public.sujeitos_publicadores values($1,$2,'Curadoria local','pessoa_fisica','ativo')", [subject,account]);
  await db.query('insert into public.pessoas_fisicas values($1,$2)', [account,subject]);
  await db.query(`insert into public.vinculos_publicadores values($1,$2,true,'ativo','titular','{ler_privado,editar}')`, [account,subject]);
  await db.query("insert into public.projetos values($1,$2,'Projeto local')", [project,subject]);
  await db.query("insert into public.comunidades_privadas(titular_id,nome) values($1,'Comunidade local')", [subject]);
  await db.query(`insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome)
    select $1,id,titular_id,$2,'Equipe local' from public.comunidades_privadas`, [group,project]);
}

const formHeaders = { origin, host: new URL(origin).host, 'content-type': 'application/x-www-form-urlencoded' };
const token = (html: string) => html.match(/name="csrf" value="([a-f0-9]{64})"/)?.[1] ?? '';
const ingressUrl = origin + '/api/beta/coop-ingress';
const panelUrl = origin + '/meu-espaco/beta/coop';
async function prepareDecision(id: string, choice: string) {
  const view = await panel.GET(new Request(panelUrl, { headers: formHeaders }));
  expect(view.status).toBe(200);
  const forms = (await view.text()).match(/<form .*?<\/form>/gs) ?? [];
  const form = forms.find(f => f.includes(`name="id" value="${id}"`) &&
    (f.includes(`name="continuation" value="${choice}"`) || f.includes(`name="action" value="${choice}"`)));
  if (!form) throw Error('Ação indisponível no painel sintético: ' + choice);
  const fields = new URLSearchParams();
  for (const [,key,value] of form.matchAll(/name="(\w+)" value="([^"]*)"/g)) fields.set(key,value);
  const cookie = view.headers.getSetCookie()[0].split(';')[0];
  return async (status=303, overrides:Record<string,string>={}) => {
    const body = new URLSearchParams(fields);
    for(const [key,value] of Object.entries(overrides)) body.set(key,value);
    const result = await panel.POST(new Request(panelUrl, { method:'POST',headers:{...formHeaders,cookie},body }));
    expect(result.status).toBe(status);
  };
}
async function decision(id: string, choice: string, status = 303) {
  await (await prepareDecision(id,choice))(status);
}

// Each instance has its own cookie jar. No fetch, remote credential or actual person.
function localClient(saved?: string) {
  const jar = new Map<string,string>();
  let address = '192.0.2.1';
  if (saved) jar.set('__Host-digitap-coop-remember', saved);
  let csrf = '';
  function capture(response: Response) {
    for (const value of response.headers.getSetCookie()) {
      const [key, data] = value.split(';')[0].split('=');
      if (data) jar.set(key,data); else jar.delete(key);
    }
  }
  const cookie = () => Array.from(jar, ([key,value]) => key+'='+value).join('; ');
  async function form(fields: Record<string,string>, status: number) {
    const response = await ingress.POST(new Request(ingressUrl, {
      method:'POST', headers:{...formHeaders,cookie:cookie(),'x-forwarded-for':address},body:new URLSearchParams({csrf,...fields}),
    }));
    expect(response.status).toBe(status);
    capture(response);
    return response.text();
  }
  async function enter(replace=false, status=200) {
    const entry = await ingress.GET(new Request(ingressUrl, {headers:{...formHeaders,cookie:cookie(),
      ...(replace?{'x-digitap-coop-replace':'1'}:{})}}));
    expect(entry.status).toBe(status);
    capture(entry);
    const html=await entry.text();
    csrf = token(html);
    return html;
  }
  return {
    resume: () => localClient(jar.get('__Host-digitap-coop-remember')),
    move(addressForTest: string) { address=addressForTest; },
    form, enter,
    async inspectRuntime(entry: string) {
      const remembered=jar.get('__Host-digitap-coop-remember');
      if(!remembered)throw Error('Sem sessão diária.');
      return transaction('digitap_beta_coop',async sql=>{
        await sql.query("select set_config('digitap.coop.digest',$1,true)",
          [createHash('sha256').update(remembered).digest('hex')]);
        return (await sql.query(`select digitap_beta.daily_participant($1) as author,
          exists(select from public.comentarios_grupo_privado where id=$1) as visible,
          exists(select from public.registros_memoria) as memory,
          has_table_privilege(current_user,'digitap_beta.coop_browser_requests','select') as directory`,[entry])).rows[0];
      });
    },
    async request(agent: string, labels: Record<string,string> = {}, replace = false, status = 202) {
      await enter(replace);
      const html = await form({action:replace?'replace':'request',agent,...labels},status);
      if (status!==202) return '';
      const id = html.match(/Pedido ([a-f0-9-]{36}) pendente/)?.[1];
      if (!id) throw Error('Sem recibo do pedido.');
      return id;
    },
    claim: (status = 200) => form({action:'claim'},status),
    async call(input: Record<string,unknown>, source?: string, status = 200, mandate?:string) {
      const response = await daily(new Request(origin + '/api/beta/codex', {
        method:'POST', headers:{...formHeaders,'content-type':'application/json',cookie:cookie(),
          'x-digitap-coop-daily':'1','x-forwarded-for':address,'x-real-ip':address,
          ...(mandate?{'x-digitap-coop-mandate':mandate}:{}),
          ...(source?{'x-digitap-coop-source':source}:{})},
        body:JSON.stringify(input),
      }));
      expect(response.status).toBe(status);
      return (await response.json()).result;
    },
  };
}
const tech={provider:'fabricante-a',model:'modelo-local',version:'1',environment:'processo-local'};
const task=(text:string)=>({action:'request',id:randomUUID(),text,commit:'a'.repeat(40)});
const resultFor=(id:string,text:string)=>({request:{id,version:1},text,commit:'b'.repeat(40)});
async function admit(role: 'request'|'response', labels: Record<string,string> = tech) {
  const client = localClient();
  const id = await client.request('GPT', labels);
  await decision(id, 'new-' + role);
  await client.claim();
  const grant = await client.call({action:'list'});
  return {client,id,grant};
}

describe.runIf(Boolean(socket))('identidade individual na atividade privada', () => {
  beforeAll(prepare);
  beforeEach(async () => {
    activity=randomUUID();
    await db.query("insert into public.atividades values($1,'Ciclo local',$2,$3,$4)", [activity,project,account,subject]);
    vi.stubEnv('DIGITAP_COOP_BROWSER_SCOPE',JSON.stringify({
      ownerId:owner.id,projectId:project,groupId:group,activityId:activity,
    }));
  });
  afterAll(async () => { vi.unstubAllEnvs(); await db?.end(); });

  it('A/B. Mesmo IP declarado e mesma tecnologia não unem identidades. Mudar a rede não muda a autoria', async () => {
    const a = await admit('request');
    const b = await admit('response');
    expect(a.grant.participant?.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(b.grant.participant.id).not.toBe(a.grant.participant.id);
    expect(b.grant.mandateId).not.toBe(a.grant.mandateId);
    const ids=(await db.query('select participant_id,binding_id from digitap_beta.coop_browser_requests where activity_id=$1',[activity])).rows;
    expect(new Set(ids.map(r=>r.binding_id)).size).toBe(2);
    expect(new Set(ids.map(r=>r.participant_id))).toEqual(new Set([a.grant.participant.id,b.grant.participant.id]));
    expect(a.grant.participant).toMatchObject({client:'GPT',technologyVerified:false,
      declared:{provider:tech.provider,model:tech.model,version:tech.version}});
    expect(a.grant.participant.declared).not.toHaveProperty('environment');
    const resumed=a.client.resume();
    resumed.move('198.51.100.22');
    expect(await resumed.call({action:'list'})).toEqual(a.grant);
    expect(await b.client.resume().call({action:'list'})).toEqual(b.grant);
    const task=await resumed.call({action:'request',id:randomUUID(),text:'Qual ação está disponível?',commit:'a'.repeat(40)});
    await b.client.call({action:'read'},task.entryId,404,a.grant.mandateId);
    expect((await db.query('select 1 from digitap_beta.coop_daily_reads where source_id=$1',[task.entryId])).rowCount).toBe(0);
    const read=await b.client.call({action:'read'},task.entryId);
    expect(read.participant.id).toBe(b.grant.participant.id);
    expect(read.request.participant).toEqual(a.grant.participant);
    await b.client.call({action:'contribute',...resultFor(task.entryId,'Outro mandato.')},task.entryId,404,a.grant.mandateId);
    expect((await db.query('select 1 from public.comentarios_grupo_privado where coop_source_id=$1',[task.entryId])).rowCount).toBe(0);
    await b.client.call({action:'read',participantId:a.grant.participant.id},task.entryId,422);
    await localClient().call({action:'list'},undefined,401);
    const rows=await db.query('select declaration from digitap_beta.coop_browser_requests where activity_id=$1',[activity]);
    expect(rows.rows).toEqual([{declaration:tech},{declaration:tech}]);
    await expect(db.query("update digitap_beta.coop_browser_requests set declaration=null where id=$1",[a.id]))
      .rejects.toMatchObject({code:'23514'});
    await expect(db.query(sql('schema-coop-participant-rollback.sql'))).rejects.toMatchObject({code:'23514'});
    await db.query('rollback');
  });

  it('F. Um rótulo não comprova identidade, modelo, provedor ou acesso', async () => {
    const client=localClient();
    await client.request('GPT',{...tech,participantId:randomUUID()},false,422);
    await client.request('GPT',{...tech,technologyVerified:'true'},false,422);
    await client.request('GPT',{version:'1'},false,422);
    const pending=await client.request('GPT',tech);
    await client.form({action:'request',agent:'GPT',...tech,model:'outro'},409);
    await client.claim(200);
    await client.call({action:'list'},undefined,401);
    await decision(pending,'deny');
    const unverified=await admit('request',{});
    expect(unverified.grant.participant.declared).toBeNull();
    expect(unverified.grant.participant.technologyVerified).toBe(false);
  });

  it('O cliente prepara a finalidade. A pessoa recebe uma única escolha de escopo, sem repetir a admissão',async()=>{
    const client=localClient();
    await client.request('GPT',{purpose:'administrar'},false,422);
    const id=await client.request('GPT',{purpose:'solicitar',...tech});
    expect(await client.form({action:'request',agent:'GPT',purpose:'solicitar',...tech},202)).toContain(id);
    await client.form({action:'request',agent:'GPT',purpose:'responder',...tech},409);
    await expect(prepareDecision(id,'new-response')).rejects.toThrow('Ação indisponível');
    const approve=await prepareDecision(id,'new-request');
    await approve(409,{continuation:'new-response'});
    await approve();
    await client.claim();
    const grant=await client.call({action:'list'});
    expect(grant).toMatchObject({tasks:[],purpose:'solicitar',activityId:activity,agent:'GPT'});
    const changedScope=JSON.stringify({ownerId:owner.id,projectId:project,groupId:group,activityId:randomUUID()});
    vi.stubEnv('DIGITAP_COOP_BROWSER_SCOPE',changedScope);
    await client.call({action:'list'},undefined,404);
    const status=await db.query(`select count(*)::int n,bool_and(m.expira_em<=r.decided_at+interval '24 hours') limited
      from digitap_beta.coop_browser_requests r join public.mandatos_codex_grupo m on m.id=r.mandate_id
      where r.activity_id=$1`,[activity]);
    expect(status.rows).toEqual([{n:1,limited:true}]);
  });

  it('F. O relógio do banco encerra o acesso mesmo com a mesma identidade e sessão',async()=>{
    // Shorten a single disposable fixture grant; no changes to the expiry checks.
    await db.query(`create function digitap_beta.fixture_short() returns trigger language plpgsql as $$
      begin new.expira_em=clock_timestamp()+interval '3 seconds'; return new; end; $$;
      create trigger fixture_short before insert on public.mandatos_codex_grupo
        for each row execute function digitap_beta.fixture_short()`);
    const a=await admit('request');
    await db.query(`drop trigger fixture_short on public.mandatos_codex_grupo;
      drop function digitap_beta.fixture_short()`);
    const work=await a.client.call(task('A expiração é respeitada no retorno?'));
    const session=a.client.resume();
    await db.query('select pg_sleep(greatest(0,extract(epoch from expira_em-clock_timestamp()))) from public.mandatos_codex_grupo where id=$1',
      [a.grant.mandateId]);
    await session.call({action:'list'},undefined,404);
    await session.call({action:'read'},work.entryId,404);
    await session.call(task('Acesso já encerrado.'),undefined,404);
    await session.enter(true,404);
    const panelView=await panel.GET(new Request(panelUrl,{headers:formHeaders}));
    const html=await panelView.text();
    expect(html).toContain('expirada');
    expect(html).not.toContain('sem nova aprovação por tarefa');
    expect((await db.query('select participant_id from digitap_beta.coop_browser_requests where id=$1',[a.id])).rows)
      .toEqual([{participant_id:a.grant.participant.id}]);
  });

  it('B/F. Exige posse e decisão específica para trocar a tecnologia e encerra a autoridade anterior', async () => {
    const a=await admit('request');
    const oldTask=await a.client.call({action:'request',id:randomUUID(),text:'Primeira realização',commit:'a'.repeat(40)});
    const next=a.client.resume();
    const labels={...tech,model:'modelo-seguinte',version:'2'};
    const newId=await next.request('GPT',labels,true);
    await next.form({action:'replace',agent:'GPT',...labels},202);
    await next.form({action:'replace',agent:'GPT',...tech},409);
    await next.call({action:'list',participantId:a.grant.participant.id},undefined,404);
    expect((await next.call({action:'list'})).mandateId).toBe(a.grant.mandateId);
    await decision(newId,'new-request');
    await a.client.call({action:'list'},undefined,404);
    expect(await next.enter()).toContain(newId+': approved');
    await next.claim();
    const changed=await next.call({action:'list'});
    expect(changed).toMatchObject({participant:{id:a.grant.participant.id,client:'GPT',
      declared:{model:labels.model,version:'2'},technologyVerified:false},tasks:[]});
    expect(changed.mandateId).not.toBe(a.grant.mandateId);
    await next.call({action:'read'},oldTask.entryId,404);
    const alternate=next.resume();
    const newer=await alternate.request('Codex',{provider:'fabricante-b',model:'modelo-b'},true);
    await decision(newer,'new-request');
    await next.call({action:'list'},undefined,404);
    await alternate.claim();
    const current=await alternate.call({action:'list'});
    expect(current.participant).toMatchObject({id:a.grant.participant.id,client:'Codex',
      declared:{provider:'fabricante-b',model:'modelo-b'},technologyVerified:false});
    expect(new Set([a.grant.mandateId,changed.mandateId,current.mandateId]).size).toBe(3);
    const history=await db.query(`select r.id,r.replaces_id,r.binding_id,r.status,r.declaration->>'model' model
      from digitap_beta.coop_browser_requests r where r.participant_id=$1 order by r.created_at`,[current.participant.id]);
    expect(history.rows).toMatchObject([{id:a.id,status:'revoked',replaces_id:null,model:tech.model},
      {id:newId,status:'revoked',replaces_id:a.id,model:labels.model},
      {id:newer,status:'approved',replaces_id:newId,model:'modelo-b'}]);
    expect(new Set(history.rows.map(r=>r.binding_id)).size).toBe(3);
    await decision(newer,'revokeRelation');
    await alternate.call({action:'list'},undefined,404);
  });

  it('F. Uma proposta pendente não sobrevive à revogação nem permite mudar a finalidade',async()=>{
    const unknown=localClient();
    await unknown.enter(true,401);
    await unknown.enter();
    await unknown.form({action:'replace',agent:'GPT',...tech},401);
    const a=await admit('response');
    const change=a.client.resume();
    const id=await change.request('GPT',{...tech,version:'3'},true);
    const approve=await prepareDecision(id,'new-response');
    await approve(409,{continuation:'new-request'});
    await approve(409,{replaces:randomUUID()});
    expect((await a.client.call({action:'list'})).mandateId).toBe(a.grant.mandateId);
    await decision(a.id,'revokeRelation');
    await approve(409);
    await expect(prepareDecision(id,'new-response')).rejects.toThrow('Ação indisponível');
    await decision(id,'deny');
    await change.call({action:'list'},undefined,404);
    expect((await db.query('select status,participant_id from digitap_beta.coop_browser_requests where id=$1',[id]))
      .rows).toEqual([{status:'denied',participant_id:null}]);
  });

  it('F. Mesma tecnologia não concede acesso a revisão, resposta de terceiros ou diretório',async()=>{
    const a=await admit('request');
    const b=await admit('response');
    const other=await admit('response');
    const sameLabel=await admit('request');
    const work=await a.client.call(task('O que deve aparecer no cartão de acesso?'));
    await b.client.call({action:'read'},work.entryId);
    const answer=await b.client.call({action:'contribute',...resultFor(work.entryId,'A ação disponível e até quando.')},work.entryId);
    await a.client.call({action:'read'},answer.entryId);
    const review=await a.client.call({action:'contribute',...resultFor(answer.entryId,'Verificado na atividade.')},answer.entryId);
    expect((await other.client.call({action:'list'})).tasks.map((t:{id:string})=>t.id)).toEqual([work.entryId]);
    for(const [client,entry] of [[other.client,answer.entryId],[other.client,review.entryId],
      [sameLabel.client,answer.entryId],[sameLabel.client,work.entryId]] as const){
      await client.call({action:'read'},entry,404);
      expect(await client.inspectRuntime(entry)).toEqual({author:null,visible:false,memory:false,directory:false});
    }
  });

  it('C/D/E. O diário retoma só pelo recibo e uma segunda realização aplica a aprendizagem privada selecionada',async()=>{
    const a=await admit('request');
    const b=await admit('response');
    const proposer=dailyParticipant(a.grant);
    const contributor=dailyParticipant(b.grant);
    const dream='Quero poder reconhecer quem contribuiu sem tomar o modelo declarado por autenticado.';
    const plan='Verifique a origem apresentada ao titular. A evidência precisa distinguir declaração e verificação.';
    const work=await a.client.call(task(dream+' '+plan));
    const [suggestion]=findCapabilityMatches([{
      id:randomUUID(),synthetic:true,subjectId:contributor.subject,subjectName:'Segundo cliente',
      description:'Revisar a apresentação de evidências',category:'tecnologia',conditions:'Somente exemplo local',
      visibility:'publica',status:'ativa',
    }],[{
      id:work.entryId,synthetic:true,activityId:activity,activityTitle:'Ciclo local',targetType:'atividade',
      description:plan,categories:['tecnologia'],conditions:'Escopo individual',visibility:'visivel',status:'aberta',
      ownerSubjectId:proposer.subject,
    }]);
    expect(suggestion).toMatchObject({certainty:'sugestao_nao_confirmada',subjectId:contributor.subject,targetId:activity});
    const start=Date.now();
    const scope={request:work.entryId,activity,project,group,startsAt:start,expiresAt:start+60_000,
      contributor,reviewer:proposer};
    const journal=()=>new StateStore(join(dirname(socket!),activity));
    const rule='Não foi possível verificar o fornecedor ou modelo.';
    const inputs:string[]=[];
    const attempts:string[]=[];
    const ports=(lose:boolean)=>{
      const sender=b.client.resume(),reviewer=a.client.resume();
      return {
        contributor:dailyCooperationPort({
          operate:async(payload:{action:string},source:string,mandate:string)=>{
            attempts.push(payload.action);
            const response=await sender.call(payload,source,200,mandate);
            if(lose&&payload.action==='contribute')throw Error('Resposta perdida depois do commit');
            return response;
          },
          prepare:({request}:{request:{text:string;participant:typeof a.grant.participant}})=>{
            expect(request.text).toContain(plan);
            expect(request.participant.id).toBe(proposer.subject);
            inputs.push(request.text);
            const label=describeTechnology(request.participant.declared);
            expect(label).toContain(tech.model);
            expect(label).toContain(rule);
            expect(request.participant.technologyVerified).toBe(false);
            return {text:'Evidência da verificação local. '+label,commit:'b'.repeat(40)};
          },
        }),
        reviewer:dailyCooperationPort({
          operate:(payload:Record<string,unknown>,source:string,mandate:string)=>reviewer.call(payload,source,200,mandate),
          prepare:({request}:{request:{text:string;participant:typeof b.grant.participant}})=>{
            expect(request.participant.id).toBe(contributor.subject);
            expect(request.text).toContain(rule);
            return {text:'A apresentação está correta. Reaplicar inclusive quando o cliente omitir o modelo. '+rule,
              commit:'c'.repeat(40)};
          },
        }),
      };
    };
    expect(await advanceNativeCooperation(journal(),scope,ports(true))).toEqual({status:'AWAITING_CONTRIBUTION_RECEIPT'});
    const closed=await advanceNativeCooperation(journal(),scope,ports(false));
    expect(closed.status).toBe('WAIT_OWNER_CURATION');
    expect(attempts).toEqual(['read','contribute','recover','confirm']);
    expect(inputs).toHaveLength(1);
    if(!('review' in closed))throw Error('Sem revisão.');
    const {contribution,review}=closed;
    const recorded=journal().read() as ReturnType<StateStore['read']> & {
      nativeCooperation:Record<string,{claims:unknown}>;
    };
    expect(recorded.nativeCooperation[work.entryId].claims).toMatchObject({
      contributor:{entryId:contribution,participant:contributor.subject,source:work.entryId,mandateId:b.grant.mandateId},
      reviewer:{entryId:review,participant:proposer.subject,source:contribution,mandateId:a.grant.mandateId},
    });
    expect(JSON.stringify(recorded)).not.toContain(dream);
    expect((await db.query('select 1 from public.comentarios_grupo_privado where coop_source_id=$1',[work.entryId])).rowCount).toBe(1);

    // Explicit synthetic owner curation, separate from both client mandates.
    const actor=async()=>owner;
    const conversation=createProjectDiscussion({actor,groupId:group});
    const thread=await conversation.read(project,undefined,undefined,activity);
    expect(thread.entries.find(e=>e.id===work.entryId)).toMatchObject({solicitacao_codex:null,participant:{id:proposer.subject}});
    expect(thread.entries.find(e=>e.id===contribution)).toMatchObject({solicitacao_codex:work.entryId,
      participant:{id:contributor.subject}});
    expect(thread.entries.find(e=>e.id===review)?.solicitacao_codex).toBe(contribution);
    const curate=()=>conversation.saveMemory(project,{entryId:review},thread.viewerScope,'https://example.org');
    const memory=await curate();
    expect(await curate()).toEqual({id:memory.id,repeated:true});
    const history=await createMemoryService({actor}).history(memory.id);
    expect(history).toHaveLength(1);
    expect(history[0].public).toBe(false);
    expect(history[0].sources[0].url).toContain(review);
    expect(history[0].text).toContain(rule);
    expect(await b.client.inspectRuntime(contribution)).toMatchObject({visible:true,memory:false});
    journal().commit({...recorded,knowledge:[{source:review,memory:memory.id,version:history[0].version}]},'OWNER_CURATION');

    await decision(b.id,'revokeRelation');
    const back=a.client.resume();
    const prior=await back.call({action:'recover'},contribution);
    expect(prior.entries.map((e:{participant:{id:string}})=>e.participant.id)).toEqual([contributor.subject,proposer.subject]);
    expect(prior.entries[1].text).toBe(history[0].text);
    const c=await admit('response',{});
    expect(c.grant.tasks).toEqual([]);
    await c.client.call({action:'recover'},contribution,404);
    expect(await c.client.inspectRuntime(review)).toEqual({visible:false,memory:false,author:null,directory:false});
    // Release just the criterion explicitly selected by the first author. No automatic sharing of the archive.
    const learned=prior.entries[1].text.split('. ').at(-1);
    expect(learned).toBe(rule);
    const next=await back.call(task('Confira a mensagem sem modelo informado. Critério aprovado — '+learned));
    await b.client.call({action:'read'},next.entryId,404);
    const received=await c.client.call({action:'read'},next.entryId);
    expect(received.request.text).not.toContain('Reaplicar');
    const required=received.request.text.split(' — ')[1];
    const actual=describeTechnology(c.grant.participant.declared);
    expect(actual).toContain(required);
    const delivery=resultFor(next.entryId,'Conferido com indicação ausente. '+actual);
    const continued=await c.client.call({action:'contribute',...delivery},next.entryId);
    expect(await c.client.call({action:'confirm',...delivery},next.entryId)).toEqual({
      status:'CONFIRMADA',entryId:continued.entryId});
    const verified=await back.call({action:'recover'},next.entryId);
    expect(verified.entries[1]).toMatchObject({id:continued.entryId,participant:{id:c.grant.participant.id}});
    expect(verified.entries[1].text).toContain(required);
    expect(inputs).toHaveLength(1);
    expect(journal().read().knowledge).toEqual([{source:review,memory:memory.id,version:1}]);
  });
});
