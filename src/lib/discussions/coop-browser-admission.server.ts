import {answerCommand} from './ale-response';
import 'server-only';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import * as z from 'zod/v4';
import { ActivityError } from '../activities/domain';
import { withTransaction, type Sql } from '../database.server';
import { userClient } from '../supabase/server';
import { requireBetaOwner } from '../beta-admissions/admission.server';
import { access, permittedGroup } from './service.server';
import { cooperationMcpEnabled } from './codex-config';

const uuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const digest = (secret: string) => createHash('sha256').update(secret).digest('hex');
const claimSecret=(secret:string,requestId:string,purpose:string)=>createHmac('sha256',secret)
  .update(`coop-daily-claim-v1:${requestId}:${purpose}`).digest('hex');
export type BrowserAgent = 'Muse/TxAI' | 'GPT' | 'Codex' | 'declarado';

// 'declarado' = cliente nao enumerado, exigindo declaracao tecnica completa
// e vinculo atestado pelo titular. Rotao: ver decideBrowserAdmission/rota.
// Nao cria confianca; a credencia/aceite continuam vindos do titular.
// Reported by the client. Never use a label, network header or model as proof.
const label = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,63}$/).optional();
const requiredLabel = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,63}$/);
const declarationSchema = z.strictObject({ provider:label, model:label, version:label, environment:label })
  .refine(d => Boolean(d.provider || d.model || d.environment) && (!d.version || Boolean(d.model)));
// Mesmo formato e limite (label, 64) das obrigatorias para 'declarado'.
const declarationComplete = z.strictObject({ provider:requiredLabel, model:requiredLabel, version:requiredLabel, environment:requiredLabel })
  .refine(d => Boolean(d.provider || d.model || d.environment) && (!d.version || Boolean(d.model)));
type Declaration = z.infer<typeof declarationSchema>;
const requester = (agent: BrowserAgent): agent is 'Muse/TxAI' | 'GPT' =>
  agent === 'Muse/TxAI' || agent === 'GPT';
type Scope = { ownerId: string; projectId: string; groupId: string; activityId: string };
type Pending = { id: string; session_digest: string; agent: BrowserAgent; group_id: string;
  activity_id: string; status: 'pending'|'approved'|'denied'|'revoked'; claim_deadline: Date; decided_at: Date|null;
  source_id: string|null; continuation_id: string|null; approved_minutes: number|null; mandate_id: string|null;
  binding_id: string|null; reused_binding: boolean; remembered: boolean;
  declaration:Declaration|null; replaces_id:string|null; requested_purpose:'solicitar'|'responder'|'cooperar'|null;
  remembered_digest:string|null; remembered_last_used: Date|null; claimed_at:Date|null };
const unavailable = () => new ActivityError(404, 'Admissão indisponível.');
const conflict = () => new ActivityError(409, 'O pedido já recebeu outra decisão.');

/** Temporary closed-Beta perimeter; no agent or bearer is configured here. */
export function browserAdmissionScope(): Scope | undefined {
  if (!cooperationMcpEnabled()) return;
  return activityResumeScope();
}

/** Read-only human continuity uses the already configured activity binding even while agent ingress is closed. */
export function activityResumeScope(): Scope | undefined {
  const raw = process.env.DIGITAP_COOP_BROWSER_SCOPE;
  if (!raw) return;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    const value = data as Record<string, unknown>;
    if (Object.keys(value).sort().join(',') !== 'activityId,groupId,ownerId,projectId' ||
        ![value.ownerId,value.projectId,value.groupId,value.activityId].every(x => typeof x === 'string' && uuid(x))) return;
    if (String(value.ownerId).toLowerCase() !== process.env.DIGITAP_BETA_OWNER_ID?.toLowerCase()) return;
    return { ownerId:String(value.ownerId).toLowerCase(),projectId:String(value.projectId).toLowerCase(),
      groupId:String(value.groupId).toLowerCase(),activityId:String(value.activityId).toLowerCase() };
  } catch { return; }
}

async function owner(): Promise<string> {
  const { data, error } = await (await userClient()).auth.getUser();
  if (error || !data.user?.email_confirmed_at) throw unavailable();
  return data.user.id;
}

async function checkedOwner(sql: Sql, scope: Scope, actor: string) {
  await requireBetaOwner(sql, actor);
  if (scope.ownerId !== actor) throw unavailable();
  const viewer = await access(sql, actor, scope.projectId, true);
  if (!viewer.titular_projeto || !(await permittedGroup(sql, viewer, scope.projectId, scope.groupId))) throw unavailable();
  const { rows:[activity] } = await sql.query<{title:string}>(`select a.titulo as title from public.atividades a
    where a.id=$1 and a.projeto_id=$2 and a.criada_por_conta_id=$3 and a.criado_por_sujeito_id=$4 for share`,
    [scope.activityId,scope.projectId,viewer.conta_id,viewer.sujeito_id]);
  if (!activity) throw unavailable();
  return {...viewer,activityTitle:activity.title};
}

async function pendingBySecret(sql: Sql, scope: Scope, secret: string, lock=false): Promise<Pending|undefined> {
  if (!/^[a-f0-9]{64}$/.test(secret)) return;
  const { rows:[row] } = await sql.query<Pending>(`select id,session_digest,agent,group_id,activity_id,declaration,replaces_id,requested_purpose,
    status,claim_deadline,decided_at,source_id,continuation_id,approved_minutes,mandate_id,binding_id,reused_binding,
    remembered,remembered_digest,remembered_last_used,claimed_at
    from digitap_beta.coop_browser_requests
    where session_digest=$1 and group_id=$2 and activity_id=$3 ${lock?'for update':''}`,
    [digest(secret),scope.groupId,scope.activityId]);
  return row;
}

async function rememberedBySecret(sql:Sql,scope:Scope,secret:string,lock=false):Promise<Pending|undefined>{
  if(!/^[a-f0-9]{64}$/.test(secret))return;
  const {rows:[row]}=await sql.query<Pending>(`select id,session_digest,agent,group_id,activity_id,declaration,replaces_id,requested_purpose,
    status,claim_deadline,decided_at,source_id,continuation_id,approved_minutes,mandate_id,binding_id,reused_binding,
    remembered,remembered_digest,remembered_last_used,claimed_at
    from digitap_beta.coop_browser_requests
    where remembered_digest=$1 and group_id=$2 and activity_id=$3 ${lock?'for update':''}`,
    [digest(secret),scope.groupId,scope.activityId]);
  return row;
}

// Only a dedicated, active daily relation can attest a change. Revalidate under
// the binding lock at the owner's decision, before retiring the old authority.
async function predecessor(sql:Sql,scope:Scope,proof:{digest:string}|{id:string}) {
  const {rows:[prior]}=await sql.query<{id:string;binding_id:string;mandate_id:string;
    agent:BrowserAgent;declaration:Declaration|null;purpose:string}>(`
    select r.id,r.binding_id,r.mandate_id,r.agent,r.declaration,m.finalidade as purpose
    from digitap_beta.coop_browser_requests r
    join public.vinculos_clientes_coop v on v.id=r.binding_id and v.agente=r.agent
    join public.mandatos_codex_grupo m on m.id=r.mandate_id and m.vinculo_cliente=v.id
      and m.grupo_id=r.group_id and m.agente=r.agent and m.solicitacao_id=r.source_id
    where r.group_id=$1 and r.activity_id=$2 and r.decided_by=$3
      and ${'digest' in proof?'r.remembered_digest=$4':'r.id=$4'}
      and r.status='approved' and r.claimed_at is not null and r.participant_id is not null
      and r.approved_minutes=1440 and r.remembered and r.remembered_digest is not null
      and r.decided_at+interval '24 hours'>clock_timestamp()
      and v.revogado_em is null and v.emissor='digitap-owner-attested-relation-v1'
      and m.revogado_em is null and m.expira_em>clock_timestamp()
      and not exists(select 1 from public.mandatos_codex_grupo other where other.vinculo_cliente=v.id and other.id<>m.id)
      ${'id' in proof?'for update of r,m':''}`,
    [scope.groupId,scope.activityId,scope.ownerId,'digest' in proof?proof.digest:proof.id]);
  if(!prior)throw unavailable();
  return prior;
}

