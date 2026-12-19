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
  const before=new URL(request.url).searchParams.get('antes')??undefined;
  return Response.json(await projectDiscussion.read(id,before),{headers:privateHeaders});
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
   const result=await projectDiscussion.send(id,input);
   return {message:result.repeated?'Registro recuperado.':'Registro salvo.',...result};
  }catch(error){
   if(error instanceof ActivityError)throw new FlowError(error.status,error.message);
   throw error;
  }
 },24576);
}
