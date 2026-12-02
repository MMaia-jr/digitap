import {authorRecords} from '../../../../../lib/activities/author-records.server';
import {ActivityError} from '../../../../../lib/activities/domain';
import {FlowError} from '../../../../../lib/auth/flow.server';
import {handleMutation,privateHeaders} from '../../../../../lib/auth/http.server';
import {appOrigin} from '../../../../../lib/supabase/config.server';

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
 try {
  return Response.json({registros:await authorRecords.list((await params).id)},{headers:privateHeaders});
 } catch (error) {
  return Response.json({message:'Não foi possível consultar os registros.'},{status:error instanceof ActivityError?error.status:503,headers:privateHeaders});
 }
}
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 return handleMutation(request,appOrigin(),async input=>{
  try {
   await authorRecords.save(id,input);
   return {message:'Registro autoral salvo.'};
  } catch (error) {
   if(error instanceof ActivityError)throw new FlowError(error.status,error.message);
   throw error;
  }
 });
}