export async function requestBrowserAdmission(scope: Scope, agent: BrowserAgent, secret: string,
  options?:{declaration?:unknown;replaceSecret?:string;purpose?:string;mode?: 'declarado'}) {
  const mode = agent === 'declarado' ? 'declarado' : agent;
  if (mode !== 'declarado' && !['Muse/TxAI','GPT','Codex'].includes(mode)) throw unavailable();
  if (!/^[a-f0-9]{64}$/.test(secret)) throw unavailable();
  const declared=options?.declaration!==undefined?(mode==='declarado'?declarationComplete:declarationSchema).safeParse(options.declaration):undefined;
  const requested=options?.purpose??null;
  if(requested!==null&&!['solicitar','responder','cooperar'].includes(requested))throw new ActivityError(422,'Finalidade indisponível.');
  if(declared&&!declared.success)throw new ActivityError(422,'Confira os dados declarados do cliente.');
  if(mode==='declarado'&&!declared?.success)throw new ActivityError(422,'Declaração completa é obrigatória.');
  const declaration=declared?.data??null;
  const replace=options?.replaceSecret;
  if(replace!==undefined&&(!declaration||!/^[a-f0-9]{64}$/.test(replace)||replace===secret))throw unavailable();
  return withTransaction(async sql => {
    await sql.query('set transaction isolation level read committed');

    // Serialize retries from the same browser session before checking its row.
    await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',
      ['coop-browser-secret:'+digest(secret)]);
    const prior=replace?await predecessor(sql,scope,{digest:digest(replace)}):undefined;
    if(prior&&requested&&requested!==prior.purpose)throw conflict();
    if(prior&&prior.agent===agent&&isDeepStrictEqual(prior.declaration,declaration))throw conflict();
    const previous = await pendingBySecret(sql,scope,secret);
    if (previous && previous.status === 'pending' && previous.agent === agent &&
        previous.replaces_id===(prior?.id??null)&&previous.requested_purpose===requested&&
        isDeepStrictEqual(previous.declaration,declaration)&&
        previous.claim_deadline.getTime() > Date.now()) {
      return { id: previous.id, status: 'pending' as const };
    }
    if (previous) throw conflict();
    if(prior){
      await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',['coop-replacement:'+prior.id]);
      const {rowCount}=await sql.query(`select 1 from digitap_beta.coop_browser_requests
        where replaces_id=$1 and status='pending' and claim_deadline>clock_timestamp()`,[prior.id]);
      if(rowCount)throw conflict();
    }
    await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',
      ['coop-browser-request:'+scope.groupId+':'+agent]);
    const { rows:[count] } = await sql.query<{ n:number }>(`select count(*)::int as n
      from digitap_beta.coop_browser_requests where group_id=$1 and agent=$2
       and status='pending' and claim_deadline>clock_timestamp()`,[scope.groupId,agent]);
    if (count.n >= 3) throw new ActivityError(429,'O limite temporário de pedidos foi atingido.');
    const { rows:[created] } = await sql.query<{ id:string }>(`insert into digitap_beta.coop_browser_requests
      (session_digest,agent,group_id,activity_id,declaration,replaces_id,requested_purpose) values($1,$2,$3,$4,$5,$6,$7) returning id`,
      [digest(secret),mode,scope.groupId,scope.activityId,declaration,prior?.id??null,requested]);
    return { id:created.id,status:'pending' as const };
  });
}

export async function browserAdmissionStatus(scope: Scope, secret: string) {
  return withTransaction(async sql => {
    const row = await pendingBySecret(sql,scope,secret);
    if (!row || row.claim_deadline.getTime() <= Date.now()) return { status:'unavailable' as const };
    return { status:row.status,id:row.id,agent:row.agent,hasDeclaration:Boolean(row.declaration||row.requested_purpose),replacing:Boolean(row.replaces_id) };
  });
}

export async function claimBrowserAdmission(scope: Scope, secret: string) {
  return withTransaction(async sql => {
    const observed=await pendingBySecret(sql,scope,secret);
    if(!observed?.binding_id)throw unavailable();
    const {rows:[relation]}=await sql.query<{revoked:Date|null}>(`select revogado_em as revoked
      from public.vinculos_clientes_coop where id=$1 for share`,[observed.binding_id]);
    if(!relation||relation.revoked)throw unavailable();
    const row = await pendingBySecret(sql,scope,secret,true);
    if (!row || row.status !== 'approved' || row.claim_deadline.getTime() <= Date.now() || !row.mandate_id) throw unavailable();
    if(row.binding_id!==observed.binding_id)throw unavailable();
    const {rows:[grant]} = await sql.query<{ expires:Date }>(`select m.expira_em as expires
      from public.mandatos_codex_grupo m join public.vinculos_clientes_coop v
      on v.id=m.vinculo_cliente and v.agente=m.agente
      where m.id=$1 and ($5::boolean or m.credencial_sha256=$2) and m.grupo_id=$3
        and m.agente=$4 and m.revogado_em is null and v.revogado_em is null
        and m.expira_em>clock_timestamp() for share of m`,
      [row.mandate_id,digest(secret),scope.groupId,row.agent,row.approved_minutes===1440]);
    if (!grant) throw unavailable();
    // A lost HTTP response can be replayed only by the same originating
    // session. The 24h claim returns its original cookie and never creates a
    // second relation or mandate.
    if(row.claimed_at){
      if(row.approved_minutes===1440){
        const rememberedSecret=claimSecret(secret,row.id,'remembered');
        if(row.remembered_digest!==digest(rememberedSecret))throw unavailable();
        return {agent:row.agent,expiresAt:grant.expires.toISOString(),rememberedSecret,daily:true};
      }
      return {agent:row.agent,expiresAt:grant.expires.toISOString(),rememberedSecret:undefined};
    }
    const rememberedSecret=row.remembered?(row.approved_minutes===1440
      ?claimSecret(secret,row.id,'remembered'):randomBytes(32).toString('hex')):undefined;
    await sql.query(`update digitap_beta.coop_browser_requests
      set claimed_at=clock_timestamp(),
          remembered_digest=case when remembered then $2 else null end,
          remembered_last_used=case when remembered then clock_timestamp() else null end
      where id=$1 and claimed_at is null`,[row.id,rememberedSecret?digest(rememberedSecret):null]);
    return { agent:row.agent,expiresAt:grant.expires.toISOString(),rememberedSecret,
      daily:row.approved_minutes===1440 };
  });
}

export async function rememberedBrowserStatus(scope: Scope, secret: string) {
  if (!/^[a-f0-9]{64}$/.test(secret)) return false;
  return withTransaction(async sql => {
    const row=await rememberedBySecret(sql,scope,secret);
    if (!row || row.status!=='approved' || !row.remembered ||
        !row.remembered_last_used || row.remembered_last_used.getTime()<=Date.now()-30*24*60*60*1000 ||
        !row.binding_id || !row.mandate_id ||
        (row.approved_minutes===1440 && (!row.decided_at || row.decided_at.getTime()+86_400_000<=Date.now()))) return false;
    const {rows:[active]}=await sql.query<{expires:Date}>(`select m.expira_em as expires from public.vinculos_clientes_coop v
      join public.mandatos_codex_grupo m on m.vinculo_cliente=v.id and m.agente=v.agente
      where v.id=$1 and m.id=$2 and v.revogado_em is null and m.revogado_em is null
        and v.emissor='digitap-owner-attested-relation-v1'`,[row.binding_id,row.mandate_id]);
    if(!active || (row.approved_minutes===1440&&active.expires.getTime()<=Date.now()))return false;
    return {daily:row.approved_minutes===1440,expiresAt:active.expires.toISOString()};
  });
}

/** Reuse the owner's exact, revocable relation after proving possession of the
 * same browser credential. Each renewal gets a new, short mandate. */
