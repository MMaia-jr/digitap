import 'server-only';
import {randomUUID} from 'node:crypto';
import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import type {Sql} from '../database.server';
import type {CooperationEvent} from './domain';

export type Negotiation={id:string;activity_id:string|null;need_id:string|null;purchase_id:string|null;requester_id:string;provider_id:string;interest_id:string|null;legacy:boolean;started_by_account_id:string|null;start_request_id:string|null};
export const negotiationUnavailable=()=>new ActivityError(404,'Cooperação indisponível para esta presença.');
export const negotiationConflict=()=>new ActivityError(409,'A negociação mudou ou o pedido pertence a outro contexto.');
export async function loadNegotiation(sql:Sql,id:string,write=false){
 if(!uuid(id))throw negotiationUnavailable();
 return (await sql.query<Negotiation>('select * from public.cooperation_negotiations where id=$1'+(write?' for update':' for share'),[id])).rows[0]??null;
}
export async function findLegacyNegotiation(sql:Sql,activity:string,need:string,provider:string){
 return (await sql.query<Negotiation>('select * from public.cooperation_negotiations where activity_id=$1 and need_id=$2 and provider_id=$3 and legacy',[activity,need,provider])).rows[0]??null;
}
export async function findCommercialNegotiation(sql:Sql,purchase:string,provider:string){
 return (await sql.query<Negotiation>('select * from public.cooperation_negotiations where purchase_id=$1 and provider_id=$2',[purchase,provider])).rows[0]??null;
}
export async function insertNegotiation(sql:Sql,input:Omit<Negotiation,'id'>,id=randomUUID()):Promise<Negotiation>{
 if(!uuid(id)||input.requester_id===input.provider_id)throw negotiationUnavailable();
 return (await sql.query<Negotiation>(`insert into public.cooperation_negotiations
 (id,activity_id,need_id,purchase_id,requester_id,provider_id,interest_id,legacy,started_by_account_id,start_request_id)
 values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning *`,[id,input.activity_id,input.need_id,input.purchase_id,input.requester_id,input.provider_id,input.interest_id,input.legacy,input.started_by_account_id,input.start_request_id])).rows[0];
}
export async function negotiationEvents(sql:Sql,id:string|null){
 return (await sql.query<CooperationEvent&{requestId:string}>(`
 select negotiation_id as "negotiationId",negotiation_sequence as sequence,sequence as "legacySequence",
  version,kind,subject_id as subject,account_id as account,created_at::text as created,payload,request_id as "requestId"
 from public.cooperation_events where negotiation_id=$1 order by negotiation_sequence`,[id])).rows;
}
export async function appendNegotiationEvent(sql:Sql,n:Negotiation,event:CooperationEvent,requestId:string){
 if(event.negotiationId!==n.id||!uuid(requestId)||![n.requester_id,n.provider_id].includes(event.subject))throw negotiationConflict();
 // sequence remains the stable legacy locator; the engine uses negotiation_sequence.
 // A DB sequence allocates locators without locking another negotiation's history.
 return (await sql.query<{sequence:number}>(`insert into public.cooperation_events
 (negotiation_id,activity_id,need_id,purchase_id,requester_id,provider_id,subject_id,account_id,
 negotiation_sequence,request_id,kind,version,payload,created_at,sequence)
 values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,nextval('public.cooperation_event_locator_seq')) returning sequence`,
 [n.id,n.activity_id,n.need_id,n.purchase_id,n.requester_id,n.provider_id,event.subject,event.account,event.sequence,requestId,event.kind,event.version,JSON.stringify(event.payload),event.created])).rows[0];
}
