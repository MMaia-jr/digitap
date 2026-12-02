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
export function createCooperationService({transaction=withTransaction,actor=profileUser}:
 {transaction?:Transaction;actor?:typeof profileUser}={}){
 async function user(){
  const identity=await actor();
  if(!identity?.email_confirmed_at)throw new ActivityError(401,'Entre em uma conta confirmada.');
  return identity;
 }
 return {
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