export async function renewBrowserAdmission(scope: Scope, rememberedSecret: string, sessionSecret: string) {
  if (!/^[a-f0-9]{64}$/.test(rememberedSecret) || !/^[a-f0-9]{64}$/.test(sessionSecret) ||
      rememberedSecret === sessionSecret) throw unavailable();
  return withTransaction(async sql => {
    await sql.query('set transaction isolation level read committed');
    const observed=await rememberedBySecret(sql,scope,rememberedSecret);
    if(!observed?.binding_id)throw unavailable();
    const {rows:[relation]}=await sql.query<{revoked:Date|null}>(`select revogado_em as revoked
      from public.vinculos_clientes_coop where id=$1 for update`,[observed.binding_id]);
    if(!relation||relation.revoked)throw unavailable();
    const row = await rememberedBySecret(sql,scope,rememberedSecret,true);
    const daily=row?.approved_minutes===1440;
    if (!row || row.status !== 'approved' || (!daily && !requester(row.agent)) || !row.remembered ||
        (!daily && !row.continuation_id) || !row.source_id || !row.binding_id || !row.mandate_id || !row.remembered_last_used ||
        !Number.isInteger(row.approved_minutes) || (!daily && (row.approved_minutes! < 1 || row.approved_minutes! > 60)) ||
        (daily && (!row.decided_at || row.decided_at.getTime()+86_400_000<=Date.now())) ||
        row.remembered_last_used.getTime() <= Date.now()-30*24*60*60*1000) throw unavailable();
    if(row.binding_id!==observed.binding_id)throw unavailable();
    const {rows:[current]} = await sql.query<{id:string;digest:string;expires:Date;
      revoked:Date|null;relation_revoked:Date|null}>(`select m.id,m.credencial_sha256 as digest,
      m.expira_em as expires,m.revogado_em as revoked,v.revogado_em as relation_revoked
      from public.mandatos_codex_grupo m join public.vinculos_clientes_coop v
        on v.id=m.vinculo_cliente and v.agente=m.agente
      where m.id=$1 and m.grupo_id=$2 and m.agente=$5
        and ($7::boolean or m.finalidade=$6) and m.solicitacao_id=$3 and v.id=$4
        and v.emissor='digitap-owner-attested-relation-v1' for share of m`,
      [row.mandate_id,scope.groupId,row.continuation_id??row.source_id,row.binding_id,row.agent,
        requester(row.agent) ? (row.continuation_id?'revisar':'solicitar') : 'responder',daily]);
    if (!current || current.revoked || current.relation_revoked) throw unavailable();
    if(daily){
      if(current.expires.getTime()<=Date.now())throw unavailable();
      return {agent:row.agent,expiresAt:current.expires.toISOString(),remembered:true,daily:true};
    }
    if (current.digest === digest(sessionSecret)) {
      if (current.expires.getTime() <= Date.now()) throw unavailable();
      return {agent:row.agent,expiresAt:current.expires.toISOString(),remembered:true};
    }
    if (current.expires.getTime() > Date.now()) await sql.query(`update public.mandatos_codex_grupo
      set revogado_em=clock_timestamp() where id=$1 and revogado_em is null`,[current.id]);
    const {rows:[next]} = await sql.query<{id:string;expires:Date}>(`insert into public.mandatos_codex_grupo
      (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
      values($1,$2,$3,least(clock_timestamp()+(case when $5::int=1440 then 15 else $5::int end)*interval '1 minute',$7::timestamptz),$6,$8,$4)
      returning id,expira_em as expires`,
      [scope.groupId,row.continuation_id??row.source_id,digest(sessionSecret),row.binding_id,
        row.approved_minutes,row.agent,new Date(Date.now()+3_600_000),
        requester(row.agent) ? (row.continuation_id?'revisar':'solicitar') : 'responder']);
    await sql.query(`update digitap_beta.coop_browser_requests
      set mandate_id=$2,remembered_last_used=clock_timestamp() where id=$1`,[row.id,next.id]);
    return {agent:row.agent,expiresAt:next.expires.toISOString(),remembered:true};
  });
}

/** The remembered session proves access to one activity mandate. Task selection
 * never issues another mandate or changes the absolute expiry. */
export async function dailyBrowserOperation(scope: Scope, rememberedSecret: string,
  sourceId: string|undefined, input: unknown,
  operate: (authorization:string,input:unknown,mode?:'operation'|'authorize',daily?:{sourceId:string|null;groupId:string;activityId:string;expectedMandate?:string})=>Promise<unknown>,
  expectedMandate?:string) {
  const listing=answerCommand(input)?.action==='aleList'||Boolean(input && typeof input==='object' &&
    Object.keys(input).length===1 && 'action' in input && input.action==='pngList')||Boolean(input && typeof input==='object' && !Array.isArray(input) &&
    Object.keys(input).length===1 && 'action' in input && input.action==='list');
  const creating=Boolean(input&&typeof input==='object'&&'action' in input&&input.action==='request');
  if (!/^[a-f0-9]{64}$/.test(rememberedSecret) || (!listing&&!creating && (!sourceId || !uuid(sourceId))) ||
      (expectedMandate!==undefined&&!uuid(expectedMandate))) throw unavailable();
  return operate(`Bearer ${rememberedSecret}`,input,'operation',{
    sourceId:listing||creating?null:sourceId!.toLowerCase(),groupId:scope.groupId,activityId:scope.activityId,
    ...(expectedMandate?{expectedMandate:expectedMandate.toLowerCase()}:{})});
}

