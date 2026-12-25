import {ActivityError} from '../../../../../lib/activities/domain';
import {FlowError} from '../../../../../lib/auth/flow.server';
import {handleMutation,privateHeaders} from '../../../../../lib/auth/http.server';
import {createProjectDiscussion,discussionEnabled,projectDiscussion} from '../../../../../lib/discussions/service.server';
import {groupFromQuery} from '../../../../../lib/discussions/location';
import {appOrigin} from '../../../../../lib/supabase/config.server';

type Props={params:Promise<{id:string}>};

export async function GET(request:Request,{params}:Props){
 if(!discussionEnabled())return Response.json({message:'Conversa indisponível.'},{status:404,headers:privateHeaders});
 try{
  const {id}=await params;
  const query=new URL(request.url).searchParams;
  const groupId=groupFromQuery(query);
  const discussion=groupId?createProjectDiscussion({groupId}):projectDiscussion;
  const operation=query.get('pedido_id');
  if(operation!==null){
   if(query.getAll('pedido_id').length!==1||query.has('antes'))throw new ActivityError(404,'Conversa indisponível.');
   const receipt=await discussion.recover(id,operation,request.headers.get('x-digitap-discussion-scope')??'');
   return Response.json(receipt,{headers:privateHeaders});
  }
  const {title,entries,older}=await discussion.read(id,query.get('antes')??undefined);
  return Response.json({title,entries:entries.map(({minha_autoria,...entry})=>{
   void minha_autoria;
   return entry;
  }),older},{headers:privateHeaders});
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
   const groupId=groupFromQuery(new URL(request.url).searchParams);
   const discussion=groupId?createProjectDiscussion({groupId}):projectDiscussion;
   const result=await discussion.send(id,input,request.headers.get('x-digitap-discussion-scope')??'');
   return {message:result.agentsRequested?'Solicitação registrada para Codex e Muse.':
    result.repeated?'Registro recuperado.':'Registro salvo.',...result};
  }catch(error){
   if(error instanceof ActivityError)throw new FlowError(error.status,error.message);
   throw error;
  }
 },24576);
}
