import {ActivityError} from './domain';

export const subscribeHydration=()=>()=>{};
const pendingRequestEvent='digitap:tab-request';
export function subscribeTabRequest(listener:()=>void){
 window.addEventListener(pendingRequestEvent,listener);
 return ()=>window.removeEventListener(pendingRequestEvent,listener);
}
export function storedRequest(key:string,required=false){
 try{return sessionStorage.getItem(key);}catch{if(required)throw new ActivityError(503,'Não foi possível consultar o pedido anterior. Tente novamente nesta aba.');return null;}
}
export function parseTabRequest(raw:string|null):{id:string;startedAt?:string}|null{
 if(!raw)return null;
 try{
  const request=JSON.parse(raw);
  if(typeof request?.id==='string'&&/^[a-f0-9-]{36}$/i.test(request.id))return request;
 }catch{/* Ignore malformed client-side metadata. */}
 return null;
}
export function writeTabRequest(key:string,value:string|null){
 try{
  if(value===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,value);
 }catch{throw new ActivityError(503,'O navegador não conseguiu guardar o pedido para recuperação. Nenhum novo envio foi feito.');}
 window.dispatchEvent(new Event(pendingRequestEvent));
}
