import {cooperation} from '../../../../../lib/cooperation/service.server';
import {ActivityError} from '../../../../../lib/activities/domain';
import {FlowError} from '../../../../../lib/auth/flow.server';
import {handleMutation} from '../../../../../lib/auth/http.server';
import {appOrigin} from '../../../../../lib/supabase/config.server';

export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 return handleMutation(request,appOrigin(),async body=>{
  try{await cooperation.act(id,body);return {message:'Manifestação registrada.'};}
  catch(error){if(error instanceof ActivityError)throw new FlowError(error.status,error.message);throw error;}
 });
}
