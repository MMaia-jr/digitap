import 'server-only';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import {withTransaction,type Sql,type Transaction} from '../database.server';
import {profileUser} from '../queries/profiles.server';
import {commercialPresence} from './presences.server';
import {createE4Service} from '../capabilities/service.server';
import {isDemonstrationSubject} from '../territory/demonstration';
import {advance,view,type CooperationEvent} from '../cooperation/domain';
import {requireCooperationAuthority} from '../cooperation/authority.server';
import {findCommercialNegotiation,loadNegotiation,insertNegotiation,negotiationEvents,appendNegotiationEvent,negotiationConflict} from '../cooperation/negotiations.server';
import {parseDemand,parseQuote,compareQuote,demandInput,type Demand,type Quote} from './domain';
const missing=():never=>{throw new ActivityError(404,'Pedido indisponível para esta presença.');};
const conflict=():never=>{throw new ActivityError(409,'As condições mudaram. Recarregue e confira a versão.');};
const id=(v:unknown)=>{if(!uuid(v))return missing();return String(v);};
type Root={id:string;buyer_id:string;account_id:string;version:number;state:string;selected_provider_id:string|null;selected_quote_version:number|null;origin_id:string|null};
type Header={title:string;delivery_from:string;delivery_by:string;quality:string;baseline_cents:string|null;baseline_source:string|null;baseline_equivalent:boolean|null};
type QuoteRow={provider_id:string;version:number;request_version:number;expires:string;delivery:string;quality:string;payment:string;freight:Quote['freight'];freight_cents:string|null;total_cents:string;created_at:string};
const eventsFor=async(sql:Sql,purchase:string,provider:string)=>{
 const found=await findCommercialNegotiation(sql,purchase,provider);
 const n=found?await loadNegotiation(sql,found.id):null;
 return negotiationEvents(sql,n?.id??null);
};
async function append(sql:Sql,root:Root,provider:string,event:CooperationEvent,requestId:string){
 const found=await findCommercialNegotiation(sql,root.id,provider);
 const n=found?await loadNegotiation(sql,found.id,true):null;
 if(!n||n.requester_id!==root.buyer_id||n.provider_id!==provider||n.purchase_id!==root.id)throw negotiationConflict();
 await appendNegotiationEvent(sql,n,event,requestId);
}
async function quoteNegotiation(sql:Sql,root:Root,provider:string,account:string){
 let n=await findCommercialNegotiation(sql,root.id,provider);
 if(n)n=await loadNegotiation(sql,n.id,true);
 else n=await insertNegotiation(sql,{activity_id:null,need_id:null,purchase_id:root.id,requester_id:root.buyer_id,provider_id:provider,interest_id:null,legacy:true,started_by_account_id:account,start_request_id:randomUUID()});
 if(!n||n.requester_id!==root.buyer_id||n.provider_id!==provider||n.purchase_id!==root.id)throw negotiationConflict();
 return n;
}
async function demandFor(sql:Sql,r:Root,version=r.version):Promise<Demand>{
 const h=(await sql.query<Header>(`select title,delivery_from::text,delivery_by::text,quality,baseline_cents,baseline_source,baseline_equivalent from public.commercial_revisions where request_id=$1 and version=$2`,[r.id,version])).rows[0];if(!h)return missing();
 const items=(await sql.query<{description:string;quantity_milli:string;unit:string}>(`select description,quantity_milli,unit from public.commercial_items where request_id=$1 and request_version=$2 order by position`,[r.id,version])).rows;
 return{title:h.title,deliveryFrom:h.delivery_from,deliveryBy:h.delivery_by,quality:h.quality,items:items.map(i=>({description:i.description,quantityMilli:Number(i.quantity_milli),unit:i.unit})),baseline:h.baseline_cents===null?null:{cents:Number(h.baseline_cents),source:h.baseline_source!,equivalent:h.baseline_equivalent!}};
}
async function storeDemand(sql:Sql,r:Root,d:Demand){await sql.query(`insert into public.commercial_revisions(request_id,version,title,delivery_from,delivery_by,quality,baseline_cents,baseline_source,baseline_equivalent) values($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[r.id,r.version,d.title,d.deliveryFrom,d.deliveryBy,d.quality,d.baseline?.cents??null,d.baseline?.source??null,d.baseline?.equivalent??null]);for(const [pos,i] of d.items.entries())await sql.query(`insert into public.commercial_items(request_id,request_version,position,description,quantity_milli,unit) values($1,$2,$3,$4,$5,$6)`,[r.id,r.version,pos+1,i.description,i.quantityMilli,i.unit]);}
async function quoteFor(sql:Sql,r:Root,q:QuoteRow):Promise<Quote>{const rows=(await sql.query<{position:number;quantity_milli:string;unit:string;unit_cents:string}>(`select position,quantity_milli,unit,unit_cents from public.commercial_quote_items where request_id=$1 and provider_id=$2 and quote_version=$3 order by position`,[r.id,q.provider_id,q.version])).rows;return{expires:q.expires,delivery:q.delivery,quality:q.quality,payment:q.payment,freight:q.freight,freightCents:q.freight_cents===null?null:Number(q.freight_cents),totalCents:Number(q.total_cents),items:rows.map(i=>({position:i.position,quantityMilli:Number(i.quantity_milli),unit:i.unit,unitCents:Number(i.unit_cents)}))};}
export function createCommerceService({transaction=withTransaction,actor=profileUser}:{transaction?:Transaction;actor?:typeof profileUser}={}){
 async function user(){const u=await actor();if(!u?.email_confirmed_at)throw new ActivityError(401,'Entre em uma conta confirmada para preservar a autoria e o acesso privado.');return u;}
 async function access(sql:Sql,auth:string,sid:string,pid:string,write=false,operation:'read'|'edit'|'send'='read'){
  // Context first: counterpart FK checks must not meet a publisher row held by a waiting party.
  if(write)await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',['commerce:'+id(pid)]);
  const owner=await commercialPresence(sql,auth,id(sid),operation,write);if(!owner)return missing();
  const r=(await sql.query<Root>('select * from public.commercial_requests where id=$1'+(write?' for update':''),[id(pid)])).rows[0];if(!r)return missing();
  const buyer=r.buyer_id===sid;if(buyer&&owner.tipo==='pessoa_fisica'&&r.account_id!==owner.conta_id)return missing();
  if(!buyer&&!(await sql.query('select provider_id from public.commercial_access where request_id=$1 and provider_id=$2 and active'+(write?' for share':''),[r.id,sid])).rows[0])return missing();
  return{owner,r,buyer};
 }
 const api={
  async list(subject:string){const u=await user();return transaction(async sql=>{if(!await commercialPresence(sql,u.id,id(subject)))return missing();return(await sql.query<{id:string;version:number;state:string;title:string;buyer_id:string}>(`select r.id,r.version,r.state,r.buyer_id,v.title from public.commercial_requests r join public.commercial_revisions v on v.request_id=r.id and v.version=r.version where r.buyer_id=$1 or exists(select 1 from public.commercial_access a where a.request_id=r.id and a.provider_id=$1 and a.active) order by r.created_at desc`,[subject])).rows;});},
  async read(subject:string,purchase:string){const u=await user();return transaction(async sql=>{
   const {r,buyer,owner}=await access(sql,u.id,subject,purchase),d=await demandFor(sql,r);
   const rows=(await sql.query<QuoteRow>(`select provider_id,version,request_version,expires::text,delivery::text,quality,payment,freight,freight_cents,total_cents,created_at::text from public.commercial_quotes where request_id=$1 and ($2::boolean or provider_id=$3) order by provider_id,version`,[r.id,buyer,subject])).rows;
   const quotes=[];for(const q of rows){const value=await quoteFor(sql,r,q),events=await eventsFor(sql,r.id,q.provider_id);quotes.push({provider:q.provider_id,version:q.version,requestVersion:q.request_version,created:q.created_at,value,comparison:compareQuote(d,value,new Date().toISOString().slice(0,10)),state:view(events,new Date()).status,history:events.map(({sequence,version,kind,subject,created,payload})=>({sequence,version,kind,subject,created,payload}))});}
   const accessRows=buyer?(await sql.query<{provider_id:string;active:boolean}>('select provider_id,active from public.commercial_access where request_id=$1',[r.id])).rows:[];
   const names=(await sql.query<{id:string;nome_publico:string}>(`select id,nome_publico from public.sujeitos_publicadores where id=any($1::uuid[])`,[[r.buyer_id,...new Set([...rows.map(q=>q.provider_id),...accessRows.map(a=>a.provider_id)])]])).rows;
   return{...({permissions:{edit:owner.canEdit,send:owner.canSend,editRequest:buyer&&owner.canEdit&&r.account_id===owner.conta_id}} as {permissions?:{edit:boolean;send:boolean;editRequest:boolean}}),id:r.id,version:r.version,state:r.state,buyer:r.buyer_id,isBuyer:buyer,selectedProvider:buyer||r.selected_provider_id===subject?r.selected_provider_id:null,selectedQuote:buyer||r.selected_provider_id===subject?r.selected_quote_version:null,origin:r.origin_id,demand:buyer?d:{...d,baseline:null},quotes,names,access:accessRows};
  });},
  async save(subject:string,purchase:string,expected:number,input:unknown){const u=await user(),d=parseDemand(input);return transaction(async sql=>{
   await sql.query('select pg_advisory_xact_lock(hashtextextended($1,0))',['commerce:'+id(purchase)]);
   const owner=await commercialPresence(sql,u.id,id(subject),'edit',true);if(!owner)return missing();
   let r=(await sql.query<Root>('select * from public.commercial_requests where id=$1 for update',[purchase])).rows[0];
   if(r){if(r.buyer_id!==subject)return missing();if(r.account_id!==owner.conta_id)throw new ActivityError(403,'A revisão conserva a autoria do criador. Prepare um novo rascunho a partir deste pedido para registrar suas condições.');if(expected===0&&r.version===1&&JSON.stringify(await demandFor(sql,r))===JSON.stringify(d))return{id:r.id,version:r.version};if(r.version!==expected||!['draft','open'].includes(r.state))return conflict();r={...r,version:r.version+1};await sql.query('update public.commercial_requests set version=$2 where id=$1',[r.id,r.version]);}
   else{if(expected!==0)return conflict();r=(await sql.query<Root>('insert into public.commercial_requests(id,buyer_id,account_id) values($1,$2,$3) returning *',[purchase,subject,owner.conta_id])).rows[0];}
   await storeDemand(sql,r,d);return{id:r.id,version:r.version};
  });},
  async suppliers(subject:string){const u=await user();return transaction(async sql=>{if(!await commercialPresence(sql,u.id,id(subject)))return missing();const candidates=(await sql.query<{id:string;name:string}>(`select distinct s.id,s.nome_publico as name from public.sujeitos_publicadores s join public.capacidades c on c.sujeito_id=s.id where s.id<>$1 and c.estado='ativa' and c.visibilidade='publica' order by s.id limit 50`,[subject])).rows;const e4=createE4Service({transaction:fn=>fn(sql)}),result=[];for(const c of candidates){if(isDemonstrationSubject(c.id)!==isDemonstrationSubject(subject))continue;const capabilities=await e4.publicCapabilities(c.id);if(capabilities.length)result.push({...c,capabilities});}return result;});},
  async grant(subject:string,purchase:string,provider:string,enabled:boolean){const u=await user();return transaction(async sql=>{const{r,buyer,owner}=await access(sql,u.id,subject,purchase,true,'send');if(!buyer)return missing();if(enabled)await requireCooperationAuthority(sql,owner);if(typeof enabled!=='boolean'||id(provider)===subject||isDemonstrationSubject(subject)!==isDemonstrationSubject(provider))return missing();
   if(enabled&&!(await createE4Service({transaction:fn=>fn(sql)}).publicCapabilities(provider)).length)return missing();
   if(!['draft','open'].includes(r.state))return conflict();await sql.query(`insert into public.commercial_access(request_id,provider_id,active) values($1,$2,$3) on conflict(request_id,provider_id) do update set active=excluded.active,changed_at=clock_timestamp()`,[r.id,provider,enabled]);if(enabled)await sql.query("update public.commercial_requests set state='open' where id=$1",[r.id]);return{id:r.id};
  });},
  async quote(subject:string,purchase:string,expectedRequest:number,expectedQuote:number,input:unknown){const u=await user();return transaction(async sql=>{const{r,owner,buyer}=await access(sql,u.id,subject,purchase,true,'send');if(buyer)return missing();await requireCooperationAuthority(sql,owner);if(r.version!==expectedRequest||r.state!=='open')return conflict();const demand=await demandFor(sql,r),q=parseQuote(input,demand),clock=new Date();if(q.expires<clock.toISOString().slice(0,10))return conflict();const negotiation=await quoteNegotiation(sql,r,subject,owner.conta_id),events=await negotiationEvents(sql,negotiation.id);
   const event=advance(events,{requester:r.buyer_id,provider:subject,negotiationId:negotiation.id},{subject,account:owner.conta_id},{kind:'proposta',expected:expectedQuote,text:`Cotação estruturada da revisão ${r.version}: ${q.quality}. Entrega ${q.delivery}. Pagamento: ${q.payment}. Frete: ${q.freight}.`,amount:q.totalCents+(q.freightCents??0),expires:q.expires,modality:'remunerada'},clock);
   await sql.query(`insert into public.commercial_quotes(request_id,request_version,provider_id,version,account_id,expires,delivery,quality,payment,freight,freight_cents,total_cents) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,[r.id,r.version,subject,event.version,owner.conta_id,q.expires,q.delivery,q.quality,q.payment,q.freight,q.freightCents,q.totalCents]);
   for(const i of q.items)await sql.query(`insert into public.commercial_quote_items(request_id,provider_id,quote_version,request_version,position,quantity_milli,unit,unit_cents) values($1,$2,$3,$4,$5,$6,$7,$8)`,[r.id,subject,event.version,r.version,i.position,i.quantityMilli,i.unit,i.unitCents]);await append(sql,r,subject,event,randomUUID());return{version:event.version};
  });},
  async act(subject:string,purchase:string,provider:string,command:Record<string,unknown>){const u=await user();if(Object.keys(command).some(k=>!['kind','expected','requestId','text','amount','target','occurred','outcome'].includes(k)))throw new ActivityError(422,'Campo não autorizado nesta manifestação comercial.');return transaction(async sql=>{const{r,owner,buyer}=await access(sql,u.id,subject,purchase,true,'send');if(!buyer&&subject!==provider)return missing();await requireCooperationAuthority(sql,owner);id(provider);
   const events=await eventsFor(sql,r.id,provider),state=view(events,new Date());const key=id(command.requestId);const old=events.find(e=>e.requestId===key);if(old){if(old.subject===subject&&old.account===owner.conta_id&&old.kind===command.kind&&old.version===command.expected&&isDeepStrictEqual(old.payload,advance(events.filter(e=>e.sequence<old.sequence),{requester:r.buyer_id,provider,negotiationId:old.negotiationId},{subject,account:owner.conta_id},command,new Date(old.created)).payload))return{id:r.id,repeated:true};return conflict();}
   if(command.kind==='proposta')throw new ActivityError(422,'Use os itens da cotação para revisar condições.');
   const quote=(await sql.query<QuoteRow>(`select provider_id,version,request_version,expires::text,delivery::text,quality,payment,freight,freight_cents,total_cents,created_at::text from public.commercial_quotes where request_id=$1 and provider_id=$2 and version=$3`,[r.id,provider,command.expected])).rows[0];if(!quote||quote.request_version!==r.version)return conflict();
   if(command.kind==='aceite'){
    if(!['open','selected'].includes(r.state)||!(await sql.query('select provider_id from public.commercial_access where request_id=$1 and provider_id=$2 and active for share',[r.id,provider])).rows[0])return conflict();
    const q=await quoteFor(sql,r,quote);if(!compareQuote(await demandFor(sql,r),q,new Date().toISOString().slice(0,10)).comparable)throw new ActivityError(409,'A cotação não atende integralmente às condições comparáveis.');
    if(buyer){if(r.selected_provider_id)return conflict();await sql.query("update public.commercial_requests set state='selected',selected_provider_id=$2,selected_quote_version=$3 where id=$1",[r.id,provider,quote.version]);}
    else if(r.selected_provider_id!==subject||r.selected_quote_version!==quote.version)return conflict();
   }else if(['realizacao','recebimento','pagamento','avaliacao','contestacao'].includes(String(command.kind))&&(r.selected_provider_id!==provider||!state.agreement))return conflict();
   const event=advance(events,{requester:r.buyer_id,provider,negotiationId:events[0]?.negotiationId},{subject,account:owner.conta_id},command,new Date());if(event.payload.outcome){const q=await quoteFor(sql,r,quote),total=compareQuote(await demandFor(sql,r),q,q.expires).totalCents;if(total===null||event.payload.outcome.finalCents<total)throw new ActivityError(422,'O custo final não pode omitir custos conhecidos da cotação.');}await append(sql,r,provider,event,key);return{id:r.id};
  });},
  async cancel(subject:string,purchase:string){const u=await user();return transaction(async sql=>{const{r,owner,buyer}=await access(sql,u.id,subject,purchase,true,'edit');if(!buyer)return missing();if(r.state==='cancelled')return{id:r.id};if(r.state!=='draft'){if(!owner.escopos.includes('enviar'))return missing();await requireCooperationAuthority(sql,owner);}const providers=(await sql.query<{provider_id:string}>('select distinct provider_id from public.commercial_quotes where request_id=$1',[r.id])).rows;for(const p of providers){const events=await eventsFor(sql,r.id,p.provider_id),state=view(events,new Date());if(state.agreement)throw new ActivityError(409,'Há compromisso bilateral; o cancelamento exige manifestação específica das partes, não encerramento unilateral.');if(state.status==='aberta'){const e=advance(events,{requester:r.buyer_id,provider:p.provider_id,negotiationId:events[0]?.negotiationId},{subject,account:owner.conta_id},{kind:'recusa',expected:state.proposal!.version},new Date());await append(sql,r,p.provider_id,e,randomUUID());}}await sql.query("update public.commercial_requests set state='cancelled',selected_provider_id=null,selected_quote_version=null where id=$1",[r.id]);return{id:r.id};});},
  async repeat(subject:string,purchase:string){const u=await user();return transaction(async sql=>{const{r,owner,buyer}=await access(sql,u.id,subject,purchase,true,'edit');if(!buyer)return missing();const d=await demandFor(sql,r),nid=randomUUID();const next=(await sql.query<Root>('insert into public.commercial_requests(id,buyer_id,account_id,origin_id) values($1,$2,$3,$4) returning *',[nid,subject,owner.conta_id,r.id])).rows[0];await storeDemand(sql,next,parseDemand(demandInput(d)));return{id:nid};});}
 };
 return api;
}
export const commerce=createCommerceService();
export type CommerceView=Awaited<ReturnType<typeof commerce.read>>;
