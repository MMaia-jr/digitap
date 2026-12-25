import {ActivityError} from '../../../../../../lib/activities/domain';
import {FlowError} from '../../../../../../lib/auth/flow.server';
import {handleMutation,privateHeaders} from '../../../../../../lib/auth/http.server';
import {createProjectDiscussion,discussionEnabled,projectDiscussion} from '../../../../../../lib/discussions/service.server';
import {groupFromQuery} from '../../../../../../lib/discussions/location';
import {appOrigin} from '../../../../../../lib/supabase/config.server';

type Props={params:Promise<{id:string}>};

export async function POST(request:Request,{params}:Props){
 if(!discussionEnabled())return Response.json({message:'Conversa indisponível.'},{status:404,headers:privateHeaders});
 const origin=appOrigin();
 return handleMutation(request,origin,async input=>{
  try{
   const {id}=await params;
   const groupId=groupFromQuery(new URL(request.url).searchParams);
   const discussion=groupId?createProjectDiscussion({groupId}):projectDiscussion;
   const result=await discussion.saveMemory(id,input,request.headers.get('x-digitap-discussion-scope')??'',origin);
   return {message:result.repeated?'Memória privada recuperada.':'Memória privada salva.',...result};
  }catch(error){
   if(error instanceof ActivityError)throw new FlowError(error.status,error.message);
   throw error;
  }
 },50000);
}