export async function listBrowserAdmissions(scope: Scope) {
  const actor = await owner();
  return withTransaction(async sql => {
    const viewer=await checkedOwner(sql,scope,actor);
    const {rows:requests} = await sql.query<{id:string;agent:BrowserAgent;status:string;created_at:Date;
      declaration:Declaration|null;participant_id:string|null;replaces_id:string|null;prior_agent:BrowserAgent|null;
      requested_purpose:Pending['requested_purpose'];
      prior_participant:string|null;prior_purpose:string|null;prior_declaration:Declaration|null;
      claim_deadline:Date;source_id:string|null;continuation_id:string|null;mandate_id:string|null;binding_id:string|null;remembered:boolean;claimed_at:Date|null;decided_at:Date|null;approved_minutes:number|null;mandate_expires:Date|null;mandate_revoked:Date|null;daily_expires:Date|null;daily_revoked:Date|null;purpose:string|null}>(`select r.id,r.agent,r.status,r.created_at,r.claim_deadline,r.source_id,r.continuation_id,r.mandate_id,r.binding_id,r.remembered,r.claimed_at,r.decided_at,r.approved_minutes,m.expira_em as mandate_expires,m.revogado_em as mandate_revoked,m.finalidade as purpose,
        r.declaration,r.participant_id,r.replaces_id,r.requested_purpose,prior.agent as prior_agent,prior.participant_id as prior_participant,
        prior.declaration as prior_declaration,
        case when prior.status='approved' and prior.claimed_at is not null and predecessor.revogado_em is null
          and predecessor.expira_em>clock_timestamp() and prior.decided_at+interval '24 hours'>clock_timestamp()
          and prior_binding.revogado_em is null then predecessor.finalidade end as prior_purpose,
        case when r.approved_minutes=1440 and m.expira_em is not null then least(m.expira_em,r.decided_at+interval '24 hours') end as daily_expires,
        case when r.approved_minutes=1440 then m.revogado_em end as daily_revoked
      from digitap_beta.coop_browser_requests r
      left join public.mandatos_codex_grupo m on m.id=r.mandate_id and m.grupo_id=r.group_id
      left join digitap_beta.coop_browser_requests prior on prior.id=r.replaces_id
        and prior.group_id=r.group_id and prior.activity_id=r.activity_id
      left join public.mandatos_codex_grupo predecessor on predecessor.id=prior.mandate_id
      left join public.vinculos_clientes_coop prior_binding on prior_binding.id=prior.binding_id
      where r.group_id=$1 and r.activity_id=$2
      order by (r.status='pending' and r.claim_deadline>clock_timestamp()) desc,r.created_at desc limit 20`,[scope.groupId,scope.activityId]);
    const {rows:relations} = await sql.query<{id:string;agent:BrowserAgent;subject:string;request_id:string;remembered_eligible:boolean;active_mandate:boolean;
      participant_id:string|null;declaration:Declaration|null;purpose:string|null;expires:Date|null}>(`
      select v.id,v.agente as agent,v.sujeito_externo as subject,r.id as request_id,
        r.participant_id,r.declaration,daily.finalidade as purpose,
        case when daily.id is not null then least(daily.expira_em,r.decided_at+interval '24 hours') end as expires,
        exists(select 1 from digitap_beta.coop_browser_requests remembered
          join public.mandatos_codex_grupo current on current.id=remembered.mandate_id
            and current.vinculo_cliente=v.id and current.grupo_id=$1
          where remembered.binding_id=v.id and remembered.group_id=$1 and remembered.activity_id=$2
            and remembered.agent=v.agente
            and remembered.status='approved'
            and remembered.remembered and remembered.remembered_digest is not null
            and remembered.claimed_at is not null and remembered.remembered_last_used>clock_timestamp()-interval '30 days'
            and (remembered.approved_minutes<>1440 or
              (current.expira_em>clock_timestamp() and remembered.decided_at+interval '24 hours'>clock_timestamp()))
            and v.emissor='digitap-owner-attested-relation-v1'
            and current.agente=v.agente
            and (remembered.approved_minutes=1440 or current.finalidade=case when remembered.agent='Codex' then 'responder'
              when remembered.continuation_id is null then 'solicitar' else 'revisar' end)
            and current.solicitacao_id=coalesce(remembered.continuation_id,remembered.source_id)
            and current.revogado_em is null) as remembered_eligible,
        exists(select 1 from digitap_beta.coop_browser_requests active_request
          join public.mandatos_codex_grupo active on active.id=active_request.mandate_id
            and active.vinculo_cliente=v.id and active.grupo_id=$1
          where active_request.binding_id=v.id and active_request.group_id=$1
            and active_request.activity_id=$2 and active_request.status='approved'
            and active_request.claimed_at is not null
            and (active_request.approved_minutes<>1440 or active_request.decided_at+interval '24 hours'>clock_timestamp())
            and active.revogado_em is null and active.expira_em>clock_timestamp()) as active_mandate
      from public.vinculos_clientes_coop v
      join lateral (
        select id,participant_id,declaration,mandate_id,decided_at from digitap_beta.coop_browser_requests
        where binding_id=v.id and group_id=$1 and activity_id=$2
          and status in ('approved','revoked')
        order by created_at desc limit 1
      ) r on true
      left join public.mandatos_codex_grupo daily on daily.id=r.mandate_id and daily.vinculo_cliente=v.id
        and r.participant_id is not null and daily.revogado_em is null
      where v.revogado_em is null
      order by v.id`,[scope.groupId,scope.activityId]);
    const {rows:sources} = await sql.query<{id:string;author:string;text:string;created_at:Date}>(`
      select c.id,c.autor_nome as author,c.texto as text,c.criado_em as created_at
      from public.comentarios_grupo_privado c
      join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
      join public.vinculos_clientes_coop v on v.id=m.vinculo_cliente and v.agente=m.agente
      left join public.comentarios_grupo_privado original on original.id=m.solicitacao_id
        and original.grupo_id=m.grupo_id
      -- Exact mandate provenance wins. A rotated mandate without an exact row
      -- is eligible only when one historical admission can have produced it.
      -- Include revoked rows so another admission cannot replace a revoked one.
      left join lateral (select r.id,r.source_id,r.mandate_id,r.remembered,r.status,
          count(*) over () as candidate_count
        from digitap_beta.coop_browser_requests r
        where r.binding_id=m.vinculo_cliente and r.agent=m.agente and r.status in ('approved','revoked')
          and r.claimed_at is not null and r.group_id=c.grupo_id
          and r.activity_id=c.atividade_id and r.continuation_id=m.solicitacao_id
          and r.created_at<=m.criado_em and (r.mandate_id=m.id or r.remembered)
        order by (r.mandate_id=m.id) desc,r.created_at desc limit 1) admission on true
      left join public.mandatos_codex_grupo current_review on current_review.id=admission.mandate_id
        and current_review.vinculo_cliente=m.vinculo_cliente and current_review.agente=m.agente
        and current_review.grupo_id=m.grupo_id and current_review.finalidade='revisar'
        and current_review.solicitacao_id=m.solicitacao_id
      left join public.comentarios_grupo_privado fresh_human on fresh_human.id=admission.source_id
        and fresh_human.grupo_id=c.grupo_id and fresh_human.atividade_id=c.atividade_id
        and fresh_human.tipo='comentario' and fresh_human.mandato_codex_id is null
      where c.grupo_id=$1 and c.atividade_id=$2 and c.tipo='comentario'
        and c.autor_nome=m.agente and m.agente in ('Muse/TxAI','GPT')
        and v.revogado_em is null and (
          (m.finalidade='solicitar' and m.revogado_em is null and original.autor_conta_id=$3
            and original.autor_sujeito_id=$4 and original.atividade_id=$2
            and original.tipo='comentario' and original.mandato_codex_id is null) or
          (m.finalidade='revisar' and admission.status='approved'
            and (admission.mandate_id=m.id or admission.candidate_count=1)
            and ((admission.remembered and current_review.id is not null and current_review.revogado_em is null)
              or (not admission.remembered and m.revogado_em is null))
            and fresh_human.autor_conta_id=$3
            and fresh_human.autor_sujeito_id=$4 and fresh_human.atividade_id=$2))
      order by c.criado_em desc limit 20`,[scope.groupId,scope.activityId,viewer.conta_id,viewer.sujeito_id]);
    const {rows:continuations}=await sql.query<{id:string;text:string;requester:BrowserAgent}>(`
      select c.id,c.texto as text,mm.agente as requester from public.comentarios_grupo_privado c
      join public.mandatos_codex_grupo cm on cm.id=c.mandato_codex_id and cm.grupo_id=c.grupo_id
      join public.comentarios_grupo_privado muse on muse.id=coalesce(c.coop_source_id,cm.solicitacao_id) and muse.grupo_id=c.grupo_id
      join public.mandatos_codex_grupo mm on mm.id=muse.mandato_codex_id and mm.grupo_id=c.grupo_id
      left join public.comentarios_grupo_privado human on human.id=mm.solicitacao_id and human.grupo_id=c.grupo_id
      left join digitap_beta.coop_browser_requests review on review.binding_id=mm.vinculo_cliente
        and review.agent=mm.agente and review.status in ('approved','revoked')
        and review.claimed_at is not null and review.group_id=c.grupo_id
        and review.activity_id=$2 and review.continuation_id=mm.solicitacao_id
        and (review.mandate_id=mm.id or review.remembered)
      left join public.comentarios_grupo_privado fresh_human on fresh_human.id=review.source_id
        and fresh_human.grupo_id=c.grupo_id
      where c.grupo_id=$1 and c.atividade_id=$2 and c.autor_nome='Codex' and c.tipo='comentario'
        and cm.agente='Codex' and cm.finalidade='responder'
        and muse.autor_nome=mm.agente and muse.atividade_id=$2
        and mm.agente in ('Muse/TxAI','GPT') and (
          (mm.finalidade='solicitar' and human.autor_conta_id=$3 and human.autor_sujeito_id=$4
            and human.atividade_id=$2 and human.tipo='comentario') or
          (mm.finalidade='revisar' and fresh_human.autor_conta_id=$3
            and fresh_human.autor_sujeito_id=$4 and fresh_human.atividade_id=$2
            and fresh_human.tipo='comentario' and fresh_human.mandato_codex_id is null))
      order by c.criado_em desc limit 20`,[scope.groupId,scope.activityId,viewer.conta_id,viewer.sujeito_id]);
    return {requests,sources,relations,continuations,activityTitle:viewer.activityTitle};
  });
}

