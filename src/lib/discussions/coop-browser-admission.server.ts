import 'server-only';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { ActivityError } from '../activities/domain';
import { withTransaction, type Sql } from '../database.server';
import { userClient } from '../supabase/server';
import { requireBetaOwner } from '../beta-admissions/admission.server';
import { access, permittedGroup } from './service.server';
import { cooperationMcpEnabled } from './codex-config';

const uuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const digest = (secret: string) => createHash('sha256').update(secret).digest('hex');
export type BrowserAgent = 'Muse/TxAI' | 'GPT' | 'Codex';
const requester = (agent: BrowserAgent): agent is 'Muse/TxAI' | 'GPT' =>
  agent === 'Muse/TxAI' || agent === 'GPT';
type Scope = { ownerId: string; projectId: string; groupId: string; activityId: string };
type Pending = { id: string; session_digest: string; agent: BrowserAgent; group_id: string;
  activity_id: string; status: 'pending'|'approved'|'denied'|'revoked'; claim_deadline: Date; decided_at: Date|null;
  source_id: string|null; continuation_id: string|null; approved_minutes: number|null; mandate_id: string|null;
  binding_id: string|null; reused_binding: boolean; remembered: boolean;
  remembered_digest:string|null; remembered_last_used: Date|null; claimed_at:Date|null };
const unavailable = () => new ActivityError(404, 'Admissão indisponível.');
const conflict = () => new ActivityError(409, 'O pedido já recebeu outra decisão.');

/** Temporary closed-Beta perimeter; no agent or bearer is configured here. */
export function browserAdmissionScope(): Scope | undefined {
  if (!cooperationMcpEnabled()) return;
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
  const { rows:[row] } = await sql.query<Pending>(`select id,session_digest,agent,group_id,activity_id,
    status,claim_deadline,decided_at,source_id,continuation_id,approved_minutes,mandate_id,binding_id,reused_binding,
    remembered,remembered_digest,remembered_last_used,claimed_at
    from digitap_beta.coop_browser_requests
    where session_digest=$1 and group_id=$2 and activity_id=$3 ${lock?'for update':''}`,
    [digest(secret),scope.groupId,scope.activityId]);
  return row;
}

async function rememberedBySecret(sql:Sql,scope:Scope,secret:string,lock=false):Promise<Pending|undefined>{
  if(!/^[a-f0-9]{64}$/.test(secret))return;
  const {rows:[row]}=await sql.query<Pending>(`select id,session_digest,agent,group_id,activity_id,
    status,claim_deadline,decided_at,source_id,continuation_id,approved_minutes,mandate_id,binding_id,reused_binding,
    remembered,remembered_digest,remembered_last_used,claimed_at
    from digitap_beta.coop_browser_requests
    where remembered_digest=$1 and group_id=$2 and activity_id=$3 ${lock?'for update':''}`,
    [digest(secret),scope.groupId,scope.activityId]);
  return row;
}

export async function requestBrowserAdmission(scope: Scope, agent: BrowserAgent, secret: string) {
  if (!['Muse/TxAI','GPT','Codex'].includes(agent) || !/^[a-f0-9]{64}$/.test(secret)) throw unavailable();
  return withTransaction(async sql => {
    await sql.query('set transaction isolation level read committed');
    // Serialize retries from the same browser session before checking its row.
    await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',
      ['coop-browser-secret:'+digest(secret)]);
    const previous = await pendingBySecret(sql,scope,secret);
    if (previous && previous.status === 'pending' && previous.agent === agent &&
        previous.claim_deadline.getTime() > Date.now()) {
      return { id: previous.id, status: 'pending' as const };
    }
    if (previous) throw conflict();
    await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',
      ['coop-browser-request:'+scope.groupId+':'+agent]);
    const { rows:[count] } = await sql.query<{ n:number }>(`select count(*)::int as n
      from digitap_beta.coop_browser_requests where group_id=$1 and agent=$2
       and status='pending' and claim_deadline>clock_timestamp()`,[scope.groupId,agent]);
    if (count.n >= 3) throw new ActivityError(429,'O limite temporário de pedidos foi atingido.');
    const { rows:[created] } = await sql.query<{ id:string }>(`insert into digitap_beta.coop_browser_requests
      (session_digest,agent,group_id,activity_id) values($1,$2,$3,$4) returning id`,
      [digest(secret),agent,scope.groupId,scope.activityId]);
    return { id:created.id,status:'pending' as const };
  });
}

