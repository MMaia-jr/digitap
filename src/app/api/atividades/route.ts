import { activities,createActivityService,activityMutation,activityResponse } from '../../../lib/activities/service.server';
import { ActivityError } from '../../../lib/activities/domain';
export const runtime='nodejs';
export async function GET(request:Request){
 const query=new URL(request.url).searchParams,selected=query.get('presenca');
 const service=selected?createActivityService({subjectId:selected}):activities;
 return activityResponse(async()=>{
  const pedido=query.get('pedido_id');
  if(pedido===null)return {atividades:await service.list({includeCreatedAt:query.get('retomada')==='1'})};
  const origin=query.get('origem');
  if(origin!=='direta'&&origin!=='ideia')throw new ActivityError(422,'Origem de pedido inválida.');
  const draft=await service.findCreatedDraft(pedido,origin==='ideia'?'idea':'direct');
  return {message:'Rascunho recuperado.',next:'/dashboard/atividade/'+draft.id};
 });
}
export async function POST(request:Request){return activityMutation(request,'create');}
