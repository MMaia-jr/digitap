import {observationCommand,dailyObservation} from './ale-observation';
import {answerCommand,localResponse} from './ale-response';
import 'server-only';
import { createHash } from 'node:crypto';
import { ActivityError } from '../activities/domain';
import { uuid } from '../activities/publication';
import { withTransaction, type Transaction } from '../database.server';
import { bindMuseReview, type AuthorizedReview } from './coop-handoff.server';
import { bindCodexAfterMuse, cooperationWindow, museFirstSlot, reviewForAdmittedMandate } from './coop-admission.server';

import { recoverCooperativeMemory, type CooperativeMemoryScope } from './coop-memory.server';

type Mandate = {
  id: string; group_id: string; project_id: string; request_id: string; request_operation_id?: string;
 activity_id: string | null;
  read: boolean; expires: Date; agent_name?: 'Codex' | 'GPT' | 'Muse/TxAI';
  issuer?: string; subject?: string; memory_only?: boolean; purpose?: string; binding_id?: string|null;
};
type SelectedRequest = { id: string; text: string; version: 1; activityId: string | null };
type Contribution = { id: string; text: string; commit: string };
function dailyDenied(reason: 'scope' | 'group' | 'activity' | 'mandate' | 'missing-source' |
  'invisible-source' | 'multiple' | 'operation' | 'request' | 'target' | 'own' | 'parent' | 'insert') {
  console.warn('DD01_DAILY_DENIED', reason);
  return denied();
}
const denied = () => new ActivityError(404, 'Solicitação indisponível.');
const invalid = () => new ActivityError(422, 'Operação inválida.');

function record(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw invalid();
  return input as Record<string, unknown>;
}

function command(input: unknown) {
  const operation = record(input);
  if (operation.action === 'recover' && Object.keys(operation).length === 1) return { action: 'recover' as const };
  if (operation.action === 'read' && Object.keys(operation).length === 1) return { action: 'read' as const };
  if (operation.action !== 'contribute' && operation.action !== 'confirm') throw invalid();
  // Both clients send the same flat contribution payload. The request-shaped
  // form is accepted for compatibility, but one validator owns both.
  const nested = Object.prototype.hasOwnProperty.call(operation, 'request');
  const keys = nested ? ['action', 'request', 'text', 'commit'] : ['action', 'id', 'text', 'commit'];
  if (Object.keys(operation).sort().join(',') !== keys.slice().sort().join(',')) throw invalid();
  const request = nested ? record(operation.request) : { id: operation.id, version: 1 };
  if (Object.keys(request).sort().join(',') !== 'id,version' || !uuid(request.id) || request.version !== 1 ||
      typeof operation.commit !== 'string' || !/^[a-f0-9]{40}$/.test(operation.commit) ||
      typeof operation.text !== 'string') throw invalid();
  const text = operation.text.trim().normalize('NFC');
  if (!text || text.length > 3800 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text)) throw invalid();
  return { action: operation.action as 'contribute' | 'confirm', requestId: String(request.id).toLowerCase(), text, commit: operation.commit };
}