export async function decideBrowserAdmission(scope: Scope, requestId: string,
  action: 'approve'|'deny'|'revoke'|'revokeRelation', sourceId?: string, minutes?: number,
  relationId?: string, continuationId?: string, remembered=false, replacesId?:string) {
  const activityPurpose=continuationId==='new-request'?'solicitar':continuationId==='new-response'?'responder':continuationId==='new-cooperation'?'cooperar':undefined;
  const newActivity=continuationId==='new'||Boolean(activityPurpose);
  if (activityPurpose && (sourceId!=='inline'||minutes!==1440||!remembered||relationId!==undefined)) throw unavailable();
  if (replacesId!==undefined&&(!uuid(replacesId)||!activityPurpose||action!=='approve'))throw unavailable();
  if (!uuid(requestId) || (action === 'approve' && (!sourceId || (sourceId !== 'inline' && !uuid(sourceId)) ||
    !Number.isInteger(minutes) || minutes! < 1 || (minutes! > 480 && minutes!==1440) ||
    (relationId!==undefined&&!uuid(relationId)) ||
    (sourceId==='inline'&&continuationId===undefined) ||
    (continuationId!==undefined&&!newActivity&&(!uuid(continuationId)||continuationId===sourceId)) ||
    (newActivity&&sourceId!=='inline') ||
    (remembered&&minutes!==1440&&(!continuationId||continuationId==='new'||minutes!>60)) ||
    (minutes===1440&&!remembered)))) throw unavailable();
  const activityAdmission=sourceId==='inline'&&newActivity&&minutes===1440&&remembered;
  if(sourceId==='inline'&&newActivity)continuationId=undefined;
  const actor = await owner();
  try { return await withTransaction(async sql => {
    const viewer = await checkedOwner(sql,scope,actor);
    let lockedBinding:string|undefined;
    if(action==='revokeRelation'||action==='revoke'){
      const {rows:[candidate]}=await sql.query<{binding_id:string|null}>(`select binding_id
        from digitap_beta.coop_browser_requests where id=$1 and group_id=$2 and activity_id=$3`,
        [requestId,scope.groupId,scope.activityId]);
      if(!candidate?.binding_id)throw unavailable();
      const {rowCount}=await sql.query(`select 1 from public.vinculos_clientes_coop
        where id=$1 for update`,[candidate.binding_id]);
      if(rowCount!==1)throw unavailable();
      lockedBinding=candidate.binding_id;
    }else if(replacesId){
      const {rows:[binding]}=await sql.query<{id:string}>(`select v.id from public.vinculos_clientes_coop v
        join digitap_beta.coop_browser_requests prior on prior.binding_id=v.id
        where prior.id=$1 and prior.group_id=$2 and prior.activity_id=$3 for update of v`,
        [replacesId,scope.groupId,scope.activityId]);
      if(!binding)throw unavailable();
      lockedBinding=binding.id;
    }else if(action==='approve'&&relationId){
      const {rowCount}=await sql.query(`select 1 from public.vinculos_clientes_coop v
        join digitap_beta.coop_browser_requests prior on prior.binding_id=v.id
        join digitap_beta.coop_browser_requests target on target.id=$1
        where v.id=$2 and v.agente=target.agent and v.emissor='digitap-owner-attested-relation-v1'
          and v.revogado_em is null and prior.group_id=$3 and prior.activity_id=$4
          and prior.participant_id is null
          and prior.agent=target.agent and prior.status in ('approved','revoked')
          and target.group_id=$3 and target.activity_id=$4 for share of v`,
        [requestId,relationId,scope.groupId,scope.activityId]);
      if(!rowCount)throw unavailable();
      lockedBinding=relationId;
    }
    const {rows:[row]} = await sql.query<Pending>(`select id,session_digest,agent,group_id,activity_id,declaration,replaces_id,requested_purpose,
      status,claim_deadline,decided_at,source_id,continuation_id,approved_minutes,mandate_id,binding_id,reused_binding,
      remembered,remembered_digest,remembered_last_used,claimed_at
      from digitap_beta.coop_browser_requests where id=$1 and group_id=$2 and activity_id=$3 for update`,
      [requestId,scope.groupId,scope.activityId]);
    if (!row) throw unavailable();
    if (action === 'deny') {
      if (row.status === 'denied') return {status:'denied' as const};
      if (row.status !== 'pending') throw conflict();
      await sql.query(`update digitap_beta.coop_browser_requests
        set status='denied',decided_by=$2,decided_at=clock_timestamp() where id=$1`,[requestId,actor]);
      return {status:'denied' as const};
    }
    if (action === 'revokeRelation') {
      if (!row.binding_id || row.binding_id!==lockedBinding || row.status==='pending' || row.status==='denied') throw conflict();
      await sql.query(`update public.vinculos_clientes_coop set revogado_em=clock_timestamp()
        where id=$1 and revogado_em is null`,[row.binding_id]);
      await sql.query(`update public.mandatos_codex_grupo set revogado_em=clock_timestamp()
        where vinculo_cliente=$1 and revogado_em is null`,[row.binding_id]);
      await sql.query(`update digitap_beta.coop_browser_requests set status='revoked'
        where binding_id=$1 and status='approved'`,[row.binding_id]);
      return {status:'revoked' as const};
    }
    if (action === 'revoke') {
      if(row.binding_id!==lockedBinding)throw unavailable();
      if (row.status === 'revoked') return {status:'revoked' as const};
      if (row.status !== 'approved' || !row.mandate_id) throw conflict();
      await sql.query(`update public.mandatos_codex_grupo set revogado_em=clock_timestamp()
        where id=$1 and revogado_em is null`,[row.mandate_id]);
      await sql.query(`update digitap_beta.coop_browser_requests set status='revoked' where id=$1`,[requestId]);
      return {status:'revoked' as const};
    }
    if(row.replaces_id!==(replacesId??null))throw conflict();
    if(row.requested_purpose&&row.requested_purpose!==activityPurpose)throw conflict();
    const requestedPurpose=activityPurpose??(requester(row.agent)?(continuationId?'revisar':'solicitar'):'responder');
    if(row.status==='approved'&&sourceId==='inline'){
      const {rows:[existing]}=await sql.query<{purpose:string}>(
        'select finalidade as purpose from public.mandatos_codex_grupo where id=$1 and grupo_id=$2',
        [row.mandate_id,scope.groupId]);
      if(existing?.purpose!==requestedPurpose)throw conflict();
    }
    if (row.status === 'approved' && (sourceId === 'inline' ? Boolean(row.source_id) : row.source_id === sourceId) &&
      row.continuation_id === (continuationId ?? null) && row.approved_minutes === minutes &&
      row.remembered === remembered &&
      (row.reused_binding ? relationId===row.binding_id : relationId===undefined)) {
      return {status:'approved' as const};
    }
    if (row.status !== 'pending' || row.claim_deadline.getTime() <= Date.now()) throw conflict();
    if(replacesId){
      const prior=await predecessor(sql,scope,{id:replacesId});
      if(prior.binding_id!==lockedBinding||prior.purpose!==activityPurpose)throw unavailable();
      // This is a new decision. Revoke the predecessor and create a separate
      // binding + mandate in one transaction, with no transfer of earlier reads.
      await sql.query('update public.vinculos_clientes_coop set revogado_em=clock_timestamp() where id=$1',[prior.binding_id]);
      await sql.query('update public.mandatos_codex_grupo set revogado_em=clock_timestamp() where id=$1',[prior.mandate_id]);
      await sql.query("update digitap_beta.coop_browser_requests set status='revoked' where id=$1",[prior.id]);
    }
    if (minutes! > (row.agent === 'Codex' ? 480 : 60) && minutes!==1440) throw unavailable();
    if (sourceId === 'inline') {
      if (!requester(row.agent) && !activityAdmission) throw unavailable();
      const agent=row.agent;
      const text=activityPurpose==='cooperar'
        ? `Autorizo ${agent} a solicitar e responder a novas solicitações de outros participantes autorizados nesta atividade ${scope.activityId} (${viewer.activityTitle}) durante 24 horas. Pode recuperar suas solicitações, respostas e recibos; não pode ler histórico anterior, responder às próprias solicitações, publicar ou admitir terceiros. Autoria própria, sessão retomável dentro do mesmo prazo e revogação a qualquer momento. Pedido ${requestId}.`
        : activityPurpose==='responder'||(!activityPurpose&&!requester(agent))
        ? `Autorizo ${agent} a responder ao trabalho nesta atividade ${scope.activityId} (${viewer.activityTitle}) durante 24 horas. Pode ler novas solicitações do titular e novas solicitações de ${activityPurpose?'participantes autorizados':'GPT/Muse'} nesta atividade após esta aprovação, responder e recuperar seus recibos. Não pode ler o histórico anterior, publicar ou admitir participantes. Autoria própria, sessão retomável dentro do mesmo prazo e revogação a qualquer momento. Pedido ${requestId}.`
        : continuationId
        ? `Autorizo ${agent}, nesta atividade ${scope.activityId} (${viewer.activityTitle}), a recuperar somente o par histórico associado à resposta Codex ${continuationId}${minutes===1440?' e respostas Codex produzidas nesta atividade após esta aprovação':''} e continuar o trabalho com autoria própria. Pedido ${requestId}. ${minutes===1440?'Mandato de até 24 horas':'Mandato inicial de até '+minutes+' minutos'}. ${remembered?minutes===1440?'Autorizo uma sessão revogável deste cliente, sob o mesmo mandato da atividade, somente dentro destas 24 horas; posso encerrar seu acesso no DigItap.':'Autorizo lembrar este cliente por até 30 dias sem uso, com credencial distinta da operacional e novos mandatos de 60 minutos mediante prova de posse; posso revogar a relação e todos os mandatos no DigItap.':'Não autorizo relação lembrada; nova sessão exige admissão individual.'}`
        : `Autorizo ${agent} a solicitar trabalho somente nesta atividade ${scope.activityId} (${viewer.activityTitle}), por até ${minutes} minutos, autoria própria e revogação. Pedido ${requestId}. ${minutes===1440?'Pode criar várias solicitações próprias, ler novas solicitações do titular nesta atividade após a aprovação, e recuperar suas contribuições e respostas; não pode ler comentários históricos anteriores.':'Sem recuperação do histórico.'} ${remembered?'Este cliente poderá retomar a sessão somente dentro destas 24 horas; posso revogar a relação e todos os mandatos.':'Sem relação lembrada.'}`;
      // Explicit daily purpose links consent to this admission using the existing operation ID.
      // Legacy consents retain their original linkage and do not inherit broader roles.
      const {rows:[created]}=await sql.query<{id:string}>(`insert into public.comentarios_grupo_privado
        (grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto,atividade_id)
        values($1,$2,$3,$4,$5,'comentario',$6,$7) returning id`,
        [scope.groupId,viewer.conta_id,viewer.sujeito_id,viewer.nome_publico,activityPurpose?requestId:randomUUID(),
          replacesId?text+' Troca autorizada com encerramento do vínculo anterior. Preservo a autoria, sem transferir acesso ao histórico.':text,
          scope.activityId]);
      sourceId=created.id;
    }
    const {rows:[source]} = await sql.query<{author:string;subject_id:string|null;account_id:string|null;
      mandate_id:string|null;agent:string|null;revoked:Date|null;
      binding_id:string|null;binding_revoked:Date|null;origin_subject:string|null;origin_activity:string|null;origin_type:string|null;origin_mandate:string|null;rotated_review:boolean;review_provenance:boolean}>(`
      select c.autor_nome as author,c.autor_sujeito_id as subject_id,c.autor_conta_id as account_id,
        c.mandato_codex_id as mandate_id,m.agente as agent,m.revogado_em as revoked,
        v.id as binding_id,v.revogado_em as binding_revoked,
        (m.finalidade<>'revisar' or (admission.status='approved'
          and (admission.mandate_id=m.id or admission.candidate_count=1))) as review_provenance,
        (m.finalidade in ('revisar','solicitar') and admission.remembered and admission.status='approved'
          and (admission.mandate_id=m.id or admission.candidate_count=1)
          and current_review.id is not null
          and current_review.revogado_em is null) as rotated_review,
        case when m.finalidade='revisar' then fresh_human.autor_sujeito_id
          else original.autor_sujeito_id end as origin_subject,
        case when m.finalidade='revisar' then fresh_human.atividade_id
          else original.atividade_id end as origin_activity,
        case when m.finalidade='revisar' then fresh_human.tipo
          else original.tipo end as origin_type,
        case when m.finalidade='revisar' then fresh_human.mandato_codex_id
          else original.mandato_codex_id end as origin_mandate
      from public.comentarios_grupo_privado c
      left join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
      left join public.vinculos_clientes_coop v on v.id=m.vinculo_cliente and v.agente=m.agente
      left join public.comentarios_grupo_privado original on original.id=m.solicitacao_id
        and original.grupo_id=m.grupo_id
      left join lateral (select r.id,r.source_id,r.mandate_id,r.remembered,r.status,
          count(*) over () as candidate_count
        from digitap_beta.coop_browser_requests r
        where r.binding_id=m.vinculo_cliente and r.agent=m.agente and r.status in ('approved','revoked')
          and r.claimed_at is not null and r.group_id=c.grupo_id
          and r.activity_id=c.atividade_id
          and (r.continuation_id=m.solicitacao_id or
            (m.finalidade='solicitar' and r.source_id=m.solicitacao_id))
          and r.created_at<=m.criado_em and (r.mandate_id=m.id or r.remembered)
        order by (r.mandate_id=m.id) desc,r.created_at desc limit 1) admission on true
      left join public.mandatos_codex_grupo current_review on current_review.id=admission.mandate_id
        and current_review.vinculo_cliente=m.vinculo_cliente and current_review.agente=m.agente
        and current_review.grupo_id=m.grupo_id and current_review.finalidade=m.finalidade
        and current_review.solicitacao_id=m.solicitacao_id
      left join public.comentarios_grupo_privado fresh_human on fresh_human.id=admission.source_id
        and fresh_human.grupo_id=c.grupo_id and fresh_human.atividade_id=c.atividade_id
        and fresh_human.tipo='comentario' and fresh_human.mandato_codex_id is null
      where c.id=$1 and c.grupo_id=$2 and c.atividade_id=$3 and c.tipo='comentario' for share of c`,
      [sourceId,scope.groupId,scope.activityId]);
    if (!source) throw unavailable();
    if (requester(row.agent) || activityAdmission) {
      if (source.account_id !== viewer.conta_id || source.subject_id !== viewer.sujeito_id || source.mandate_id) throw unavailable();
      if (continuationId) {
        // The owner selects an exact historical pair. Neither the declared agent
        // name nor text in the fresh human source grants access to group history.
        const {rows:[prior]} = await sql.query<{id:string}>(`
          select c.id from public.comentarios_grupo_privado c
          join public.mandatos_codex_grupo cm on cm.id=c.mandato_codex_id and cm.grupo_id=c.grupo_id
          join public.comentarios_grupo_privado muse on muse.id=coalesce(c.coop_source_id,cm.solicitacao_id) and muse.grupo_id=c.grupo_id
          join public.mandatos_codex_grupo mm on mm.id=muse.mandato_codex_id and mm.grupo_id=c.grupo_id
          left join public.comentarios_grupo_privado human on human.id=mm.solicitacao_id and human.grupo_id=c.grupo_id
          left join digitap_beta.coop_browser_requests review on review.binding_id=mm.vinculo_cliente
            and review.agent=mm.agente and review.status in ('approved','revoked')
            and review.claimed_at is not null and review.group_id=c.grupo_id
            and review.activity_id=$3 and review.continuation_id=mm.solicitacao_id
            and (review.mandate_id=mm.id or review.remembered)
          left join public.comentarios_grupo_privado fresh_human on fresh_human.id=review.source_id
            and fresh_human.grupo_id=c.grupo_id
          where c.id=$1 and c.grupo_id=$2 and c.atividade_id=$3 and c.autor_nome='Codex'
            and cm.agente='Codex' and cm.finalidade='responder'
            and muse.autor_nome=$7 and muse.atividade_id=$3
            and mm.agente=$7 and (
              (mm.finalidade='solicitar' and human.autor_conta_id=$4 and human.autor_sujeito_id=$5
                and human.atividade_id=$3 and human.tipo='comentario' and human.id<>$6) or
              (mm.finalidade='revisar' and fresh_human.autor_conta_id=$4
                and fresh_human.autor_sujeito_id=$5 and fresh_human.atividade_id=$3
                and fresh_human.tipo='comentario' and fresh_human.mandato_codex_id is null
                and fresh_human.id<>$6))`,
          [continuationId,scope.groupId,scope.activityId,viewer.conta_id,viewer.sujeito_id,sourceId,row.agent]);
        if (!prior) throw unavailable();
      }
    } else if (!['Muse/TxAI','GPT'].includes(source.author) || !source.mandate_id ||
      source.agent !== source.author || !source.review_provenance ||
      (source.revoked && !source.rotated_review) || !source.binding_id || source.binding_revoked || source.origin_subject !== viewer.sujeito_id ||
      source.origin_activity !== scope.activityId || source.origin_type !== 'comentario' ||
      source.origin_mandate !== null) throw unavailable();
    if (!requester(row.agent) && (continuationId || (remembered && minutes!==1440))) throw unavailable();
    if(relationId&&lockedBinding!==relationId)throw unavailable();
    let bindingId=relationId;
    if(bindingId){
      const {rows:[existing]}=await sql.query<{id:string}>(`select v.id from public.vinculos_clientes_coop v
        join digitap_beta.coop_browser_requests prior on prior.binding_id=v.id
        where v.id=$1 and v.agente=$2 and v.emissor='digitap-owner-attested-relation-v1'
          and v.revogado_em is null and prior.group_id=$3 and prior.activity_id=$4
          and prior.agent=$2 and prior.status in ('approved','revoked') for share of v`,
        [bindingId,row.agent,scope.groupId,scope.activityId]);
      if(!existing)throw unavailable();
    }else{
      const {rows:[binding]} = await sql.query<{id:string}>(`insert into public.vinculos_clientes_coop
        (agente,emissor,sujeito_externo) values($1,'digitap-owner-attested-relation-v1',$2) returning id`,
        [row.agent,randomUUID()]);
      bindingId=binding.id;
    }
    const {rows:[mandate]} = await sql.query<{id:string}>(`insert into public.mandatos_codex_grupo
      (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
      values($1,$2,$3,least(clock_timestamp()+($4::int*interval '1 minute'),$5::timestamptz),$6,$7,$8)
      returning id`,[scope.groupId,continuationId??sourceId,
        minutes===1440?digest(randomBytes(32).toString('hex')):row.session_digest,minutes,
        row.agent === 'Codex' ? new Date(Date.now()+(minutes===1440?86_400_000:28_800_000)) : new Date(Date.now()+(minutes===1440?86_400_000:3_600_000)),
        row.agent,activityPurpose??(requester(row.agent) ? (continuationId ? 'revisar':'solicitar'):'responder'),bindingId]);
    await sql.query(`update digitap_beta.coop_browser_requests set status='approved',source_id=$2,
      continuation_id=$8,binding_id=$3,reused_binding=$7,mandate_id=$4,
      decided_by=$5,decided_at=clock_timestamp(),approved_minutes=$6,remembered=$9 where id=$1`,
      [requestId,sourceId,bindingId,mandate.id,actor,minutes,Boolean(relationId),continuationId??null,remembered]);
    return {status:'approved' as const};
  }); } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === '23505') throw conflict();
    throw error;
  }
}

