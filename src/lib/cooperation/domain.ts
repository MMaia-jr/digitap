import {ActivityError} from '../activities/domain';

type Kind='proposta'|'aceite'|'recusa'|'desistencia'|'realizacao'|'recebimento'|'pagamento'|'avaliacao'|'contestacao';
export type CooperationEvent={
 negotiationId?:string;legacySequence?:number;
 sequence:number; version:number; kind:Kind; subject:string; account:string; created:string;
 payload:{outcome?:{finalCents:number;equivalent:boolean;receivedFull:boolean};text?:string;amount?:number;expires?:string;modality?:'remunerada'|'voluntaria'|'cessao'|'intercambio';target?:number;occurred?:string;authorRecord?:string};
};
type Context={requester:string;provider:string;negotiationId?:string};
type Actor={subject:string;account:string};
type Command=CooperationEvent['payload']&{kind:Kind;expected:number};
const kinds=new Set(['proposta','aceite','recusa','desistencia','realizacao','recebimento','pagamento','avaliacao','contestacao']);
const modalities=new Set(['remunerada','voluntaria','cessao','intercambio']);
const day=(date:Date)=>date.toISOString().slice(0,10);
const validDay=(value:unknown):value is string=>{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const parsed=new Date(value);
 return Number.isFinite(+parsed)&&day(parsed)===value;
};
const stale=()=>new ActivityError(409,'A situação mudou. Recarregue e confira a versão.');
const forbidden=()=>new ActivityError(403,'Esta presença não pode realizar essa ação.');
function invalid():never{throw new ActivityError(422,'Confira as condições, a data e o valor informado.');}

export function view(events:CooperationEvent[],now:Date,negotiationId?:string){
 const identities=new Set(events.map(event=>event.negotiationId));
 if(identities.size>1||(negotiationId&&events.some(event=>event.negotiationId!==negotiationId)))throw stale();
 const proposal=events.findLast(event=>event.kind==='proposta');
 const current=events.filter(event=>event.version===proposal?.version);
 const accepted=current.filter(event=>event.kind==='aceite');
 const agreement=new Set(accepted.map(event=>event.subject)).size===2&&new Set(accepted.map(event=>event.account)).size===2;
 const closed=current.find(event=>event.kind==='recusa'||event.kind==='desistencia')?.kind;
 const expired=Boolean(proposal?.payload.expires&&proposal.payload.expires<day(now));
 return {proposal,accepted,agreement,status:agreement?'aceita':closed??(expired?'expirada':proposal?'aberta':'sem proposta')};
}

export function advance(events:CooperationEvent[],context:Context,actor:Actor,input:unknown,now:Date):CooperationEvent{
 if((context.negotiationId&&events.some(event=>event.negotiationId!==context.negotiationId))||
  (!context.negotiationId&&events.some(event=>event.negotiationId)))throw stale();
 if(![context.requester,context.provider].includes(actor.subject)||context.requester===context.provider)throw forbidden();
 if(!input||typeof input!=='object'||Array.isArray(input))invalid();
 const {kind,expected,text,amount,expires,modality,target,occurred,authorRecord,outcome}=input as Command;
 if(!kinds.has(kind)||!Number.isSafeInteger(expected))invalid();
 const state=view(events,now,context.negotiationId),version=state.proposal?.version??0;
 if(expected!==version)throw stale();
 const note=typeof text==='string'?text.trim().normalize('NFC'):'';
 const hasAmount=Number.isSafeInteger(amount)&&amount!>0&&amount!<=100_000_000_00;
 if(note.length>2500||/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(note))invalid();
 let payload:CooperationEvent['payload']={};
 if(kind==='proposta'){
  if(state.agreement)throw stale();
  if(!version&&actor.subject!==context.provider)throw forbidden();
  if(!note||!validDay(expires)||expires<day(now)||!modality||!modalities.has(modality)||
    (modality==='remunerada'?!hasAmount:amount!==undefined))invalid();
  payload={text:note,modality,expires,...(hasAmount?{amount}:{})};
 }else if(['aceite','recusa','desistencia'].includes(kind)){
  if(state.status!=='aberta')throw stale();
  if(kind==='aceite'&&state.accepted.some(event=>event.subject===actor.subject||event.account===actor.account))throw stale();
  if(kind==='desistencia'&&state.proposal?.subject!==actor.subject)throw forbidden();
  if(kind==='recusa'&&state.proposal?.subject===actor.subject)throw forbidden();
 }else{
  if(!state.agreement)throw stale();
  if(!note)invalid();
  if(kind==='realizacao'&&actor.subject!==context.provider)throw forbidden();
  if((kind==='recebimento'||kind==='pagamento')&&actor.subject!==context.requester)throw forbidden();
  if(['realizacao','recebimento','pagamento'].includes(kind)&&(!validDay(occurred)||occurred>day(now)))invalid();
  if(kind==='pagamento'&&(!hasAmount||state.proposal?.payload.modality!=='remunerada'))invalid();
  if(['recebimento','avaliacao','contestacao'].includes(kind)){
   const source=events.find(event=>event.sequence===target&&event.version===version);
   if(!source||!['realizacao','recebimento','pagamento'].includes(source.kind)||
     (kind==='recebimento'&&source.kind!=='realizacao'))invalid();
  }
  payload={text:note,...(occurred?{occurred}:{}),...(target?{target}:{}),
   ...(kind==='pagamento'?{amount}:{}),...(kind==='realizacao'&&authorRecord?{authorRecord}:{})};
 }
 if(outcome!==undefined){
  const source=events.find(e=>e.sequence===target&&e.version===version);
  if(kind!=='avaliacao'||actor.subject!==context.requester||source?.kind!=='recebimento'||source.subject!==actor.subject||!outcome||typeof outcome!=='object'||Array.isArray(outcome)||Object.keys(outcome).some(k=>!['finalCents','equivalent','receivedFull'].includes(k))||!Number.isSafeInteger(outcome.finalCents)||outcome.finalCents<0||outcome.finalCents>100_000_000||typeof outcome.equivalent!=='boolean'||typeof outcome.receivedFull!=='boolean')invalid();
  payload.outcome={finalCents:outcome.finalCents,equivalent:outcome.equivalent,receivedFull:outcome.receivedFull};
 }
 return {...(context.negotiationId?{negotiationId:context.negotiationId}:{}),sequence:(events.at(-1)?.sequence??0)+1,version:kind==='proposta'?version+1:version,
  kind,subject:actor.subject,account:actor.account,created:now.toISOString(),payload};
}