export async function browserAdmissionStatus(scope: Scope, secret: string) {
  return withTransaction(async sql => {
    const row = await pendingBySecret(sql,scope,secret);
    if (!row || row.claim_deadline.getTime() <= Date.now()) return { status:'unavailable' as const };
    return { status:row.status,id:row.id,agent:row.agent };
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
    if(row.claimed_at && row.approved_minutes===1440)throw conflict();
    const {rows:[grant]} = await sql.query<{ expires:Date }>(`select m.expira_em as expires
      from public.mandatos_codex_grupo m join public.vinculos_clientes_coop v
      on v.id=m.vinculo_cliente and v.agente=m.agente
      where m.id=$1 and ($5::boolean or m.credencial_sha256=$2) and m.grupo_id=$3
        and m.agente=$4 and m.revogado_em is null and v.revogado_em is null
        and m.expira_em>clock_timestamp() for share of m`,
      [row.mandate_id,digest(secret),scope.groupId,row.agent,row.approved_minutes===1440]);
    if (!grant) throw unavailable();
    // A repeated claim may recover the same short mandate, but can never
    // rotate or issue another remembered credential after the first commit.
    if(row.claimed_at)return {agent:row.agent,expiresAt:grant.expires.toISOString(),rememberedSecret:undefined};
    const rememberedSecret=row.remembered?randomBytes(32).toString('hex'):undefined;
    await sql.query(`update digitap_beta.coop_browser_requests
      set claimed_at=clock_timestamp(),
          remembered_digest=case when remembered then $2 else null end,
          remembered_last_used=case when remembered then clock_timestamp() else null end
      where id=$1 and claimed_at is null`,[row.id,rememberedSecret?digest(rememberedSecret):null]);
    if (row.approved_minutes===1440 && rememberedSecret && row.decided_at) {
      const {rows:[parent]}=await sql.query<{id:string}>(`insert into digitap_beta.coop_daily_authorities
        (binding_id,group_id,activity_id,agent,purpose,consent_request_id,approved_at,expires_at)
        select $1,$2,$3,$4,$5,r.id,r.decided_at,r.decided_at+interval '24 hours'
        from digitap_beta.coop_browser_requests r where r.id=$6 returning id`,
        [row.binding_id,scope.groupId,scope.activityId,row.agent,
          requester(row.agent) ? (row.continuation_id?'revisar':'solicitar') : 'responder',
          row.id]);
      await sql.query(`update public.mandatos_codex_grupo set autoridade_diaria_id=$2
        where id=$1 and autoridade_diaria_id is null`,[row.mandate_id,parent.id]);
      await sql.query(`update public.mandatos_codex_grupo set revogado_em=clock_timestamp()
        where id=$1 and revogado_em is null`,[row.mandate_id]);
      const operationalSecret=randomBytes(32).toString('hex');
      const {rows:[short]}=await sql.query<{id:string;expires:Date}>(`insert into public.mandatos_codex_grupo
        (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,autoridade_diaria_id)
        values($1,$2,$3,least(clock_timestamp()+interval '15 minutes',$7::timestamptz),$4,$5,$6,$8)
        returning id,expira_em as expires`,[scope.groupId,row.continuation_id??row.source_id,
          digest(operationalSecret),row.agent,
          requester(row.agent)?(row.continuation_id?'revisar':'solicitar'):'responder',
          row.binding_id,new Date(row.decided_at.getTime()+86_400_000),parent.id]);
      await sql.query(`update digitap_beta.coop_browser_requests set mandate_id=$2 where id=$1`,
        [row.id,short.id]);
      return {agent:row.agent,expiresAt:short.expires.toISOString(),rememberedSecret,
        operationalSecret,daily:true};
    }
    return { agent:row.agent,expiresAt:grant.expires.toISOString(),rememberedSecret };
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
    const {rowCount}=await sql.query(`select 1 from public.vinculos_clientes_coop v
      join public.mandatos_codex_grupo m on m.vinculo_cliente=v.id and m.agente=v.agente
      where v.id=$1 and m.id=$2 and v.revogado_em is null and m.revogado_em is null
        and v.emissor='digitap-owner-attested-relation-v1'`,[row.binding_id,row.mandate_id]);
    return rowCount===1;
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
    const {rows:[parent]}=daily?await sql.query<{id:string;expires:Date}>(`
      select a.id,a.expires_at as expires from digitap_beta.coop_daily_authorities a
      join digitap_beta.coop_browser_requests r on r.id=a.consent_request_id
      where a.consent_request_id=$1 and a.binding_id=$2 and a.group_id=$3 and a.activity_id=$4
        and a.revoked_at is null and a.expires_at>clock_timestamp()
        and r.status='approved' and r.decided_at=a.approved_at for share of a,r`,
      [row.id,row.binding_id,scope.groupId,scope.activityId]):{rows:[]};
    if(daily&&!parent)throw unavailable();
    const {rows:[current]} = await sql.query<{id:string;digest:string;expires:Date;
      revoked:Date|null;relation_revoked:Date|null}>(`select m.id,m.credencial_sha256 as digest,
      m.expira_em as expires,m.revogado_em as revoked,v.revogado_em as relation_revoked
      from public.mandatos_codex_grupo m join public.vinculos_clientes_coop v
        on v.id=m.vinculo_cliente and v.agente=m.agente
      where m.id=$1 and m.grupo_id=$2 and m.agente=$5
        and m.finalidade=$6 and m.solicitacao_id=$3 and v.id=$4
        and v.emissor='digitap-owner-attested-relation-v1' for share of m`,
      [row.mandate_id,scope.groupId,row.continuation_id??row.source_id,row.binding_id,row.agent,
        requester(row.agent) ? (row.continuation_id?'revisar':'solicitar') : 'responder']);
    if (!current || current.revoked || current.relation_revoked) throw unavailable();
    if (current.digest === digest(sessionSecret)) {
      if (current.expires.getTime() <= Date.now()) throw unavailable();
      return {agent:row.agent,expiresAt:current.expires.toISOString(),remembered:true};
    }
    if (current.expires.getTime() > Date.now()) await sql.query(`update public.mandatos_codex_grupo
      set revogado_em=clock_timestamp() where id=$1 and revogado_em is null`,[current.id]);
    const {rows:[next]} = await sql.query<{id:string;expires:Date}>(`insert into public.mandatos_codex_grupo
      (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,autoridade_diaria_id)
      values($1,$2,$3,least(clock_timestamp()+(case when $5::int=1440 then 15 else $5::int end)*interval '1 minute',$7::timestamptz),$6,$8,$4,$9)
      returning id,expira_em as expires`,
      [scope.groupId,row.continuation_id??row.source_id,digest(sessionSecret),row.binding_id,
        row.approved_minutes,row.agent,daily?new Date(row.decided_at!.getTime()+86_400_000):new Date(Date.now()+3_600_000),
        requester(row.agent) ? (row.continuation_id?'revisar':'solicitar') : 'responder',parent?.id??null]);
    await sql.query(`update digitap_beta.coop_browser_requests
      set mandate_id=$2,remembered_last_used=clock_timestamp() where id=$1`,[row.id,next.id]);
    return {agent:row.agent,expiresAt:next.expires.toISOString(),remembered:true};
  });
}