// An explicit owner decision for one local answer. No tools, file edits or merge.
export async function localAnswers(decision?: {
  action:'authorize'|'revoke'; mandate:string; source:string; hash:string; commit:string;
}) {
  const scope=browserAdmissionScope();
  if(!scope || process.env.DIGITAP_ALE_LOCAL_RESPONSE!=='enabled')throw unavailable();
  const actor=await owner();
  return withTransaction(async sql=>{
    await checkedOwner(sql,scope,actor);
    if(decision?.action==='revoke'){
      await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',
        ['coop-daily-result:'+decision.mandate+':'+decision.source]);
      const revoked=await sql.query(`update digitap_beta.ale_local_response set revoked_at=clock_timestamp()
        where owner_id=$1 and activity_id=$2 and group_id=$3 and mandate_id=$4 and source_id=$5
          and revoked_at is null`,[actor,scope.activityId,scope.groupId,decision.mandate,decision.source]);
      if(revoked.rowCount!==1)throw conflict();
      return [];
    }
    const {rows}=await sql.query<{mandate:string;participant:string;source:string;body:string;
      expires:Date;approved:boolean;reserved:boolean;revoked:boolean;answered:boolean;commit:string|null}>(`
      select r.mandate_id as mandate,r.participant_id as participant,c.id as source,c.texto as body,
        least(m.expira_em,r.decided_at+interval '24 hours') as expires,
        g.id is not null as approved,g.attempt_id is not null as reserved,g.revoked_at is not null as revoked,
        g.base_commit as commit,exists(select 1 from public.comentarios_grupo_privado a
          where a.coop_source_id=c.id and a.mandato_codex_id=r.mandate_id) as answered
      from digitap_beta.coop_browser_requests r join public.mandatos_codex_grupo m on m.id=r.mandate_id
      join public.vinculos_clientes_coop v on v.id=r.binding_id and v.id=m.vinculo_cliente
      join public.comentarios_grupo_privado c on c.grupo_id=r.group_id and c.atividade_id=r.activity_id
      left join digitap_beta.ale_local_response g on g.source_id=c.id
      where r.group_id=$1 and r.activity_id=$2 and r.agent='declarado' and r.status='approved'
        and r.claimed_at is not null and r.participant_id is not null and r.approved_minutes=1440
        and r.declaration->>'provider'='llama-uds' and r.declaration->>'model'='qwen2.5-coder-3b'
        and m.finalidade='responder' and m.grupo_id=r.group_id and v.revogado_em is null
        and m.revogado_em is null and least(m.expira_em,r.decided_at+interval '24 hours')>clock_timestamp()
        and c.tipo='comentario' and c.criado_em>=r.decided_at and c.coop_source_id is null and c.mandato_codex_id is distinct from m.id
        and (g.id is null or g.mandate_id=r.mandate_id)
      order by c.criado_em,c.id for share of r,m,v,c`,[scope.groupId,scope.activityId]);
    if(!decision)return rows.map(row=>({...row,hash:digest(row.body)}));
    const row=rows.find(x=>x.source===decision.source&&x.mandate===decision.mandate);
    if(decision.action!=='authorize'||!row||row.approved||row.answered||digest(row.body)!==decision.hash||
       !/^[a-f0-9]{40}$/.test(decision.commit))throw conflict();
    await sql.query(`insert into digitap_beta.ale_local_response
      (mandate_id,participant_id,source_id,activity_id,group_id,owner_id,source_sha,base_commit,executor,expires_at)
      values($1,$2,$3,$4,$5,$6,$7,$8,'llama-uds',$9)`,
      [row.mandate,row.participant,row.source,scope.activityId,scope.groupId,actor,decision.hash,decision.commit,row.expires]);
    return [];
  });
}

