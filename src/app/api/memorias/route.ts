import {memory} from '../../../lib/memory/service.server';
import {publicMemory} from '../../../lib/memory/read.server';
import {ActivityError} from '../../../lib/activities/domain';
import {FlowError} from '../../../lib/auth/flow.server';
import {handleMutation,privateHeaders} from '../../../lib/auth/http.server';
import {appOrigin} from '../../../lib/supabase/config.server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 try{
  const q=new URL(request.url).searchParams;
  const records=q.get('publica')==='1'?(q.has('id')?[await publicMemory.get(q.get('id')!)]:await publicMemory.list({subjectId:q.get('presenca')??undefined,projectId:q.get('projeto')??undefined,search:q.get('busca')??undefined}))
   :q.get('historico')==='1'?await memory.history(q.get('id')??''):await memory.own(q.get('presenca')??'');
  return Response.json({records},{headers:privateHeaders});
 }catch(error){return Response.json({message:error instanceof ActivityError?error.message:'Memórias indisponíveis. Tente novamente.'},{status:error instanceof ActivityError?error.status:503,headers:privateHeaders});}
}
export async function POST(request:Request){
 return handleMutation(request,appOrigin(),async value=>{
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['id','subjectId','expectedVersion','requestId','content'].includes(k)))throw new FlowError(422,'Pedido inválido.');
  const input=value as Parameters<typeof memory.save>[0];
  try{return {message:'Memória registrada. Revise a autoria e a divulgação escolhida.',record:await memory.save(input)};}
  catch(error){if(error instanceof ActivityError)throw new FlowError(error.status,error.message);throw error;}
 },65536);
}
