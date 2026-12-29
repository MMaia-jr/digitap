import 'server-only';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import {withTransaction,type Sql,type Transaction} from '../database.server';
import {ownedProfile,profileUser} from '../queries/profiles.server';
import {createPublicQueries} from '../queries/public.server';
import {cooperationContext,cooperationNeedFor} from './contexts';
import {advance,view} from './domain';
import {requireCooperationAuthority} from './authority.server';
import {loadNegotiation,findLegacyNegotiation,insertNegotiation,negotiationEvents,appendNegotiationEvent,negotiationConflict,type Negotiation} from './negotiations.server';

async function activeInterest(sql:Sql,needId:string,provider:string,lock=false){
 return (await sql.query<{owner_auth_user_id:string}>(
  `select owner_auth_user_id from public.interesses_necessidade
   where necessidade_id=$1 and sujeito_id=$2 and status='ativo'${lock?' for share':''}`,[needId,provider])).rows.at(0);
}

const closed=()=>new ActivityError(404,'Cooperação indisponível para esta presença.');
type ContextSelection={activityId:string;needId:string;interestId:string;providerId:string;subjectId:string};
type SelectedContextRow={
 activity_id:string;activity_project:string;activity_subject:string;activity_state:string;activity_schedule:string;published_version:number;
 coordination_state:string|null;coordination_version:number|null;
 need_id:string;need_project:string;need_state:string;need_visibility:string;need_description:string;need_version:number;
 project_id:string;requester_id:string;requester_name:string;requester_state:string;requester_type:string;requester_organization:string|null;
 provider_id:string;provider_name:string;provider_state:string;provider_type:string;
 interest_id:string;interest_need:string;interest_subject:string;interest_state:string;interest_version:number;interest_owner:string;
 collaboration_id:string;collaboration_project:string;collaboration_subject:string;collaboration_state:string;collaboration_role:string;
};
export function createCooperationService({transaction=withTransaction,actor=profileUser}:
 {transaction?:Transaction;actor?:typeof profileUser}={}){
 async function user(){
  const identity=await actor();
  if(!identity?.email_confirmed_at)throw new ActivityError(401,'Entre em uma conta confirmada.');
  return identity;
 }
 async function currentPresence(sql:Sql,identity:{id:string},subject:string){
  const locked=(await sql.query(`select s.id from public.vinculos_publicadores v
   join public.contas_acesso c on c.id=v.conta_id join public.sujeitos_publicadores s on s.id=v.sujeito_id
   where s.id=$1 and c.auth_user_id=$2 for share of v,c,s`,[subject,identity.id])).rows[0];
  if(!locked)throw closed();
  const presence=await ownedProfile(sql,identity.id,subject);if(!presence)throw closed();
  return presence;
 }
 async function authorize(sql:Sql,n:Negotiation,identity:NonNullable<Awaited<ReturnType<typeof profileUser>>>,subject:string){
  if(![n.requester_id,n.provider_id].includes(subject))throw closed();
  const presence=await currentPresence(sql,identity,subject);
  await requireCooperationAuthority(sql,presence);
  if(!n.legacy){
   if(!n.activity_id||!n.need_id||!n.interest_id)throw closed();
   const selected=await createCooperationService({transaction:fn=>fn(sql),actor:async()=>identity}).resolveContext({
    activityId:n.activity_id,needId:n.need_id,interestId:n.interest_id,providerId:n.provider_id,subjectId:subject});
   if(selected.requester.id!==n.requester_id)throw closed();
  }
  return presence;
 }
 async function present(sql:Sql,n:Negotiation|null,activity:string,requester:string,provider:string,presence:NonNullable<Awaited<ReturnType<typeof ownedProfile>>>,purpose?:string){
  const rows=await negotiationEvents(sql,n?.id??null);
  const names=(await sql.query<{id:string;nome_publico:string}>('select id,nome_publico from public.sujeitos_publicadores where id=any($1::uuid[])',[[requester,provider]])).rows;
  const ownPublicRecord=(await sql.query<{id:string}>('select id from public.registros_autorais where atividade_id=$1 and sujeito_id=$2 and publica',[activity,presence.id])).rows.at(0)?.id;
  const references=rows.flatMap(event=>event.payload.authorRecord?[event.payload.authorRecord]:[]);
  const visible=new Set(references.length?(await sql.query<{id:string}>('select id from public.registros_autorais where atividade_id=$1 and id=any($2::uuid[]) and publica',[activity,references])).rows.map(row=>row.id):[]);
  return {provider,requester,subject:presence.id,names,ownPublicRecord,...(n?{negotiationId:n.id}:{}),...(purpose?{purpose}:{}),
   history:rows.map(({sequence,legacySequence,version,kind,subject,created,payload:{authorRecord,...payload}})=>({sequence,legacySequence:legacySequence??sequence,version,kind,subject,created,payload,hasPublicReference:Boolean(authorRecord&&visible.has(authorRecord))})),
   state:view(rows,new Date(),n?.id).status};
 }
 async function apply(sql:Sql,n:Negotiation,presence:NonNullable<Awaited<ReturnType<typeof ownedProfile>>>,input:Record<string,unknown>){
  const {requestId,...command}=input;
  if(!uuid(requestId)||Object.keys(command).some(key=>!['kind','expected','text','amount','expires','modality','target','occurred','authorRecord','outcome'].includes(key)))throw closed();
  const events=await negotiationEvents(sql,n.id),scope={requester:n.requester_id,provider:n.provider_id,negotiationId:n.id};
  const retry=events.find(e=>e.requestId===requestId);
  if(retry){
   if(retry.subject!==presence.id||retry.account!==presence.conta_id)throw closed();
   const original=advance(events.filter(e=>e.sequence<retry.sequence),scope,{subject:presence.id,account:presence.conta_id},command,new Date(retry.created));
   if(original.kind!==retry.kind||original.version!==retry.version||!isDeepStrictEqual(original.payload,retry.payload))throw negotiationConflict();
   return;
  }
  const clock=(await sql.query<{now:Date}>('select clock_timestamp() as now')).rows[0].now;
  const event=advance(events,scope,{subject:presence.id,account:presence.conta_id},command,clock);
  if(event.payload.authorRecord){
   if(!n.activity_id||!uuid(event.payload.authorRecord))throw closed();
   if(!(await sql.query('select id from public.registros_autorais where id=$1 and atividade_id=$2 and sujeito_id=$3 and publica for share',[event.payload.authorRecord,n.activity_id,presence.id])).rows[0])throw closed();
  }
  await appendNegotiationEvent(sql,n,event,String(requestId));
 }
 return {
  async resolveContext(input:unknown){
   const keys=['activityId','needId','interestId','providerId','subjectId'];
   if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==keys.length||
    Object.keys(input).some(key=>!keys.includes(key))||keys.some(key=>!uuid((input as Record<string,unknown>)[key])))throw closed();
   const selection=Object.fromEntries(keys.map(key=>[key,(input as Record<string,string>)[key].toLowerCase()])) as ContextSelection;
   const identity=await user();
   return transaction(async sql=>{
    // Shared locks preserve current ownership without exclusive-lock cycles between readers.
    // Eligibility stays in ownedProfile; these locks add no permission or data mutation.
    const ownership=(await sql.query(`select s.id from public.vinculos_publicadores v
     join public.contas_acesso c on c.id=v.conta_id
     join public.sujeitos_publicadores s on s.id=v.sujeito_id
     where s.id=$1 and c.auth_user_id=$2 for share of v,c,s`,[selection.subjectId,identity.id])).rows[0];
    if(!ownership)throw closed();
    const presence=await ownedProfile(sql,identity.id,selection.subjectId);
    if(!presence)throw closed();
    await requireCooperationAuthority(sql,presence);
    const row=(await sql.query<SelectedContextRow>(`
     select a.id as activity_id,a.projeto_id as activity_project,a.sujeito_id as activity_subject,
      a.estado_editorial as activity_state,a.estado_programacao as activity_schedule,a.numero_versao_publicada as published_version,
      a.projeto_aprovacao as coordination_state,a.projeto_versao_aprovada as coordination_version,
      n.id as need_id,n.projeto_id as need_project,n.estado as need_state,n.visibilidade as need_visibility,n.descricao as need_description,n.versao as need_version,
      p.id as project_id,r.id as requester_id,r.nome_publico as requester_name,r.estado as requester_state,r.tipo as requester_type,r.organizacao_legada_id as requester_organization,
      s.id as provider_id,s.nome_publico as provider_name,s.estado as provider_state,s.tipo as provider_type,
      i.id as interest_id,i.necessidade_id as interest_need,i.sujeito_id as interest_subject,i.status as interest_state,i.versao as interest_version,i.owner_auth_user_id as interest_owner,
      v.id as collaboration_id,v.projeto_id as collaboration_project,v.sujeito_id as collaboration_subject,v.status as collaboration_state,v.papel as collaboration_role
     from public.necessidades_projeto n
     join public.projetos p on p.id=n.projeto_id
     join public.atividades a on a.projeto_id=p.id
     join public.sujeitos_publicadores r on r.id=p.sujeito_id
     join public.sujeitos_publicadores s on s.id=$4
     join public.interesses_necessidade i on i.necessidade_id=n.id and i.sujeito_id=s.id
     join public.vinculos_colaboracao v on v.projeto_id=p.id and v.sujeito_id=s.id
     where a.id=$1 and n.id=$2 and i.id=$3
     for share of n,p,a,r,s,i,v
    `,[selection.activityId,selection.needId,selection.interestId,selection.providerId])).rows[0];
    if(!row||row.activity_id!==selection.activityId||row.need_id!==selection.needId||row.interest_id!==selection.interestId||row.provider_id!==selection.providerId||
     row.activity_project!==row.project_id||row.need_project!==row.project_id||row.interest_need!==row.need_id||row.interest_subject!==row.provider_id||
     row.collaboration_project!==row.project_id||row.collaboration_subject!==row.provider_id||row.requester_id===row.provider_id||
     row.need_state!=='aberta'||row.need_visibility!=='visivel'||row.interest_state!=='ativo'||row.collaboration_state!=='ativo'||
     row.activity_state!=='publicada'||row.activity_schedule==='cancelada'||row.requester_state!=='ativo'||
     !['pendente','ativo'].includes(row.provider_state)||row.provider_type!=='pessoa_fisica'||
     ![row.requester_id,row.provider_id].includes(presence.id)||
     (presence.id===row.provider_id&&row.interest_owner!==identity.id))throw closed();
    await requireCooperationAuthority(sql,{id:row.requester_id,tipo:row.requester_type,organizacao_legada_id:row.requester_organization});
    if(row.activity_subject!==row.requester_id){
     if(row.coordination_state!=='aprovada'||row.coordination_version!==row.published_version)throw closed();
     const member=(await sql.query(`select v.id from public.vinculos_colaboracao v
      join public.sujeitos_publicadores s on s.id=v.sujeito_id
      where v.projeto_id=$1 and v.sujeito_id=$2 and v.status='ativo'
       and s.tipo='pessoa_fisica' and s.estado in ('pendente','ativo') for share of v,s`,[row.project_id,row.activity_subject])).rows[0];
     if(!member)throw closed();
    }
    let published;
    try{published=await createPublicQueries({transaction:operation=>operation(sql)}).get(row.activity_id);}
    catch(error){if(error instanceof ActivityError&&error.status===404)throw closed();throw error;}
    if(published.versao!==row.published_version||published.estado_programacao==='cancelada')throw closed();
    // This is an ephemeral selection, never a proposal or a lane in cooperation_events.
    return {projectId:row.project_id,subjectId:presence.id,selection:'explicit' as const,agreement:false as const,
     activity:{id:row.activity_id,title:published.titulo,state:row.activity_state,schedule:published.estado_programacao,version:published.versao},
     need:{id:row.need_id,description:row.need_description,state:row.need_state,visibility:row.need_visibility,version:row.need_version},
     requester:{id:row.requester_id,name:row.requester_name,state:row.requester_state},
     interested:{id:row.provider_id,name:row.provider_name,state:row.provider_state},
     interest:{id:row.interest_id,state:row.interest_state,version:row.interest_version},
     collaboration:{id:row.collaboration_id,state:row.collaboration_state,role:row.collaboration_role}};
   });
  },
  async startNegotiation(selection:unknown,requestId:string):Promise<{negotiationId:string}>{
   if(!uuid(requestId))throw closed();const identity=await user();
   return transaction(async sql=>{
    const selected=await createCooperationService({transaction:fn=>fn(sql),actor:async()=>identity}).resolveContext(selection);
    const presence=await currentPresence(sql,identity,selected.subjectId);
    await requireCooperationAuthority(sql,presence);
    await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',['cooperation-start:'+presence.conta_id+':'+requestId]);
    const old=(await sql.query<Negotiation>('select * from public.cooperation_negotiations where started_by_account_id=$1 and start_request_id=$2',[presence.conta_id,requestId])).rows[0];
    if(old){
     if(old.legacy||old.activity_id!==selected.activity.id||old.need_id!==selected.need.id||old.interest_id!==selected.interest.id||old.provider_id!==selected.interested.id||old.requester_id!==selected.requester.id)throw negotiationConflict();
     return {negotiationId:old.id};
    }
    const n=await insertNegotiation(sql,{activity_id:selected.activity.id,need_id:selected.need.id,purchase_id:null,requester_id:selected.requester.id,provider_id:selected.interested.id,interest_id:selected.interest.id,legacy:false,started_by_account_id:presence.conta_id,start_request_id:requestId});
    return {negotiationId:n.id};
   });
  },
  async readNegotiation(id:string,subject:string,expectedActivity?:string){
   const identity=await user();return transaction(async sql=>{
    const n=await loadNegotiation(sql,id);if(!n?.activity_id)throw closed();
    if(expectedActivity!==undefined&&n.activity_id!==expectedActivity)throw closed();
    const presence=await authorize(sql,n,identity,subject);
    return present(sql,n,n.activity_id,n.requester_id,n.provider_id,presence);
   });
  },
  async actNegotiation(id:string,subject:string,input:Record<string,unknown>):Promise<void>{
   const identity=await user();return transaction(async sql=>{
    const n=await loadNegotiation(sql,id,true);if(!n?.activity_id)throw closed();
    const presence=await authorize(sql,n,identity,subject);await apply(sql,n,presence,input);
   });
  },
  async read(activity:string){
   const context=cooperationContext(activity);if(!context)throw closed();const identity=await user();
   return transaction(async sql=>{
    const requester=await ownedProfile(sql,identity.id,context.requester);const result=[];
    for(const provider of context.providers){
     const presence=requester??await ownedProfile(sql,identity.id,provider);if(!presence)continue;
     const need=cooperationNeedFor(context,provider);
     let n=await findLegacyNegotiation(sql,activity,need,provider);
     if(n){n=await loadNegotiation(sql,n.id);if(!n||n.requester_id!==context.requester)throw closed();}
     if(!n&&need!==context.needId){const interest=await activeInterest(sql,need,provider);if(!interest||(!requester&&interest.owner_auth_user_id!==identity.id))continue;}
     result.push(await present(sql,n,activity,context.requester,provider,presence,need===context.needId?undefined:'Reparo da balança para a formação'));
    }
    return result;
   });
  },
  async act(activity:string,input:unknown):Promise<void>{
   if(!input||typeof input!=='object'||Array.isArray(input))throw closed();
   const {subject,provider,requestId,negotiationId,...command}=input as Record<string,unknown>;
   if(typeof subject!=='string'||typeof provider!=='string'||!uuid(requestId))throw closed();
   const identity=await user();
   if(negotiationId!==undefined){
    if(typeof negotiationId!=='string')throw closed();
    return transaction(async sql=>{
     const n=await loadNegotiation(sql,negotiationId,true);
     if(!n||n.activity_id!==activity||n.provider_id!==provider)throw closed();
     const presence=await authorize(sql,n,identity,subject);await apply(sql,n,presence,{requestId,...command});
    });
   }
   const context=cooperationContext(activity);
   if(!context||!context.providers.includes(provider as never)||![context.requester,provider].includes(subject))throw closed();
   return transaction(async sql=>{
    const need=cooperationNeedFor(context,provider);
    // Bootstrap compatibility only. Existing histories lock their own negotiation row.
    await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',['cooperation-bootstrap:'+activity+':'+need+':'+provider]);
    let n=await findLegacyNegotiation(sql,activity,need,provider);
    if(n){n=await loadNegotiation(sql,n.id,true);if(!n||n.requester_id!==context.requester)throw closed();}
    const presence=await currentPresence(sql,identity,subject);await requireCooperationAuthority(sql,presence);
    // Old clients cannot silently acknowledge a retry from another negotiation.
    const foreign=(await sql.query('select negotiation_id from public.cooperation_events where activity_id=$1 and provider_id=$2 and request_id=$3 and negotiation_id is distinct from $4 limit 1',[activity,provider,requestId,n?.id??null])).rows[0];
    if(foreign)throw negotiationConflict();
    if(!n){
     if(command.kind!=='proposta'||subject!==provider)throw negotiationConflict();
     if(need!==context.needId&&(await activeInterest(sql,need,provider,true))?.owner_auth_user_id!==identity.id)throw closed();
     const source=(await sql.query(`select n.id from public.necessidades_projeto n join public.atividades a on a.id=$2
      join public.projetos p on p.id=n.projeto_id and p.id=a.projeto_id
      where n.id=$1 and p.sujeito_id=$3 and n.estado='aberta' and n.visibilidade='visivel' and a.estado_editorial='publicada'
      and exists(select 1 from public.capacidades c where c.sujeito_id=$4 and c.estado='ativa' and c.visibilidade='publica' and c.categoria=any(n.categorias))`,[need,activity,context.requester,provider])).rows[0];
     if(!source)throw closed();
     if((await createPublicQueries({transaction:fn=>fn(sql)}).get(activity)).estado_programacao==='cancelada')throw closed();
     const nid=randomUUID();
     advance([],{requester:context.requester,provider,negotiationId:nid},{subject,account:presence.conta_id},command,new Date());
     n=await insertNegotiation(sql,{activity_id:activity,need_id:need,purchase_id:null,requester_id:context.requester,provider_id:provider,interest_id:null,legacy:true,started_by_account_id:presence.conta_id,start_request_id:String(requestId)},nid);
    }
    await apply(sql,n,presence,{requestId,...command});
   });
  }
 };
}
export const cooperation=createCooperationService();
export type CooperationView=Awaited<ReturnType<typeof cooperation.read>>[number];