/** Register the owner's private attachment and its activity request atomically. */
export async function requestLogoProposal(form: FormData) {
  const scope=activityResumeScope(), base=process.env.DIGITAP_ALE_LOGO_BASE;
  if(process.env.DIGITAP_ALE_LOGO!=='enabled'||!scope||!base||!/^[a-f0-9]{40}$/.test(base))throw unavailable();
  const actor=await owner();
  const text=form.get('intent'), file=form.get('png');
  if(typeof text!=='string'||!text.trim()||text.length>500||
      !(file instanceof File)||file.type!=='image/png'||file.size<46||file.size>786432)
    throw new ActivityError(422,'Informe a solicitação e anexe um PNG de até 768 KiB.');
  const png=Buffer.from(await file.arrayBuffer());
  if(!png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
    throw new ActivityError(422,'O arquivo precisa ser um PNG válido.');
  const sharp=(await import('sharp')).default;
  const image=sharp(png,{limitInputPixels:4_000_000,failOn:'error'});
  const meta=await image.metadata().catch(()=>null);
  if(meta?.format!=='png'||(meta.pages??1)!==1||
    !await image.stats().then(()=>true,()=>false))
    throw new ActivityError(422,'O arquivo precisa ser um PNG válido.');
  const hash=createHash('sha256').update(png).digest('hex');
  return withTransaction(async sql=>{
    const viewer=await checkedOwner(sql,scope,actor);
    const {rows:[source]}=await sql.query<{id:string}>(`insert into public.comentarios_grupo_privado
      (grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto,atividade_id)
      values($1,$2,$3,$4,$5,'decisao',$6,$7) returning id`,
      [scope.groupId,viewer.conta_id,viewer.sujeito_id,viewer.nome_publico,randomUUID(),'Preparar proposta de logo: '+text.trim(),scope.activityId]);
    await sql.query(`insert into digitap_beta.logo_request_attachment
      (source_id,activity_id,owner_id,png,sha256,base_commit) values($1,$2,$3,$4,$5,$6)`,
      [source.id,scope.activityId,actor,png,hash,base]);
    return source.id;
  });
}

/** Only the activity owner may bind a stored PNG to a claimed PNG executor. */
export async function logoProposalAuthority(source?: string) {
  const scope=activityResumeScope();
  if(process.env.DIGITAP_ALE_LOGO!=='enabled'||!scope||(source!==undefined&&!uuid(source)))throw unavailable();
  const actor=await owner();
  const online=source!==undefined&&process.env.DIGITAP_PNG_ONLINE==='enabled';
  const ref=process.env.DIGITAP_LOGO_WORKFLOW_REF, token=process.env.DIGITAP_LOGO_ACTIONS_TOKEN;
  const sha=process.env.DIGITAP_ALE_LOGO_BASE;
  if(online&&(
    process.env.VERCEL_ENV!=='preview'||!ref?.startsWith('candidate/astra-logo-online-')||
    !/^[a-z0-9/-]+$/.test(ref)||!token||!sha||!/^[a-f0-9]{40}$/.test(sha)))throw unavailable();
  const authorized=await withTransaction(async sql=>{
    await checkedOwner(sql,scope,actor);
    if(source){
      const result=await sql.query(`insert into digitap_beta.ale_local_response
        (mandate_id,participant_id,source_id,activity_id,group_id,owner_id,source_sha,base_commit,executor,expires_at)
        select m.id,r.participant_id,a.source_id,a.activity_id,c.grupo_id,a.owner_id,
          a.sha256,a.base_commit,'png',least(m.expira_em,r.decided_at+interval '24 hours')
        from digitap_beta.logo_request_attachment a
        join public.comentarios_grupo_privado c on c.id=a.source_id and c.atividade_id=a.activity_id
        join digitap_beta.coop_browser_requests r on r.activity_id=a.activity_id and r.group_id=c.grupo_id
        join public.mandatos_codex_grupo m on m.id=r.mandate_id and m.grupo_id=r.group_id
        join public.vinculos_clientes_coop v on v.id=r.binding_id and v.id=m.vinculo_cliente
        where a.source_id=$1 and a.owner_id=$2 and a.activity_id=$3 and c.grupo_id=$4
          and c.tipo='decisao' and r.agent='declarado' and m.agente=r.agent
          and r.status='approved' and r.claimed_at is not null
          and r.approved_minutes=1440 and r.participant_id is not null
          and r.declaration->>'provider'='digitap-png'
          and m.finalidade='responder' and m.revogado_em is null and v.revogado_em is null
          and least(m.expira_em,r.decided_at+interval '24 hours')>clock_timestamp()+interval '150 seconds'
          and c.criado_em>=r.decided_at and (not $5::boolean or a.base_commit=$6)
        order by r.decided_at desc,r.id limit 1
        on conflict (source_id) do nothing`,[source,actor,scope.activityId,scope.groupId,online,sha??null]);
      if(result.rowCount!==1)throw conflict();
      return [];
    }
    const {rows}=await sql.query<{source:string;intent:string;authorized:boolean;commit:string|null;review:string|null}>(`
      select a.source_id as source,c.texto as intent,g.id is not null as authorized,
        result.evidencia_commit as commit,a.review
      from digitap_beta.logo_request_attachment a
      join public.comentarios_grupo_privado c on c.id=a.source_id and c.atividade_id=a.activity_id
      left join digitap_beta.ale_local_response g on g.source_id=a.source_id and g.executor='png'
      left join public.comentarios_grupo_privado result on result.coop_source_id=a.source_id
        and result.atividade_id=a.activity_id and result.grupo_id=c.grupo_id and result.mandato_codex_id=g.mandate_id
      where a.owner_id=$1 and a.activity_id=$2 and c.grupo_id=$3
      order by c.criado_em desc limit 20`,[actor,scope.activityId,scope.groupId]);
    return rows;
  });
  if(online){
    // The committed owner grant is the durable intent. If the transport result
    // is ambiguous, this action cannot dispatch again for the same source.
    try {
      const response=await fetch('https://api.github.com/repos/MMaia-jr/digitap/actions/workflows/digitap-logo-hosted-preflight.yml/dispatches',{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
        headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json',
          'Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},
        body:JSON.stringify({ref,inputs:{source}}),
      });
      if(response.status!==204)throw conflict();
    } catch {
      throw new ActivityError(503,'Autorização guardada. O disparo precisa de reconciliação antes de repetir.');
    }
  }
  return authorized;
}


export async function reviewLogoProposal(source:string, commit:string, decision:'approved'|'rejected') {
  const scope=activityResumeScope();
  if(process.env.DIGITAP_ALE_LOGO!=='enabled'||!scope||!uuid(source)||!/^[a-f0-9]{40}$/.test(commit)||
    !['approved','rejected'].includes(decision))throw unavailable();
  const actor=await owner();
  return withTransaction(async sql=>{
    await checkedOwner(sql,scope,actor);
    const applied=await sql.query(`update digitap_beta.logo_request_attachment a
      set review=$5,reviewed_commit=$6,reviewed_at=clock_timestamp()
      where a.source_id=$1 and a.activity_id=$2 and a.owner_id=$3 and a.review is null
      and exists (select 1 from digitap_beta.ale_local_response g
        join public.comentarios_grupo_privado c on c.coop_source_id=g.source_id
         and c.atividade_id=g.activity_id and c.grupo_id=g.group_id and c.mandato_codex_id=g.mandate_id
        where g.source_id=a.source_id and g.activity_id=a.activity_id and g.group_id=$4
         and g.owner_id=a.owner_id and g.executor='png' and g.attempt_id is not null
         and c.evidencia_commit=$6 and c.evidencia_commit<>a.base_commit)`,
      [source,scope.activityId,actor,scope.groupId,decision,commit]);
    if(applied.rowCount!==1)throw conflict();
  });
}

export async function logoProposalPng(source:string) {
  const scope=activityResumeScope();
  if(process.env.DIGITAP_ALE_LOGO!=='enabled'||!scope||!uuid(source))throw unavailable();
  const actor=await owner();
  return withTransaction(async sql=>{
    await checkedOwner(sql,scope,actor);
    const {rows:[row]}=await sql.query<{png:Buffer;sha256:string}>(`
      select a.png,a.sha256 from digitap_beta.logo_request_attachment a
      join public.comentarios_grupo_privado c on c.id=a.source_id and c.atividade_id=a.activity_id
      where a.source_id=$1 and a.activity_id=$2 and a.owner_id=$3 and c.grupo_id=$4`,
      [source,scope.activityId,actor,scope.groupId]);
    if(!row||createHash('sha256').update(row.png).digest('hex')!==row.sha256)throw unavailable();
    return row.png;
  });
}


export async function recoverLogoCommitObject(source:string) {
  const scope=activityResumeScope();
  if(process.env.DIGITAP_ALE_LOGO!=='enabled'||!scope||!uuid(source))throw unavailable();
  const actor=await owner();
  return withTransaction(async sql=>{
    await checkedOwner(sql,scope,actor);
    const {rows:[row]}=await sql.query<{object:Buffer;commit:string;base:string;sha256:string}>(`
      select a.commit_object as object,c.evidencia_commit as commit,a.base_commit as base,a.sha256
      from digitap_beta.logo_request_attachment a
      join digitap_beta.ale_local_response g on g.source_id=a.source_id and g.activity_id=a.activity_id
        and g.owner_id=a.owner_id and g.executor='png' and g.group_id=$4 and g.attempt_id is not null
      join public.comentarios_grupo_privado c on c.coop_source_id=a.source_id and c.atividade_id=a.activity_id
        and c.grupo_id=g.group_id and c.mandato_codex_id=g.mandate_id
      where a.source_id=$1 and a.activity_id=$2 and a.owner_id=$3 and a.commit_object is not null`,
      [source,scope.activityId,actor,scope.groupId]);
    if(!row||createHash('sha1').update('commit '+row.object.length+'\0').update(row.object).digest('hex')!==row.commit)
      throw unavailable();
    return {object:row.object.toString('base64'),commit:row.commit,baseCommit:row.base,sha256:row.sha256};
  });
}