/** One activity mandate; reads and receipts belong to each work item. */
type DailyScope={sourceId:string|null;groupId:string;activityId:string;expectedMandate?:string};
async function operateDailyActivity(transaction:Transaction,token:string,scope:DailyScope,input:unknown){
  if(input&&typeof input==='object'&&'action' in input&&typeof input.action==='string'&&input.action.startsWith('png')){
    const op=record(input);
    const action=String(op.action);
    const listing=action==='pngList', finish=action==='pngFinish';
    const keys=listing?'action':finish?'action,attempt,baseCommit,commit,sha256':'action,attempt,baseCommit,sha256';
    if(process.env.DIGITAP_ALE_LOGO!=='enabled'||!scope.expectedMandate||
      !['pngList','pngReserve','pngFetch','pngFinish','pngRecover'].includes(action)||
      Object.keys(op).sort().join(',')!==keys||
      (!listing&&(!scope.sourceId||!uuid(op.attempt)||
        typeof op.baseCommit!=='string'||!/^[a-f0-9]{40}$/.test(op.baseCommit)||
        typeof op.sha256!=='string'||!/^[a-f0-9]{64}$/.test(op.sha256)))||
      (finish&&(typeof op.commit!=='string'||!/^[a-f0-9]{40}$/.test(op.commit))))throw denied();
    return transaction(async db=>{
      await db.query("select set_config('digitap.coop.digest',$1,true)",
        [createHash('sha256').update(token).digest('hex')]);
      const {rows:[row]}=await db.query<{result:Record<string,unknown>|null}>(`
        select digitap_beta.logo_daily_operation($1,$2,$3,$4,$5,$6,$7) as result
        from digitap_beta.daily_scope() s where s.id=$1 and s.group_id=$8 and s.activity_id=$9`,
        [scope.expectedMandate,scope.sourceId,action,op.attempt??null,op.baseCommit??null,
          op.commit??null,op.sha256??null,scope.groupId,scope.activityId]);
      if(!row?.result)throw denied();
      return row.result;
    });
  }
  let aleAttempt:string|undefined;
  let aleExecutor:string|undefined;
  if(input&&typeof input==='object'&&('aleAttempt' in input||'aleExecutor' in input)){
    const {aleAttempt:attempt,aleExecutor:selector,...rest}=record(input);
    if(rest.action!=='contribute'||typeof attempt!=='string'||!uuid(attempt)||!scope.expectedMandate||
      process.env.DIGITAP_ALE_LOCAL_RESPONSE!=='enabled')throw denied();
    if(selector!==undefined&&!/^(llama-uds|response:[a-z0-9][a-z0-9-]{0,47})$/.test(selector))throw denied();
    aleAttempt=attempt;
    aleExecutor=selector;
    input=rest;
  }
  const observation=observationCommand(input);
  if(observation&&(!scope.expectedMandate||!scope.sourceId||
    process.env.DIGITAP_ALE_OBSERVATION!=='enabled'))throw denied();
  const ale=answerCommand(input);
  if(ale&&(!scope.expectedMandate||process.env.DIGITAP_ALE_LOCAL_RESPONSE!=='enabled'))throw denied();
  const listing=ale?.action==='aleList'||Boolean(input&&typeof input==='object'&&!Array.isArray(input)&&
    Object.keys(input).length===1&&'action' in input&&input.action==='list');
  const creating=Boolean(input&&typeof input==='object'&&'action' in input&&input.action==='request');
  const data=creating?record(input):undefined;
  if(data&&(Object.keys(data).sort().join(',')!=='action,commit,id,text'||!uuid(data.id)))throw invalid();
  const operation=listing||ale||observation?null:creating?command({action:'contribute',request:{id:data!.id,version:1},
    text:data!.text,commit:data!.commit}):command(input);
  let confirmationAuthorized=false;
  try{return await transaction(async db=>{
    await db.query("select set_config('digitap.coop.digest',$1,true)",
      [createHash('sha256').update(token).digest('hex')]);
    const {rows:[mandate]}=await db.query<{id:string;group_id:string;activity_id:string;
      project_id:string;agent:string;purpose:string;expires_at:Date;participant:unknown}>(`
      select s.*,case when $1 then digitap_beta.daily_participant(null) end as participant
      from digitap_beta.daily_scope() s`,[Boolean(ale)||Boolean(aleAttempt)||Boolean(observation)||listing||operation?.action==='read']);
    if (!mandate) throw dailyDenied('scope');
    if (mandate.group_id !== scope.groupId) throw dailyDenied('group');
    if (mandate.activity_id !== scope.activityId) throw dailyDenied('activity');
    if (scope.expectedMandate !== undefined && scope.expectedMandate !== mandate.id)
      throw dailyDenied('mandate');
    if(creating){
      if(!['solicitar','revisar','cooperar'].includes(mandate.purpose)||!operation||operation.action!=='contribute')throw denied();
      await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',
        [`coop-daily-result:${mandate.id}:${operation.requestId}`]);
      const {rows:[prior]}=await db.query<Contribution & {source:string|null}>(`select id,texto as text,evidencia_commit as commit,coop_source_id as source
        from public.comentarios_grupo_privado where grupo_id=$1 and mandato_codex_id=$2 and pedido_id=$3`,
        [scope.groupId,mandate.id,operation.requestId]);
      if(prior){
        if(prior.source!==null||prior.text!==operation.text||prior.commit!==operation.commit)throw new ActivityError(409,'Chave de solicitação já utilizada.');
        return {entryId:prior.id,repeated:true,mandateId:mandate.id};
      }
      const {rows:[created]}=await db.query<{id:string}>(`insert into public.comentarios_grupo_privado
        (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit,atividade_id)
        values($1,$2,$3,$4,'comentario',$5,$6,$7) returning id`,
        [scope.groupId,mandate.id,mandate.agent,operation.requestId,operation.text,operation.commit,scope.activityId]);
      return {entryId:created.id,repeated:false,mandateId:mandate.id};
    }
    const {rows:sources}=await db.query<{id:string;text:string;created:Date;participant:unknown}>(`
      select c.id,c.texto as text,c.criado_em as created,
        case when $5 then digitap_beta.daily_participant(c.id) end as participant
      from public.comentarios_grupo_privado c
      where c.grupo_id=$1 and c.atividade_id=$2 and ($3::uuid is null or c.id=$3)
        and digitap_beta.daily_source_allowed($4,c.id)
        and (not $6::boolean or c.mandato_codex_id = $4 or c.pedido_id is not null or c.coop_source_id is not null)
      order by c.criado_em,c.id`,[scope.groupId,scope.activityId,scope.sourceId,mandate.id,operation?.action==='read',listing&&mandate.purpose==='cooperar']);
    if(observation){
      if(!scope.sourceId||sources.length!==1)throw denied();
      const result=await dailyObservation(db,mandate,sources[0].id,observation);
      if(!result)throw denied();
      return {...result,mandateId:mandate.id,activityId:scope.activityId,source:scope.sourceId};
    }
    if(ale){
      const answer=await localResponse(db,mandate,sources,ale,text=>createHash('sha256').update(text).digest('hex'));
      if(!answer)throw denied();
      return {...answer,agent:mandate.agent,participant:mandate.participant,purpose:mandate.purpose,
        activityId:scope.activityId,groupId:scope.groupId,projectId:mandate.project_id,
        mandateId:mandate.id,expiresAt:mandate.expires_at.toISOString()};
    }
    if(listing)return {tasks:sources.map(s=>({id:s.id,text:s.text,createdAt:s.created.toISOString()})),
      agent:mandate.agent,participant:mandate.participant,purpose:mandate.purpose,
      activityId:scope.activityId,groupId:scope.groupId,projectId:mandate.project_id,
      mandateId:mandate.id,expiresAt:mandate.expires_at.toISOString()};
    if (!scope.sourceId) throw dailyDenied('missing-source');
    if (!sources.length) throw dailyDenied('invisible-source');
    if (sources.length !== 1) throw dailyDenied('multiple');
    if (!operation) throw dailyDenied('operation');
    const source=sources[0];
    if(operation.action==='read'){
      await db.query(`insert into digitap_beta.coop_daily_reads(mandate_id,source_id)
        values($1,$2) on conflict do nothing`,[mandate.id,source.id]);
      return {request:{id:source.id,text:source.text,version:1,activityId:scope.activityId,participant:source.participant},
        participant:mandate.participant,
        mandateId:mandate.id,projectId:mandate.project_id,groupId:scope.groupId,
        activityId:scope.activityId,agent:mandate.agent};
    }
    if(operation.action==='recover'){
      const {rows}=await db.query<{id:string;text:string;author:string;commit:string;
        activityId:string;source:string;mandateId:string;purpose:string;participant:unknown}>(`
        with entries as (
          select c.*,m.agente,m.finalidade,
            coalesce(c.coop_source_id,m.solicitacao_id) as source
          from public.comentarios_grupo_privado c
          join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
          where c.grupo_id=$1 and c.atividade_id=$2
        ), mine as (
          select id from entries where mandato_codex_id=$3 and (coop_source_id=$4 or id=$4)
        ), selected as (
          select e.id from entries e where
            ($5='solicitar' and (e.id in(select id from mine)
              or e.finalidade='responder' and (e.id=$4 or e.source in(select id from mine))))
            or ($5='responder' and (e.id=$4 or e.id in(select id from mine)))
            or ($5='cooperar' and (e.id=$4 or e.id in(select id from mine)
              or (e.source in(select id from mine) and e.finalidade in ('responder','cooperar'))))
            or ($5='revisar' and (
              (exists(select 1 from entries where id=$4 and agente='Codex')
                and (e.id=$4 or e.id in(select source from entries where id=$4)))
              or (not exists(select 1 from entries where id=$4 and agente='Codex')
                and (e.id in(select id from mine) or e.agente='Codex' and e.source in(select id from mine)))))
        ) select e.id,e.texto as text,e.autor_nome as author,e.evidencia_commit as commit,
            e.atividade_id as "activityId",e.source,e.mandato_codex_id as "mandateId",e.finalidade as purpose,
            digitap_beta.daily_participant(e.id) as participant
          from entries e join selected s on s.id=e.id order by e.criado_em,e.id`,
        [scope.groupId,scope.activityId,mandate.id,source.id,mandate.purpose]);
      if(rows.length>2)throw new ActivityError(409,'Mais de um resultado exige reconciliação.');
      return {agent:mandate.agent,mandateId:mandate.id,entries:rows,
        responseCount:rows.filter(entry=>entry.purpose==='responder'||entry.purpose==='cooperar'&&entry.source!==entry.id).length};
    }
    if (operation.requestId !== source.id) throw dailyDenied('request');
    if(mandate.purpose==='cooperar'){
      const {rows:[target]}=await db.query<{owner:string|null;parent:string|null}>(
        'select mandato_codex_id as owner,coop_source_id as parent from public.comentarios_grupo_privado where id=$1 and grupo_id=$2',
        [source.id,scope.groupId]);
      if (!target) throw dailyDenied('target');
      if (target.owner === mandate.id) throw dailyDenied('own');
      if (target.parent !== null) throw dailyDenied('parent');
    }
    const {rowCount}=await db.query(`select 1 from digitap_beta.coop_daily_reads
      where mandate_id=$1 and source_id=$2`,[mandate.id,source.id]);
    if(!rowCount)throw new ActivityError(409,'Leia a solicitação autorizada antes de contribuir.');
    confirmationAuthorized=operation.action==='confirm';
    await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',
      [`coop-daily-result:${mandate.id}:${source.id}`]);
    let aleDecision:{valid:boolean}|undefined;
    if(aleAttempt&&mandate.agent==='declarado'&&process.env.DIGITAP_ALE_LOCAL_RESPONSE==='enabled'){
      const found=await db.query<{valid:boolean}>(`select (revoked_at is null
        and expires_at>clock_timestamp() and attempt_id=$5::uuid
        and executor=$7 and source_sha=$3 and base_commit=$4
        and participant_id::text=$6) as valid from digitap_beta.ale_local_response
        where mandate_id=$1 and source_id=$2`,[mandate.id,source.id,
          createHash('sha256').update(source.text).digest('hex'),operation.commit,
          aleAttempt,(mandate.participant as {id?:string}|null)?.id??null,
          aleExecutor??'llama-uds']);
      aleDecision=found.rows[0];
      if(!aleDecision||!aleDecision.valid)throw denied();
    }
    const {rows:previous}=await db.query<Contribution>(`select id,texto as text,evidencia_commit as commit
      from public.comentarios_grupo_privado where grupo_id=$1 and mandato_codex_id=$2
        and (coop_source_id=$3 or (id=$3 and coop_source_id is null))`,
      [scope.groupId,mandate.id,source.id]);
    if(previous.length>1){
      if(operation.action==='confirm')return {status:'INDETERMINADA' as const};
      throw new ActivityError(409,'Mais de uma contribuição exige reconciliação.');
    }
    const prior=previous[0],same=prior?.text===operation.text&&prior?.commit===operation.commit;
    if(operation.action==='confirm')return !prior?{status:'AUSENTE' as const}:same
      ?{status:'CONFIRMADA' as const,entryId:prior.id}:{status:'DIVERGENTE' as const};
    if(prior){
      if(!same)throw new ActivityError(409,'Esta solicitação já recebeu outra contribuição.');
      return {entryId:prior.id,repeated:true};
    }
    if(aleAttempt&&(mandate.agent!=='declarado'||mandate.purpose!=='responder'))throw denied();
    if(aleAttempt&&(!aleDecision||!aleDecision.valid))throw denied();
    const {rows:[entry]}=await db.query<{id:string}>(`insert into public.comentarios_grupo_privado
      (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit,atividade_id,coop_source_id)
      select $1,$2,$3,$4,'comentario',$5,$6,$7,$4
      where exists(select 1 from digitap_beta.daily_scope() s where s.id=$2)
      returning id`,[scope.groupId,mandate.id,mandate.agent,source.id,operation.text,operation.commit,scope.activityId]);
    if (!entry) throw dailyDenied('insert');
    return {entryId:entry.id,repeated:false};
  });}catch(error){
    if(confirmationAuthorized&&!(error instanceof ActivityError))return {status:'INDETERMINADA' as const};
    throw error;
  }
}

