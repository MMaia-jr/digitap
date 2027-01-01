import {operate,receipts} from '../../../../../lib/activities/engineering.server';
import {handleMutation,privateHeaders} from '../../../../../lib/auth/http.server';
import {FlowError} from '../../../../../lib/auth/flow.server';
import {appOrigin} from '../../../../../lib/supabase/config.server';

export const runtime='nodejs';
export function POST(request:Request){
 return handleMutation(request,appOrigin(),operate);
}
export async function GET(request:Request){
 try{
  const id=new URL(request.url).searchParams.get('id');
  return Response.json({operacoes:await receipts(id??undefined)},{headers:privateHeaders});
 }catch(error){
  const status=error instanceof FlowError?error.status:503;
  return Response.json({message:'Consulta indisponível.'},{status,headers:privateHeaders});
 }
}
