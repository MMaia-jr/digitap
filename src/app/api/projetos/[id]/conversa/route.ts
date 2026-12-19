import {ActivityError} from '../../../../../lib/activities/domain';
import {FlowError} from '../../../../../lib/auth/flow.server';
import {handleMutation,privateHeaders} from '../../../../../lib/auth/http.server';
import {discussionEnabled,projectDiscussion} from '../../../../../lib/discussions/service.server';
import {appOrigin} from '../../../../../lib/supabase/config.server';

type Props={params:Promise<{id:string}>};

export async function GET(request:Request,{params}:Props){
 if(!discussionEnabled())return Response.json({message:'Conversa indisponível.'},{status:404,headers:privateHeaders});
 try{
  const {id}=await params;
  const query=new URL(request.url).searchParams;
  const operation=query.get('pedido_id');
  if(operation!==null){
   if(query.getAll('pedido_id').length!==1||query.has('antes'))throw new ActivityError(404,'Conversa indisponível.');
   const receipt=await projectDiscussion.recover(id,operation,request.headers.get('x-digitap-discussion-scope')??'');
   return Response.json(receipt,{headers:privateHeaders});
  }
  const {title,entries,older}=await projectDiscussion.read(id,query.get('antes')??undefined);
  return Response.json({title,entries,older},{headers:privateHeaders});
 }catch(error){
  const status=error instanceof ActivityError?error.status:503;
  return Response.json({message:error instanceof ActivityError?error.message:'Serviço indisponível. Tente novamente.'},{status,headers:privateHeaders});
 }
}

export async function POST(request:Request,{params}:Props){
 if(!discussionEnabled())return Response.json({message:'Conversa indisponível.'},{status:404,headers:privateHeaders});
 return handleMutation(request,appOrigin(),async input=>{
  try{
   const {id}=await params;
   const result=await projectDiscussion.send(id,input,request.headers.get('x-digitap-discussion-scope')??'');
   return {message:result.repeated?'Registro recuperado.':'Registro salvo.',...result};
  }catch(error){
   if(error instanceof ActivityError)throw new FlowError(error.status,error.message);
   throw error;
  }
 },24576);
}
