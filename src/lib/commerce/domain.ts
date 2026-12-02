import {ActivityError} from '../activities/domain';
export type Item={description:string;quantityMilli:number;unit:string};
export type Demand={title:string;deliveryFrom:string;deliveryBy:string;quality:string;items:Item[];baseline:null|{cents:number;source:string;equivalent:boolean}};
export type Quote={expires:string;delivery:string;quality:string;payment:string;freight:'included'|'known'|'unknown';freightCents:number|null;items:{position:number;quantityMilli:number;unit:string;unitCents:number}[];totalCents:number};
function invalid(message='Confira quantidades, unidades, datas e condições.'):never{throw new ActivityError(422,message);}
const record=(v:unknown):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))invalid();return v as Record<string,unknown>;};
const text=(v:unknown,max=1000)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max||/[<>\u0000-\u001f]/.test(v))invalid();return v.trim().normalize('NFC');};
const day=(v:unknown)=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(+new Date(v))||new Date(v).toISOString().slice(0,10)!==v)invalid();return v;};
const cents=(v:unknown)=>{if(!Number.isSafeInteger(v)||Number(v)<0||Number(v)>100_000_000)invalid();return Number(v);};
export const parseQuantity=(v:unknown)=>{if(typeof v!=='string'||!/^\d{1,6}([.,]\d{1,3})?$/.test(v))invalid();const [whole,frac='']=v.split(/[.,]/);const n=Number(whole)*1000+Number(frac.padEnd(3,'0'));if(n<=0||n>1_000_000_000)invalid();return n;};
function list(v:unknown){if(!Array.isArray(v)||!v.length||v.length>30)invalid();return v;}
export function parseDemand(input:unknown):Demand{
 const r=record(input),deliveryFrom=day(r.deliveryFrom),deliveryBy=day(r.deliveryBy);if(deliveryFrom>deliveryBy)invalid();
 let baseline:Demand['baseline']=null;
 if(r.baseline!==null&&r.baseline!==undefined){const b=record(r.baseline);if(typeof b.equivalent!=='boolean')invalid();baseline={cents:cents(b.cents),source:text(b.source),equivalent:b.equivalent};}
 return {title:text(r.title,120),deliveryFrom,deliveryBy,quality:text(r.quality),items:list(r.items).map(v=>{const i=record(v);return{description:text(i.description,120),quantityMilli:parseQuantity(i.quantity),unit:text(i.unit,20)};}),baseline};
}
export function parseQuote(input:unknown,demand:Demand):Quote{
 const r=record(input);if(!['included','known','unknown'].includes(String(r.freight)))invalid();
 const items=list(r.items).map(v=>{const i=record(v),pos=Number(i.position);if(!Number.isInteger(pos)||pos<1||pos>demand.items.length)invalid();const unit=text(i.unit,20),quantityMilli=parseQuantity(i.quantity),unitCents=cents(i.unitCents);if(unit!==demand.items[pos-1].unit||quantityMilli>demand.items[pos-1].quantityMilli)invalid('Não há conversão automática de unidade ou quantidade excedente.');if(!Number.isSafeInteger(quantityMilli*unitCents)||quantityMilli*unitCents%1000!==0)invalid('O total deve ser representável em centavos exatos.');return{position:pos,quantityMilli,unit,unitCents};});
 if(new Set(items.map(i=>i.position)).size!==items.length)invalid();
 const totalCents=cents(r.totalCents),freight=r.freight as Quote['freight'];
 const freightCents=freight==='known'?cents(r.freightCents):null;
 if(freight!=='known'&&r.freightCents!==undefined&&r.freightCents!==null)invalid();
 const sum=items.reduce((n,i)=>n+i.quantityMilli*i.unitCents/1000,0);
 if(sum!==totalCents)invalid('O total dos itens difere dos preços e quantidades.');
 return{expires:day(r.expires),delivery:day(r.delivery),quality:text(r.quality),payment:text(r.payment),freight,freightCents,items,totalCents};
}
export function compareQuote(demand:Demand,quote:Quote,today:string){
 const complete=demand.items.every((d,i)=>quote.items.some(q=>q.position===i+1&&q.quantityMilli===d.quantityMilli&&q.unit===d.unit));
 const reasons=[...(!complete?['Oferta parcial']:[]),...(quote.freight==='unknown'?['Custo de retirada/frete desconhecido']:[]),...(quote.expires<today?['Cotação expirada']:[]),...(quote.delivery<demand.deliveryFrom||quote.delivery>demand.deliveryBy?['Prazo fora da janela']:[]),...(quote.quality!==demand.quality?['Qualidade requer revisão humana']:[])];
 return {complete,comparable:reasons.length===0,reasons,totalCents:reasons.length?null:quote.totalCents+(quote.freightCents??0)};
}
export function savings(demand:Demand,quote:Quote,outcome:{received:boolean;finalCents:number;equivalent:boolean}){
 const total=compareQuote(demand,quote,quote.expires).totalCents;
 if(!demand.baseline?.equivalent||!outcome.received||!outcome.equivalent||total===null||!Number.isSafeInteger(outcome.finalCents)||outcome.finalCents<total||demand.baseline.cents===0)return null;
 const delta=demand.baseline.cents-outcome.finalCents;
 return{cents:delta,basisPoints:Math.round(delta*10000/demand.baseline.cents)};
}
export function repeatDemand(demand:Demand,authorized:boolean){if(!authorized)throw new ActivityError(404,'Pedido indisponível.');return{...structuredClone(demand),state:'draft' as const,origin:'previous_request' as const};}
export const demandInput=(d:Demand)=>({...d,items:d.items.map(i=>({...i,quantity:String(i.quantityMilli/1000)}))});
