import {memoryImporter} from '../../../../lib/memory/import.server';
import {ActivityError} from '../../../../lib/activities/domain';
import {FlowError} from '../../../../lib/auth/flow.server';
import {handleMutation} from '../../../../lib/auth/http.server';
import {appOrigin} from '../../../../lib/supabase/config.server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 return handleMutation(request,appOrigin(),async value=>{
  try{return{message:'Lote privado importado. Consulte os registros e corrija o que precisar.',...await memoryImporter.import(value)};}
  catch(error){if(error instanceof ActivityError)throw new FlowError(error.status,error.message);throw error;}
 },262144);
}