export function createCodexGroupOperation(transaction: Transaction = withTransaction, {
  cooperation = false, requireClientBinding = false, allowMuseRegrant = false,
  dailyActivity = false,
  reviews = (): readonly AuthorizedReview[] => [], memoryScope = undefined as CooperativeMemoryScope | undefined,
} = {}) {
  if (requireClientBinding && !cooperation) throw new Error('COOPERATION_REQUIRED');
  if (allowMuseRegrant && !requireClientBinding) throw new Error('CLIENT_BINDING_REQUIRED');
  if (memoryScope && !requireClientBinding) throw new Error('CLIENT_BINDING_REQUIRED');
  if (dailyActivity && !requireClientBinding) throw new Error('CLIENT_BINDING_REQUIRED');
  const sourcePolicy = cooperation ? `and (
    (m.finalidade='responder' and (s.autor_sujeito_id=g.titular_id or
      (s.autor_nome in ('Muse/TxAI','GPT') and exists (
        select 1 from public.mandatos_codex_grupo origin
        where origin.id=s.mandato_codex_id and origin.grupo_id=m.grupo_id
          and origin.agente=s.autor_nome and (origin.finalidade='solicitar' or
            (origin.finalidade='revisar' and origin.vinculo_cliente is not null))
      ))))
    or (m.finalidade='solicitar' and m.agente in ('Muse/TxAI','GPT') and s.autor_sujeito_id=g.titular_id)
    or (m.finalidade='revisar' and s.mandato_codex_id is not null and s.autor_nome<>m.agente)
  )` : 'and s.autor_sujeito_id=g.titular_id';
  const regrantPolicy = allowMuseRegrant ? `or (
    m.reemissao_muse and m.agente='Muse/TxAI' and m.criado_em>v.revogado_em
    and ((m.finalidade='solicitar' and s.autor_sujeito_id=g.titular_id and s.criado_em>v.revogado_em)
      or (m.finalidade='revisar' and s.autor_nome='Codex' and exists (
      select 1 from public.mandatos_codex_grupo prior
      where prior.vinculo_cliente=v.id and prior.grupo_id=m.grupo_id
        and prior.solicitacao_id=m.solicitacao_id
        and prior.agente='Muse/TxAI' and prior.finalidade='revisar'
        and prior.revogado_em is not null and prior.criado_em<m.criado_em
      )))
  )` : '';
  const activeBinding = cooperation ? `and (
    ${requireClientBinding ? '' : 'm.vinculo_cliente is null or '}exists (
      select 1 from public.vinculos_clientes_coop v
      where v.id=m.vinculo_cliente and v.agente=m.agente and (v.revogado_em is null ${regrantPolicy}) for share
    )
  )` : '';
  const authorColumn = cooperation ? `, m.agente as agent_name, m.finalidade as purpose,
    coalesce((to_jsonb(m)->>'somente_memoria')::boolean,false) as memory_only,
    (select s.issuer from public.coop_current_scope() s) as issuer,
    (select s.subject from public.coop_current_scope() s) as subject` : '';
  return async (authorization: string | null, input: unknown, mode: 'operation' | 'authorize' = 'operation', daily?:DailyScope) => {
    const token = authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    if (!token) throw new ActivityError(401, 'Credencial de agente necessária.');
    if(daily){
      if(!dailyActivity||mode!=='operation')throw denied();
      return operateDailyActivity(transaction,token,daily,input);
    }
    const recovery = Boolean(memoryScope && input && typeof input === 'object' &&
      Object.keys(input).length === 1 && 'action' in input && input.action === 'recover-memory');
    if (memoryScope && mode === 'operation' && !recovery) throw denied();
    const operation = mode === 'authorize' || recovery ? null : command(input);
    const digest = createHash('sha256').update(token).digest('hex');
    const window = cooperation ? cooperationWindow() : undefined;
    let confirmationAuthorized = false;
    try { return await transaction(async db => {
      if (cooperation) await db.query(`select
        set_config('digitap.coop.digest',$1,true),
        set_config('digitap.coop.window_group',$2,true),
        set_config('digitap.coop.muse_binding',$3,true),
        set_config('digitap.coop.codex_binding',$4,true)`, [digest,window?.groupId??'',
        window?.museBindingId??'',window?.codexBindingId??'']);
      // HYLO scoped comment: serialize each contribution and read with revocation.
      const { rows: [mandate] } = await db.query<Mandate>(`
        select m.id, m.grupo_id as group_id, g.projeto_id as project_id,
          m.solicitacao_id as request_id, m.vinculo_cliente as binding_id,
          s.pedido_id as request_operation_id,
          s.atividade_id as activity_id,
          m.lido_em is not null as read,
          m.expira_em as expires${authorColumn}
        from public.mandatos_codex_grupo m
        join public.grupos_privados g on g.id=m.grupo_id
        join public.comentarios_grupo_privado s on s.grupo_id=g.id and s.id=m.solicitacao_id
          and s.tipo='comentario' ${sourcePolicy}
        where m.credencial_sha256=$1 and m.revogado_em is null ${activeBinding}
        for update of m`, [digest]);
      if (!mandate || !(mandate.expires.getTime() > Date.now())) throw denied();
      const agent = cooperation ? mandate.agent_name : 'Codex';
      if (agent === undefined) throw denied();
      if (Boolean(mandate.memory_only) !== Boolean(memoryScope)) throw denied();
      if (memoryScope && (mandate.group_id !== memoryScope.groupId || mandate.project_id !== memoryScope.projectId)) throw denied();
      const firstSlot = museFirstSlot(window, mandate.id, mandate.group_id, mandate.project_id);
      if (mandate.agent_name === 'Muse/TxAI' && firstSlot &&
          mandate.request_operation_id !== firstSlot.requestOperationId) throw denied();
      if (mandate.agent_name === 'Codex' && firstSlot &&
          mandate.request_id !== firstSlot.museContributionId) throw denied();
      if (recovery && memoryScope) {
        const records = await recoverCooperativeMemory(db,memoryScope);
        await db.query('update public.mandatos_codex_grupo set lido_em=coalesce(lido_em,clock_timestamp()) where id=$1',[mandate.id]);
        return { agent, mandateId:mandate.id, records };
      }
      if (!operation) return { agent, mandateId: mandate.id, requestId: mandate.request_id,
        requestOperationId: mandate.request_operation_id, issuer: mandate.issuer, subject: mandate.subject,
        activityId: mandate.activity_id, expiresAt: mandate.expires.toISOString() };
      if (operation.action === 'recover') {
        if (!requireClientBinding) throw denied();
        if (mandate.issuer === 'digitap-owner-attested-relation-v1' && !firstSlot) {
          if ((agent === 'Muse/TxAI' || agent === 'GPT') && mandate.purpose === 'revisar') {
            // The owner approved a fresh human source and selected one exact Codex
            // response. Recover only that response and its Muse source.
            const {rows} = await db.query(`
              with pair as (
                select muse.id as muse_id,codex.id as codex_id,codex.atividade_id
                from public.mandatos_codex_grupo current
                join public.comentarios_grupo_privado codex on codex.id=current.solicitacao_id
                  and codex.grupo_id=current.grupo_id and codex.autor_nome='Codex'
                join public.mandatos_codex_grupo cm on cm.id=codex.mandato_codex_id
                  and cm.grupo_id=current.grupo_id and cm.agente='Codex' and cm.finalidade='responder'
                join public.comentarios_grupo_privado muse on muse.id=cm.solicitacao_id
                  and muse.grupo_id=current.grupo_id and muse.autor_nome=$3
                  and muse.atividade_id=codex.atividade_id
                join public.mandatos_codex_grupo mm on mm.id=muse.mandato_codex_id
                  and mm.grupo_id=current.grupo_id and mm.agente=$3
                  and mm.finalidade in ('solicitar','revisar')
                join public.grupos_privados g on g.id=current.grupo_id
                left join public.comentarios_grupo_privado human on human.id=mm.solicitacao_id
                  and human.grupo_id=current.grupo_id
                where current.id=$2 and current.grupo_id=$1 and current.agente=$3
                  and current.finalidade='revisar' and codex.atividade_id is not null
                  and ((mm.finalidade='solicitar' and human.autor_sujeito_id=g.titular_id
                    and human.atividade_id=codex.atividade_id and human.tipo='comentario')
                    or mm.finalidade='revisar')
              )
              select c.id,c.texto as text,c.autor_nome as author,c.evidencia_commit as commit,
                c.atividade_id as "activityId",m.solicitacao_id as source,m.id as "mandateId"
              from public.comentarios_grupo_privado c
              join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
              where c.grupo_id=$1 and c.id in (
                (select muse_id from pair),(select codex_id from pair))
              order by c.criado_em,c.id`,[mandate.group_id,mandate.id,agent]);
            if (rows.length < 2) throw denied();
            return {agent,entries:rows};
          }
          // Browser admission authorizes an exact request chain, never group history.
          // A current grant may read its counterpart's immutable prior contribution
          // after the counterpart has expired; revocation still denies its own calls.
          const {rows} = await db.query<{responseCount:number;id:string;text:string;author:string;commit:string;
            activityId:string|null;source:string;mandateId:string}>(`
            with requester as (
              select m.id,m.grupo_id,m.solicitacao_id,m.agente from public.mandatos_codex_grupo m
              join public.mandatos_codex_grupo current on current.id=$2 and current.grupo_id=m.grupo_id
              where m.grupo_id=$1 and m.agente in ('Muse/TxAI','GPT') and m.finalidade='solicitar'
                and m.id=current.id
              union all
              select m.id,m.grupo_id,m.solicitacao_id,m.agente from public.mandatos_codex_grupo m
              join public.comentarios_grupo_privado e on e.mandato_codex_id=m.id and e.grupo_id=m.grupo_id
              join public.mandatos_codex_grupo current on current.id=$2 and current.grupo_id=m.grupo_id
                and current.solicitacao_id=e.id and current.agente='Codex' and current.finalidade='responder'
              where m.grupo_id=$1 and m.agente in ('Muse/TxAI','GPT')
                and m.finalidade='solicitar'
            ), request as (
              select e.id,e.grupo_id from requester m
              join public.grupos_privados g on g.id=m.grupo_id
              join public.comentarios_grupo_privado human on human.id=m.solicitacao_id
                and human.grupo_id=m.grupo_id and human.autor_sujeito_id=g.titular_id
                and human.tipo='comentario'
              join public.comentarios_grupo_privado e on e.mandato_codex_id=m.id
                and e.grupo_id=m.grupo_id and e.autor_nome=m.agente
                and e.atividade_id is not distinct from human.atividade_id
            ), responses as (
              select m.id from public.mandatos_codex_grupo m
              join request r on r.id=m.solicitacao_id and r.grupo_id=m.grupo_id
              join public.comentarios_grupo_privado actual on actual.mandato_codex_id=m.id
                and actual.grupo_id=m.grupo_id and actual.autor_nome='Codex'
              where m.agente='Codex' and m.finalidade='responder'
                and ($3 in ('Muse/TxAI','GPT') or m.id=$2)
            )
            select c.id,c.texto as text,c.autor_nome as author,c.evidencia_commit as commit,
              (select count(*)::int from responses) as "responseCount",
              c.atividade_id as "activityId",m.solicitacao_id as source,m.id as "mandateId"
            from public.comentarios_grupo_privado c
            join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
            where c.grupo_id=$1 and (c.id in (select id from request)
              or m.id in (select id from responses))
            order by c.criado_em,c.id`,[mandate.group_id,mandate.id,agent]);
          if(agent==='GPT'&&rows.some(row=>row.responseCount>1))throw denied();
          return {agent,entries:rows.map(row=>({id:row.id,text:row.text,author:row.author,
            commit:row.commit,activityId:row.activityId,source:row.source,mandateId:row.mandateId}))};
        }
        if (firstSlot && window?.museFirst) {
          // A currently active member of the exact pair may recover both immutable historical entries.
          // The counterpart's expiry/revocation denies that counterpart's own calls; it does not erase history.
          const { rows } = await db.query(`
            with authorized_pair as (
              select muse.id as muse_mandate, codex.id as codex_mandate
              from public.mandatos_codex_grupo muse
              join public.comentarios_grupo_privado source on source.id=muse.solicitacao_id and source.grupo_id=muse.grupo_id
              join public.comentarios_grupo_privado muse_entry on muse_entry.mandato_codex_id=muse.id
                and muse_entry.grupo_id=muse.grupo_id and muse_entry.id=$4 and muse_entry.autor_nome='Muse/TxAI'
              left join public.mandatos_codex_grupo codex on codex.id=$3 and codex.grupo_id=muse.grupo_id
                and codex.solicitacao_id=muse_entry.id and codex.agente='Codex' and codex.finalidade='responder'
              where muse.id=$2 and muse.grupo_id=$1 and muse.agente='Muse/TxAI'
                and muse.finalidade='solicitar' and source.pedido_id=$5 and source.autor_sujeito_id=$6
            )
            select c.id,c.texto as text,c.autor_nome as author,c.evidencia_commit as commit,
                   c.atividade_id as "activityId",
                   m.solicitacao_id as source,m.id as "mandateId"
            from public.comentarios_grupo_privado c
            join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
            where c.grupo_id=$1 and c.id in ($4::uuid,$7::uuid) and exists (
              select 1 from authorized_pair p where m.id=p.muse_mandate or m.id=p.codex_mandate
            ) and ((m.id=$2 and c.id=$4 and c.autor_nome='Muse/TxAI')
              or (m.id=$3 and c.id=$7 and c.autor_nome='Codex'))
            order by c.criado_em,c.id`, [mandate.group_id,firstSlot.museMandateId,
            firstSlot.codexMandateId,firstSlot.museContributionId,firstSlot.requestOperationId,
            window.ownerId,firstSlot.codexContributionId]);
          return { agent, entries: rows };
        }
        let review = reviews().find(item => item.groupId === mandate.group_id &&
          (item.codexMandateId === mandate.id || item.museMandateId === mandate.id) &&
          Date.parse(item.expiresAt) > Date.now());
        if (!review) {
          const slot = window?.slots.find(item => item.codexMandateId === mandate.id ||
            (item.museMandateId === mandate.id && item.codexContributionId === mandate.request_id));
          if (window && slot && window.groupId === mandate.group_id && window.projectId === mandate.project_id) {
            const {rows:[source]} = await db.query<{request_id:string}>(`
              select m.solicitacao_id as request_id from public.mandatos_codex_grupo m
              join public.comentarios_grupo_privado h on h.id=m.solicitacao_id and h.grupo_id=m.grupo_id
              where m.id=$1 and m.grupo_id=$2 and h.pedido_id=$3`,
              [slot.codexMandateId,mandate.group_id,slot.requestOperationId]);
            if (source) review = reviewForAdmittedMandate(window, slot.codexMandateId,
              mandate.group_id, mandate.project_id, source.request_id);
          }
        }
        if (!review) throw denied();
        // Exact pair authorization, never the entire group. RLS remains active.
        const { rows } = await db.query(`
          with authorized_source as (
            select cm.id,cm.solicitacao_id from public.mandatos_codex_grupo cm
            join public.comentarios_grupo_privado h on h.id=cm.solicitacao_id and h.grupo_id=cm.grupo_id
            join public.comentarios_grupo_privado cc on cc.mandato_codex_id=cm.id and cc.grupo_id=cm.grupo_id
            where cm.id=$2 and cm.grupo_id=$1 and cm.agente='Codex' and cc.id=$4
             and cc.autor_nome='Codex' and (h.id=$5::uuid or h.pedido_id=$6::uuid)
          )
          select c.id,c.texto as text,c.autor_nome as author,c.evidencia_commit as commit,
                 c.atividade_id as "activityId",
                 m.solicitacao_id as source,m.id as "mandateId"
          from public.comentarios_grupo_privado c
          join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
          where c.grupo_id=$1 and exists(select 1 from authorized_source) and (
            (m.id=$2 and m.agente='Codex' and c.id=$4)
            or (m.id=$3 and m.agente='Muse/TxAI' and m.solicitacao_id=$4 and c.autor_nome='Muse/TxAI'))
          order by c.criado_em,c.id`, [mandate.group_id,review.codexMandateId,review.museMandateId,
          review.codexContributionId,review.requestId ?? null,review.requestOperationId ?? null]);
        return { agent, entries: rows };
      }
      if (operation.action === 'read') {
        // Human messages have immutable content in the group service.
        const { rows: [request] } = await db.query<SelectedRequest>(`
          select id,texto as text,1 as version,atividade_id as "activityId" from public.comentarios_grupo_privado
          where grupo_id=$1 and id=$2`, [mandate.group_id, mandate.request_id]);
        if (!request) throw denied();
        await db.query('update public.mandatos_codex_grupo set lido_em=coalesce(lido_em,clock_timestamp()) where id=$1', [mandate.id]);
        return { request, mandateId: mandate.id, projectId: mandate.project_id, groupId: mandate.group_id,
          activityId: mandate.activity_id, ...(cooperation ? { agent } : {}) };
      }
      if (operation.action === 'confirm' && operation.requestId !== mandate.request_id) throw denied();
      if (!mandate.read || operation.requestId !== mandate.request_id) {
        throw new ActivityError(409, 'Leia a solicitação autorizada antes de contribuir.');
      }
      if (operation.action === 'confirm') confirmationAuthorized = true;
      // HYLO A0: one result per operation, recovered by a retry of the same payload.
      if (requireClientBinding && mandate.binding_id) await db.query(
        'select pg_advisory_xact_lock(hashtextextended($1,0))',
        [`coop-result:${mandate.binding_id}:${mandate.request_id}:${agent}`]);
      const { rows: previous } = requireClientBinding && mandate.binding_id
        ? await db.query<Contribution>(`
          select c.id,c.texto as text,c.evidencia_commit as commit
          from public.comentarios_grupo_privado c
          join public.mandatos_codex_grupo prior on prior.id=c.mandato_codex_id and prior.grupo_id=c.grupo_id
          where prior.vinculo_cliente=$1 and prior.grupo_id=$2 and prior.solicitacao_id=$3
            and prior.agente=$4 and prior.finalidade=$5
          order by c.criado_em desc limit 2`,
          [mandate.binding_id,mandate.group_id,mandate.request_id,agent,mandate.purpose??null])
        : await db.query<Contribution>(`
          select id,texto as text,evidencia_commit as commit
          from public.comentarios_grupo_privado where mandato_codex_id=$1`,[mandate.id]);
      if (previous.length>1) {
        if (operation.action==='confirm') return {status:'INDETERMINADA' as const};
        throw new ActivityError(409,'Mais de uma contribuição anterior exige reconciliação.');
      }
      const prior=previous[0];
      if (operation.action === 'confirm') {
        if (!prior) return { status: 'AUSENTE' as const };
        if (prior.text !== operation.text || prior.commit !== operation.commit) {
          return { status: 'DIVERGENTE' as const };
        }
        return { status: 'CONFIRMADA' as const, entryId: prior.id };
      }
      if (prior) {
        if (prior.text !== operation.text || prior.commit !== operation.commit) {
          throw new ActivityError(409, 'Este mandato já registrou outra contribuição.');
        }
        return { entryId: prior.id, repeated: true };
      }
      const configuredReview = agent === 'Codex' && requireClientBinding
        ? reviews().find(candidate => candidate.museRegrant && candidate.codexMandateId === mandate.id &&
            candidate.groupId === mandate.group_id && candidate.requestOperationId === mandate.request_operation_id)
          ?? reviewForAdmittedMandate(cooperationWindow(), mandate.id, mandate.group_id, mandate.project_id, mandate.request_id)
        : undefined;
      const review = configuredReview?.museRegrant
        ? { ...configuredReview, requestId: mandate.request_id }
        : configuredReview;
      const firstContributionId = firstSlot && window?.museFirst
        ? (agent === 'Muse/TxAI' ? firstSlot.museContributionId : firstSlot.codexContributionId) : undefined;
      const parameters:(string|null)[] = [mandate.group_id, mandate.id, operation.text, operation.commit];
      const agentValue=cooperation?`$${parameters.push(agent)}`:"'Codex'";
      const entryIdValue=review || firstContributionId
        ?`$${parameters.push(review?.codexContributionId ?? firstContributionId!)}`:null;
      const activityValue=`$${parameters.push(mandate.activity_id)}`;
      const { rows: [entry] } = await db.query<{ id: string }>(`
        insert into public.comentarios_grupo_privado
          (grupo_id, mandato_codex_id, autor_nome, pedido_id, tipo, texto, evidencia_commit, atividade_id${entryIdValue ? ', id' : ''})
        select $1,$2,${agentValue},$2,'comentario',$3,$4,${activityValue}${entryIdValue ? ','+entryIdValue : ''}
        where exists (select 1 from public.mandatos_codex_grupo current
          where current.id=$2 and current.grupo_id=$1 and current.revogado_em is null
            and current.expira_em>clock_timestamp())
        returning id`, parameters);
      if (!entry) throw denied();
      if (review) await bindMuseReview(db, review);
      if (agent === 'Muse/TxAI' && firstSlot && window?.museFirst) {
        await bindCodexAfterMuse(db, window, firstSlot, entry.id);
      }
      return { entryId: entry.id, repeated: false };
    }); }
    catch (error) {
      // Only an already-authorized exact confirmation may report an uncertain
      // database/commit result. An invalid or out-of-scope grant remains denied.
      if (operation?.action === 'confirm' && confirmationAuthorized && !(error instanceof ActivityError)) {
        return { status: 'INDETERMINADA' as const };
      }
      throw error;
    }
  };
}