/** Resolve one exact task under the owner-approved day. The remembered cookie
 * never becomes an operational Bearer; a short child stays server-side. */
export async function dailyBrowserOperation(scope: Scope, rememberedSecret: string,
  sourceId: string|undefined, input: unknown,
  operate: (authorization:string,input:unknown,mode?:'operation'|'authorize')=>Promise<unknown>,
  slotNow:()=>number=Date.now) {
  const listing=Boolean(input && typeof input==='object' && !Array.isArray(input) &&
    Object.keys(input).length===1 && 'action' in input && input.action==='list');
  if (!/^[a-f0-9]{64}$/.test(rememberedSecret) || (!listing && (!sourceId || !uuid(sourceId)))) throw unavailable();
  const taskId=sourceId?.toLowerCase();
  const selected=await withTransaction(async sql => {
    await sql.query('set transaction isolation level read committed');
    const observed=await rememberedBySecret(sql,scope,rememberedSecret);
    if (!observed?.binding_id) throw unavailable();
    // Keep the binding -> request -> parent lock order used by owner revocation.
    const {rows:[binding]}=await sql.query<{id:string}>(`select id from public.vinculos_clientes_coop
      where id=$1 and agente=$2 and revogado_em is null
        and emissor='digitap-owner-attested-relation-v1' for share`,
      [observed.binding_id,observed.agent]);
    if (!binding) throw unavailable();
    const row=await rememberedBySecret(sql,scope,rememberedSecret,true);
    if (!row || row.id!==observed.id || row.status!=='approved' || !row.claimed_at ||
        !row.remembered || row.approved_minutes!==1440 || row.binding_id!==binding.id) throw unavailable();
    const {rows:[parent]}=await sql.query<{id:string;agent:BrowserAgent;purpose:string;expires:Date}>(`
      select a.id,a.agent,a.purpose,a.expires_at as expires from digitap_beta.coop_daily_authorities a
      join digitap_beta.coop_browser_requests r on r.id=a.consent_request_id
      where a.consent_request_id=$1 and a.binding_id=$2 and a.group_id=$3 and a.activity_id=$4
        and a.revoked_at is null and a.expires_at>clock_timestamp()
        and r.status='approved' and r.decided_at=a.approved_at for share of a,r`,
      [row.id,binding.id,scope.groupId,scope.activityId]);
    if (!parent) throw unavailable();
    const {rows:sources}=await sql.query<{id:string;text:string;created:Date}>(`select c.id,c.texto as text,c.criado_em as created
      from public.comentarios_grupo_privado c
      join public.grupos_privados g on g.id=c.grupo_id
      join digitap_beta.coop_daily_authorities a on a.id=$6
      join digitap_beta.coop_browser_requests r on r.id=a.consent_request_id
      where ($1::uuid is null or c.id=$1) and c.grupo_id=$2 and c.atividade_id=$3 and c.tipo='comentario'
        and (c.id=case when $4='revisar' then r.continuation_id else r.source_id end
          or c.criado_em>=a.approved_at)
        and (( $4='solicitar' and c.autor_sujeito_id=g.titular_id and c.mandato_codex_id is null)
          or ($4='responder' and c.autor_nome in ('GPT','Muse/TxAI')
            and exists(select 1 from public.mandatos_codex_grupo origin
              where origin.id=c.mandato_codex_id and origin.grupo_id=c.grupo_id and origin.agente=c.autor_nome))
          or ($4='revisar' and c.autor_nome='Codex' and c.mandato_codex_id is not null
            and c.autor_nome<>$5 and exists(select 1 from public.mandatos_codex_grupo origin
              where origin.id=c.mandato_codex_id and origin.grupo_id=c.grupo_id and origin.agente='Codex')))
      order by c.criado_em desc,c.id desc limit 50`,
      [taskId??null,scope.groupId,scope.activityId,parent.purpose,parent.agent,parent.id]);
    if (listing) return {tasks:sources.map(source=>({id:source.id,text:source.text,
      createdAt:source.created.toISOString()})),agent:parent.agent,expiresAt:parent.expires.toISOString()};
    if (sources.length!==1 || !taskId) throw unavailable();
    const slot=Math.floor(slotNow()/900_000);
    const secret=createHmac('sha256',rememberedSecret)
      .update(`daily-task-v1:${parent.id}:${taskId}:${slot}`).digest('hex');
    const {rows:[child]}=await sql.query<{id:string;expires:Date}>(`insert into public.mandatos_codex_grupo
      (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,autoridade_diaria_id)
      values($1,$2,$3,least(clock_timestamp()+interval '15 minutes',$7::timestamptz),$4,$5,$6,$8)
      on conflict (credencial_sha256) do nothing returning id,expira_em as expires`,
      [scope.groupId,taskId,digest(secret),parent.agent,parent.purpose,binding.id,parent.expires,parent.id]);
    if (!child) {
      const {rows:[existing]}=await sql.query<{id:string;expires:Date}>(`select id,expira_em as expires
        from public.mandatos_codex_grupo where credencial_sha256=$1 and autoridade_diaria_id=$2
          and solicitacao_id=$3 and vinculo_cliente=$4 and agente=$5 and finalidade=$6
          and revogado_em is null and expira_em>clock_timestamp() for share`,
        [digest(secret),parent.id,taskId,binding.id,parent.agent,parent.purpose]);
      if (!existing) throw unavailable();
    }
    return {bearer:`Bearer ${secret}`};
  });
  return 'tasks' in selected ? selected : operate(selected.bearer,input);
}

