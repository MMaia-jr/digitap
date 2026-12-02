import 'server-only';
import {createHash} from 'node:crypto';
import {withTransaction,type Transaction,type Sql} from '../database.server';
import {FlowError} from '../auth/flow.server';
import {createE4Service} from '../capabilities/service.server';
import {ownedProfile} from '../queries/profiles.server';
import {projectProposalContext,holderContext,type ProposalContext} from './context.server';
import {interpretProposal,type ProposalInterpretation} from './interpret.server';
import {userClient} from '../supabase/server';
import {interpretationFailure} from './operation-failure.server';
import {observeInterpretationRun} from './operation-observation.server';

const contract='g5-operation-2026-11-28';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export type OperationPayload={text:string;context?:ProposalContext};
export type PreparedInterpretation={id:string;digest:string;payload:OperationPayload;recipient:string;purpose:string;expiresAt:string;sources:Array<{kind:string;label:string;version?:number;contentDigest?:string;updatedAt?:string}>};
type Operation={id:string;owner_auth_user_id:string;subject_id:string|null;authorized_payload:OperationPayload;source_snapshot:unknown;payload_sha256:string;status:string;cancel_requested_at:unknown;confirmation_expires_at:Date|string};
type Interpreter=(text:string,context?:ProposalContext,signal?:AbortSignal,metadata?:(value:{generationId:string})=>void)=>Promise<ProposalInterpretation>;
const canonical=(value:unknown):string=>JSON.stringify(value,(_key,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const digest=(v:unknown)=>createHash('sha256').update(canonical(v)).digest('hex');
const unavailable=()=>new FlowError(503,'Não há garantia confirmada de tratamento para esta interpretação. Continue manualmente.');
// Operational attestation, not automatic proof of provider behavior. Remains
// closed until a separately approved review of eligibility/BYOK/data handling.
export function gatewayOperationPolicyApproved(){
  const until=Date.parse(process.env.AI_GATEWAY_POLICY_EXPIRES_AT??'');
  return process.env.AI_GATEWAY_OPERATION_POLICY===contract&&process.env.AI_GATEWAY_SYSTEM_CREDENTIALS_ONLY==='true'&&Number.isFinite(until)&&until>Date.now();
}
async function verifiedRequestSession(actor:string){
  const {data,error}=await(await userClient()).auth.getClaims();
  const id=data?.claims?.session_id;
  if(error||data?.claims?.sub!==actor||typeof id!=='string'||!uuid.test(id))throw new FlowError(403,'Sessão não autorizada.');
  return id;
}
export function createInterpretationOperations(options:{transaction?:Transaction;interpret?:Interpreter;policy?:()=>boolean;requestSession?:(actor:string)=>Promise<string>}={}){
  const tx=options.transaction??withTransaction,interpret=options.interpret??interpretProposal,policy=options.policy??gatewayOperationPolicyApproved;
  const requestSession=options.requestSession??verifiedRequestSession;
  function checkPolicy(){if(!policy()||(process.env.AI_GATEWAY_MODEL??'moonshotai/kimi-k2.6')!=='moonshotai/kimi-k2.6')throw unavailable();}
  async function identity(sql:Sql,actor:string){
    if(!uuid.test(actor))throw new FlowError(401,'Sessão necessária.');
    const sessionId=await requestSession(actor);
    if(!uuid.test(sessionId))throw new FlowError(403,'Sessão não autorizada.');
    const session=await sql.query(`select id from auth.sessions where id=$1 and user_id=$2 and (not_after is null or not_after>clock_timestamp()) for share`,[sessionId,actor]);
    if(!session.rows.length)throw new FlowError(403,'Sessão encerrada.');
    const user=await sql.query(`select id from auth.users where id=$1 and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<=clock_timestamp()) for share`,[actor]);
    if(!user.rows.length)throw new FlowError(403,'Identidade indisponível.');
    const account=(await sql.query(`select id,papel,situacao from public.contas_acesso where auth_user_id=$1 for update`,[actor])).rows[0];
    if(account&&account.situacao!=='ativa')throw new FlowError(403,'Conta indisponível.');
    return {account:account??null,sessionId};
  }
  async function snapshot(sql:Sql,actor:string,sid:string|null){
    const account=await identity(sql,actor);
    if(!sid)return{context:undefined,sources:{account,subject:null}};
    if(!uuid.test(sid))throw new FlowError(422,'Presença inválida.');
    if(!await ownedProfile(sql,actor,sid,true))throw new FlowError(403,'Você não tem autoridade para esta presença.');
    // ownedProfile locks s/c/v; institutional suspension also has its own row.
    const organization=(await sql.query(`select o.id,o.estado_validacao from public.organizacoes o join public.sujeitos_publicadores s on s.organizacao_legada_id=o.id where s.id=$1 for update of o`,[sid])).rows[0];
    if(organization?.estado_validacao==='suspensa')throw new FlowError(403,'Presença institucional suspensa.');
    const e4=createE4Service({transaction:async fn=>fn(sql),verifyUser:async()=>({id:actor,email_confirmed_at:'verified-by-route-and-database'})});
    let full=await e4.context(sid);
    if(full.realizations.length){
      // Editorial withdrawal may not lock the selected subject. Lock its actual
      // records/activities, then read again in the same transaction.
      await sql.query(`select r.id from public.registros_realizacao r join public.atividades a on a.id=r.atividade_id where r.id=any($1::uuid[]) order by r.id for share of r,a`,[full.realizations.map(r=>r.recordId)]);
      full=await e4.context(sid);
    }
    // Collaboration/read access is not permission to send a third party's private
    // knowledge to an interpreter. This first scope includes only holder records.
    const own=holderContext(full);
    const links=(await sql.query(`select v.id,v.versao,v.escopos,v.papel_vinculo from public.vinculos_publicadores v join public.contas_acesso c on c.id=v.conta_id where c.auth_user_id=$1 and v.sujeito_id=$2 and v.atual and v.situacao='ativo' order by v.id for update of v`,[actor,sid])).rows;
    return {context:projectProposalContext(own),sources:{account,organization:organization??null,links,holderContext:own}};
  }
  async function row(sql:Sql,actor:string,id:string){
    if(!uuid.test(id))throw new FlowError(404,'Operação não encontrada.');
    const r=(await sql.query<Operation>('select * from public.interpretation_operations where id=$1 and owner_auth_user_id=$2 for update',[id,actor])).rows[0];
    if(!r)throw new FlowError(404,'Operação não encontrada.');return r;
  }
  async function validate(sql:Sql,actor:string,r:Operation){
    const current=await snapshot(sql,actor,r.subject_id);
    if(digest(current.sources)!==digest(r.source_snapshot)||digest({...r.authorized_payload,context:current.context})!==r.payload_sha256)throw new FlowError(409,'O contexto mudou. Prepare e confira uma nova autorização.');
  }
  const service={
    async read(actor:string,id:string){return tx(async sql=>{
      const r=await row(sql,actor,id);await identity(sql,actor);
      if(r.subject_id&&!await ownedProfile(sql,actor,r.subject_id,true))throw new FlowError(403,'Presença não autorizada.');
      return{id:r.id,status:r.status,digest:r.payload_sha256,recipient:'Vercel AI Gateway → Moonshot AI',contract};
    });},
    async prepare(actor:string,text:string,subjectId?:string):Promise<PreparedInterpretation>{
      checkPolicy();
      if(typeof text!=='string'||!text.trim()||text.length>2000||text.includes('/meu-espaco/ideia?'))throw new FlowError(422,'Confira a proposta de até 2.000 caracteres, sem referências pessoais internas.');
      return tx(async sql=>{
        const snap=await snapshot(sql,actor,subjectId??null),payload:OperationPayload={text,...(snap.context?{context:snap.context}:{})};
        if(Buffer.byteLength(canonical(payload))>128000||Buffer.byteLength(canonical(snap.sources))>128000)throw new FlowError(422,'Contexto muito extenso. Continue manualmente ou reduza a seleção.');
        const hash=digest(payload);
        const r=(await sql.query<{id:string;confirmation_expires_at:Date}>(`insert into public.interpretation_operations(owner_auth_user_id,subject_id,purpose,recipient,model,allowed_providers,zero_data_retention,disallow_prompt_training,contract_version,authorized_payload,source_snapshot,payload_sha256,confirmation_expires_at) values($1,$2,'interpretar_proposta','vercel-ai-gateway','moonshotai/kimi-k2.6',array['moonshotai'],true,true,$3,$4::jsonb,$5::jsonb,$6,clock_timestamp()+interval '9 minutes') returning id,confirmation_expires_at`,[actor,subjectId??null,contract,JSON.stringify(payload),JSON.stringify(snap.sources),hash])).rows[0];
        const holder='holderContext'in snap.sources?snap.sources.holderContext:undefined;
        const sources=holder?[
          ...holder.capabilities.map(c=>({kind:'Capacidade declarada',label:c.description,version:c.version,updatedAt:c.updatedAt})),
          ...holder.projects.map(p=>({kind:'Projeto próprio',label:p.title,contentDigest:digest({title:p.title,description:p.description,year:p.year})})),
          ...holder.needs.map(n=>({kind:'Necessidade própria',label:n.description,version:n.version,updatedAt:n.updatedAt})),
          ...holder.realizations.map(v=>({kind:'Realização declarada',label:v.description,version:v.version,updatedAt:v.publishedAt})),
        ]:[];
        return{id:r.id,digest:hash,payload,recipient:'Vercel AI Gateway → Moonshot AI',purpose:'Interpretar esta proposta para revisão humana, sem publicar ou executar ações',expiresAt:new Date(r.confirmation_expires_at).toISOString(),sources};
      });
    },
    async admit(actor:string,id:string,confirmedDigest:string){
      checkPolicy();return tx(async sql=>{
        const r=await row(sql,actor,id);
        if(r.status!=='prepared'||r.cancel_requested_at||confirmedDigest!==r.payload_sha256||new Date(r.confirmation_expires_at).getTime()<=Date.now())throw new FlowError(409,'Autorização indisponível, expirada ou já utilizada. Prepare outra operação.');
        await validate(sql,actor,r);
        checkPolicy();
        const consumed=await sql.query(`update public.interpretation_operations set status='admitted' where id=$1 and owner_auth_user_id=$2 and status='prepared' returning id`,[id,actor]);
        if(consumed.rowCount!==1)throw new FlowError(409,'Autorização já utilizada.');
        return r.authorized_payload;
      });
    },
    async disclose(actor:string,id:string){
      checkPolicy();return tx(async sql=>{
        const r=await row(sql,actor,id);
        if(r.status!=='completed'||r.cancel_requested_at)throw new FlowError(403,'Divulgação não autorizada.');
        await validate(sql,actor,r);
        checkPolicy();
        const result=await sql.query(`update public.interpretation_operations set status='disclosure_admitted' where id=$1 and owner_auth_user_id=$2 and status='completed' returning id`,[id,actor]);
        if(result.rowCount!==1)throw new FlowError(403,'Divulgação não autorizada.');
      });
    },
    async cancel(actor:string,id:string){return tx(async sql=>{await identity(sql,actor);await row(sql,actor,id);await sql.query(`update public.interpretation_operations set status=case when status='prepared' then 'cancelled' else status end,cancel_requested_at=coalesce(cancel_requested_at,clock_timestamp()) where id=$1 and owner_auth_user_id=$2`,[id,actor]);});},
    async run(actor:string,id:string,confirmedDigest:string,signal?:AbortSignal){
      const observation=observeInterpretationRun(id,signal);
      try{
      if(signal?.aborted)throw new FlowError(499,'Operação cancelada antes da admissão.');
      const payload=await service.admit(actor,id,confirmedDigest);
      const controller=new AbortController(),combined=signal?AbortSignal.any([signal,controller.signal]):controller.signal;
      // Cooperative best-effort cancellation. A suspended process cannot promise
      // immediate cancellation; admitted transport remains allowed by contract.
      let checking=false;
      const timer=setInterval(()=>{if(checking)return;checking=true;void tx(async sql=>{const r=await row(sql,actor,id);if(r.cancel_requested_at)throw new FlowError(403,'Cancelamento solicitado.');await snapshot(sql,actor,r.subject_id);}).catch(()=>{observation.guardAbort();controller.abort();}).finally(()=>{checking=false;});},2000);
      timer.unref?.();
      let generationId:string|null=null;
      try{
        observation.phase='processing';observation.interpreterCalls=1;
        const result=await interpret(payload.text,payload.context,combined,metadata=>{if(/^[A-Za-z0-9_-]{1,160}$/.test(metadata.generationId))generationId=metadata.generationId;});
        if(combined.aborted)throw new FlowError(499,'Cancelamento solicitado. O processamento externo pode ter ocorrido.');
        observation.phase='completion_record';
        await tx(sql=>sql.query(`update public.interpretation_operations set status='completed',generation_id=$3 where id=$1 and owner_auth_user_id=$2 and status='admitted'`,[id,actor,generationId]));
        observation.phase='disclosure';
        await service.disclose(actor,id);
        observation.completed();
        return result;
      }catch(error){
        if(observation.phase==='processing')observation.processingFailure(error);
        // Never replay a committed or uncertain admission, including SDK failure.
        await tx(sql=>sql.query(`update public.interpretation_operations set status='uncertain',generation_id=$3 where id=$1 and owner_auth_user_id=$2 and status='admitted'`,[id,actor,generationId])).catch(()=>{});
        throw interpretationFailure(error);
      }finally{clearInterval(timer);}
      }catch(error){observation.failed(error);throw error;}
      finally{observation.finish();}
    },
  };
  return service;
}
export const interpretationOperations=createInterpretationOperations();
