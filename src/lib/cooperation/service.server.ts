import 'server-only';
import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import {withTransaction,type Sql,type Transaction} from '../database.server';
import {ownedProfile,profileUser} from '../queries/profiles.server';
import {createPublicQueries} from '../queries/public.server';
import {cooperationContext,cooperationNeedFor} from './contexts';
import {advance,view,type CooperationEvent} from './domain';
import {requireCooperationAuthority} from './authority.server';

const eventsFor=(sql:Sql,activity:string,provider:string)=>sql.query<CooperationEvent&{requestId:string}>(`
 select sequence,version,kind,subject_id as subject,account_id as account,created_at as created,payload,request_id as "requestId"
 from public.cooperation_events where activity_id=$1 and provider_id=$2 order by sequence
`,[activity,provider]);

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
  async read(activity:string){
   const context=cooperationContext(activity);
   if(!context)throw closed();
   const identity=await user();
   return transaction(async sql=>{
    const requester=await ownedProfile(sql,identity.id,context.requester);
    const result=[];
    for(const provider of context.providers){
     const presence=requester??await ownedProfile(sql,identity.id,provider);
     if(!presence)continue;
     const rows=(await eventsFor(sql,activity,provider)).rows;
     const needId=cooperationNeedFor(context,provider);
     if(!rows.length&&needId!==context.needId){
      const interest=await activeInterest(sql,needId,provider);
      if(!interest||(!requester&&interest.owner_auth_user_id!==identity.id))continue;
     }
     const names=(await sql.query<{id:string;nome_publico:string}>(
      'select id,nome_publico from public.sujeitos_publicadores where id=any($1::uuid[])',[[context.requester,provider]])).rows;
     const ownPublicRecord=(await sql.query<{id:string}>(
      'select id from public.registros_autorais where atividade_id=$1 and sujeito_id=$2 and publica',[activity,presence.id])).rows.at(0)?.id;
     const references=rows.flatMap(event=>event.payload.authorRecord?[event.payload.authorRecord]:[]);
     const visibleReferences=new Set(references.length?(await sql.query<{id:string}>(
      'select id from public.registros_autorais where atividade_id=$1 and id=any($2::uuid[]) and publica',[activity,references])).rows.map(row=>row.id):[]);
     result.push({provider,requester:context.requester,subject:presence.id,names,
      ownPublicRecord,...(needId===context.needId?{}:{purpose:'Reparo da balança para a formação'}),
      history:rows.map(({sequence,version,kind,subject,created,payload:{authorRecord,...payload}})=>({
       sequence,version,kind,subject,created,payload,hasPublicReference:Boolean(authorRecord&&visibleReferences.has(authorRecord)),
      })),
      state:view(rows,new Date()).status});
    }
    return result;
   });
  },
  async act(activity:string,input:unknown){
   const context=cooperationContext(activity);
   if(!context||!input||typeof input!=='object'||Array.isArray(input))throw closed();
   const {subject,provider,requestId,...command}=input as Record<string,unknown>;
   if(typeof subject!=='string'||typeof provider!=='string'||typeof requestId!=='string'||!uuid(requestId)||
     !context.providers.includes(provider as never)||![context.requester,provider].includes(subject))throw closed();
   const identity=await user();
   return transaction(async sql=>{
    // Lock in a consistent order before checking authority and reading the version.
    await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[activity+':'+provider]);
    const presence=await ownedProfile(sql,identity.id,subject,true);
    if(!presence)throw closed();
    await requireCooperationAuthority(sql,presence);
    const events=(await eventsFor(sql,activity,provider)).rows;
    const needId=cooperationNeedFor(context,provider);
    const retry=events.find(event=>event.requestId===requestId);
    if(retry){
     if(retry.account!==presence.conta_id||retry.subject!==subject)throw closed();
     const original=advance(events.filter(event=>event.sequence<retry.sequence),{requester:context.requester,provider},
      {subject,account:presence.conta_id},command,new Date(retry.created));
     const samePayload=Object.entries(original.payload).every(([key,value])=>retry.payload[key as keyof typeof retry.payload]===value);
     if(original.kind!==retry.kind||original.version!==retry.version||!samePayload||Object.keys(original.payload).length!==Object.keys(retry.payload).length)
      throw new ActivityError(409,'Identificador de pedido já usado.');
     return;
    }
    if(events.length===0){
     if(needId!==context.needId&&
        (await activeInterest(sql,needId,provider,true))?.owner_auth_user_id!==identity.id)throw closed();
     const source=(await sql.query(`
      select n.id from public.necessidades_projeto n
      join public.atividades a on a.id=$2
      join public.projetos p on p.id=n.projeto_id and p.id=a.projeto_id
      where n.id=$1 and p.sujeito_id=$3 and n.estado='aberta' and n.visibilidade='visivel'
      and a.estado_editorial='publicada'
      and exists(select 1 from public.capacidades c where c.sujeito_id=$4 and c.estado='ativa'
       and c.visibilidade='publica' and c.categoria=any(n.categorias))
     `,[needId,activity,context.requester,provider])).rows[0];
     if(!source)throw closed();
     const published=await createPublicQueries({transaction:operation=>operation(sql)}).get(activity);
     if(published.estado_programacao==='cancelada')throw closed();
    }
    const clock=(await sql.query<{now:Date}>('select clock_timestamp() as now')).rows[0].now;
    const event=advance(events,{requester:context.requester,provider},{subject,account:presence.conta_id},command,clock);
    if(event.payload.authorRecord){
     if(!uuid(event.payload.authorRecord))throw closed();
     const linked=(await sql.query(`
      select id from public.registros_autorais where id=$1 and atividade_id=$2 and sujeito_id=$3 and publica for share
     `,[event.payload.authorRecord,activity,subject])).rows[0];
     if(!linked)throw closed();
    }
    await sql.query(`
     insert into public.cooperation_events(activity_id,need_id,requester_id,provider_id,subject_id,account_id,
      sequence,request_id,kind,version,payload,created_at)
     values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    `,[activity,needId,context.requester,provider,subject,event.account,event.sequence,requestId,
     event.kind,event.version,JSON.stringify(event.payload),event.created]);
   });
  }
 };
}
export const cooperation=createCooperationService();
export type CooperationView=Awaited<ReturnType<typeof cooperation.read>>[number];