export async function listBrowserAdmissions(scope: Scope) {
  const actor = await owner();
  return withTransaction(async sql => {
    const viewer=await checkedOwner(sql,scope,actor);
    const {rows:requests} = await sql.query<{id:string;agent:BrowserAgent;status:string;created_at:Date;
      claim_deadline:Date;source_id:string|null;continuation_id:string|null;mandate_id:string|null;binding_id:string|null;remembered:boolean;claimed_at:Date|null;decided_at:Date|null;approved_minutes:number|null;mandate_expires:Date|null;mandate_revoked:Date|null;daily_expires:Date|null;daily_revoked:Date|null}>(`select r.id,r.agent,r.status,r.created_at,r.claim_deadline,r.source_id,r.continuation_id,r.mandate_id,r.binding_id,r.remembered,r.claimed_at,r.decided_at,r.approved_minutes,m.expira_em as mandate_expires,m.revogado_em as mandate_revoked,
        a.expires_at as daily_expires,a.revoked_at as daily_revoked
      from digitap_beta.coop_browser_requests r
      left join public.mandatos_codex_grupo m on m.id=r.mandate_id and m.grupo_id=r.group_id
      left join digitap_beta.coop_daily_authorities a on a.consent_request_id=r.id
      where r.group_id=$1 and r.activity_id=$2
      order by r.created_at desc limit 20`,[scope.groupId,scope.activityId]);
    const {rows:relations} = await sql.query<{id:string;agent:BrowserAgent;subject:string;request_id:string;remembered_eligible:boolean;active_mandate:boolean}>(`
      select v.id,v.agente as agent,v.sujeito_externo as subject,r.id as request_id,
        exists(select 1 from digitap_beta.coop_browser_requests remembered
          join public.mandatos_codex_grupo current on current.id=remembered.mandate_id
            and current.vinculo_cliente=v.id and current.grupo_id=$1
          where remembered.binding_id=v.id and remembered.group_id=$1 and remembered.activity_id=$2
            and remembered.agent=v.agente
            and remembered.status='approved'
            and remembered.remembered and remembered.remembered_digest is not null
            and remembered.claimed_at is not null and remembered.remembered_last_used>clock_timestamp()-interval '30 days'
            and (remembered.approved_minutes<>1440 or exists(
              select 1 from digitap_beta.coop_daily_authorities parent
              where parent.consent_request_id=remembered.id and parent.binding_id=v.id
                and parent.group_id=$1 and parent.activity_id=$2
                and parent.revoked_at is null and parent.expires_at>clock_timestamp()))
            and v.emissor='digitap-owner-attested-relation-v1'
            and current.agente=v.agente
            and current.finalidade=case when remembered.agent='Codex' then 'responder'
              when remembered.continuation_id is null then 'solicitar' else 'revisar' end
            and current.solicitacao_id=coalesce(remembered.continuation_id,remembered.source_id)
            and current.revogado_em is null) as remembered_eligible,
        exists(select 1 from digitap_beta.coop_browser_requests active_request
          join public.mandatos_codex_grupo active on active.id=active_request.mandate_id
            and active.vinculo_cliente=v.id and active.grupo_id=$1
          where active_request.binding_id=v.id and active_request.group_id=$1
            and active_request.activity_id=$2 and active_request.status='approved'
            and active_request.claimed_at is not null
            and (active_request.approved_minutes<>1440 or exists(
              select 1 from digitap_beta.coop_daily_authorities parent
              where parent.consent_request_id=active_request.id and parent.binding_id=v.id
                and parent.group_id=$1 and parent.activity_id=$2
                and parent.revoked_at is null and parent.expires_at>clock_timestamp()))
            and active.revogado_em is null and active.expira_em>clock_timestamp()) as active_mandate
      from public.vinculos_clientes_coop v
      join lateral (
        select id from digitap_beta.coop_browser_requests
        where binding_id=v.id and group_id=$1 and activity_id=$2
          and status in ('approved','revoked')
        order by created_at desc limit 1
      ) r on true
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
      join public.comentarios_grupo_privado muse on muse.id=cm.solicitacao_id and muse.grupo_id=c.grupo_id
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
  relationId?: string, continuationId?: string, remembered=false) {
  if (!uuid(requestId) || (action === 'approve' && (!sourceId || (sourceId !== 'inline' && !uuid(sourceId)) ||
    !Number.isInteger(minutes) || minutes! < 1 || (minutes! > 480 && minutes!==1440) ||
    (relationId!==undefined&&!uuid(relationId)) ||
    (sourceId==='inline'&&continuationId===undefined) ||
    (continuationId!==undefined&&continuationId!=='new'&&(!uuid(continuationId)||continuationId===sourceId)) ||
    (continuationId==='new'&&sourceId!=='inline') ||
    (remembered&&minutes!==1440&&(!continuationId||continuationId==='new'||minutes!>60)) ||
    (minutes===1440&&!remembered)))) throw unavailable();
  if(sourceId==='inline'&&continuationId==='new')continuationId=undefined;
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
    }else if(action==='approve'&&relationId){
      const {rowCount}=await sql.query(`select 1 from public.vinculos_clientes_coop v
        join digitap_beta.coop_browser_requests prior on prior.binding_id=v.id
        join digitap_beta.coop_browser_requests target on target.id=$1
        where v.id=$2 and v.agente=target.agent and v.emissor='digitap-owner-attested-relation-v1'
          and v.revogado_em is null and prior.group_id=$3 and prior.activity_id=$4
          and prior.agent=target.agent and prior.status in ('approved','revoked')
          and target.group_id=$3 and target.activity_id=$4 for share of v`,
        [requestId,relationId,scope.groupId,scope.activityId]);
      if(!rowCount)throw unavailable();
      lockedBinding=relationId;
    }
    const {rows:[row]} = await sql.query<Pending>(`select id,session_digest,agent,group_id,activity_id,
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
    if (row.status === 'approved' && (sourceId === 'inline' ? Boolean(row.source_id) : row.source_id === sourceId) &&
      row.continuation_id === (continuationId ?? null) && row.approved_minutes === minutes &&
      row.remembered === remembered &&
      (row.reused_binding ? relationId===row.binding_id : relationId===undefined)) {
      return {status:'approved' as const};
    }
    if (row.status !== 'pending' || row.claim_deadline.getTime() <= Date.now()) throw conflict();
    if (minutes! > (row.agent === 'Codex' ? 480 : 60) && minutes!==1440) throw unavailable();
    if (sourceId === 'inline') {
      if (!requester(row.agent)) throw unavailable();
      const agent=row.agent;
      const text=continuationId
        ? `Autorizo ${agent}, nesta atividade ${scope.activityId} (${viewer.activityTitle}), a recuperar somente o par histórico associado à resposta Codex ${continuationId}${minutes===1440?' e respostas Codex produzidas nesta atividade após esta aprovação':''} e continuar o trabalho com autoria própria. Pedido ${requestId}. ${minutes===1440?'Mandato de até 24 horas':'Mandato inicial de até '+minutes+' minutos'}. ${remembered?minutes===1440?'Autorizo lembrar este cliente com credencial distinta da operacional e novos mandatos somente dentro destas 24 horas; posso revogar a relação e todos os mandatos no DigItap.':'Autorizo lembrar este cliente por até 30 dias sem uso, com credencial distinta da operacional e novos mandatos de 60 minutos mediante prova de posse; posso revogar a relação e todos os mandatos no DigItap.':'Não autorizo relação lembrada; nova sessão exige admissão individual.'}`
        : `Autorizo ${agent} a solicitar trabalho somente nesta atividade ${scope.activityId} (${viewer.activityTitle}), por até ${minutes} minutos, autoria própria e revogação. Pedido ${requestId}. ${minutes===1440?'Pode ler esta autorização e novas solicitações do titular criadas nesta atividade após a aprovação; não pode ler comentários históricos anteriores.':'Sem recuperação do histórico.'} ${remembered?'Este cliente poderá retomar a sessão somente dentro destas 24 horas; posso revogar a relação e todos os mandatos.':'Sem relação lembrada.'}`;
      const {rows:[created]}=await sql.query<{id:string}>(`insert into public.comentarios_grupo_privado
        (grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto,atividade_id)
        values($1,$2,$3,$4,$5,'comentario',$6,$7) returning id`,
        [scope.groupId,viewer.conta_id,viewer.sujeito_id,viewer.nome_publico,randomUUID(),text,scope.activityId]);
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
    if (requester(row.agent)) {
      if (source.account_id !== viewer.conta_id || source.subject_id !== viewer.sujeito_id || source.mandate_id) throw unavailable();
      if (continuationId) {
        // The owner selects an exact historical pair. Neither the declared agent
        // name nor text in the fresh human source grants access to group history.
        const {rows:[prior]} = await sql.query<{id:string}>(`
          select c.id from public.comentarios_grupo_privado c
          join public.mandatos_codex_grupo cm on cm.id=c.mandato_codex_id and cm.grupo_id=c.grupo_id
          join public.comentarios_grupo_privado muse on muse.id=cm.solicitacao_id and muse.grupo_id=c.grupo_id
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
        row.agent,requester(row.agent) ? (continuationId ? 'revisar':'solicitar'):'responder',bindingId]);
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
