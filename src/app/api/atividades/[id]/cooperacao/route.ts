import {cooperation} from '../../../../../lib/cooperation/service.server';
import {ActivityError} from '../../../../../lib/activities/domain';
import {FlowError} from '../../../../../lib/auth/flow.server';
import {handleMutation} from '../../../../../lib/auth/http.server';
import {appOrigin} from '../../../../../lib/supabase/config.server';
import {uuid} from '../../../../../lib/activities/publication';

export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 return handleMutation(request,appOrigin(),async body=>{
  try{
   if(body&&typeof body==='object'&&!Array.isArray(body)&&'action' in body){
    const input=body as Record<string,unknown>;
    const selection=input.selection;
    const keys=['activityId','needId','interestId','providerId','subjectId'];
    if(input.action!=='start'||Object.keys(input).length!==3||Object.keys(input).some(key=>!['action','selection','requestId'].includes(key))||
     !uuid(id)||!uuid(input.requestId)||!selection||typeof selection!=='object'||Array.isArray(selection)||
     Object.keys(selection).length!==keys.length||Object.keys(selection).some(key=>!keys.includes(key))||
     keys.some(key=>!uuid((selection as Record<string,unknown>)[key]))||(selection as Record<string,unknown>).activityId!==id)throw new FlowError(400,'Pedido inválido.');
    const selected=selection as Record<string,string>;
    const result=await cooperation.startNegotiation(selection,input.requestId as string);
    if(!uuid(result.negotiationId))throw new Error('Invalid negotiation result');
    return {message:'Negociação independente iniciada; ainda não há proposta ou acordo.',next:`/atividade/${id}/cooperacao?negotiation=${result.negotiationId}&subject=${selected.subjectId}`};
   }
   await cooperation.act(id,body);return {message:'Manifestação registrada.'};
  }
  catch(error){if(error instanceof ActivityError)throw new FlowError(error.status,error.message);throw error;}
 });
}
