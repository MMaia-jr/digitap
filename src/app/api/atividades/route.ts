import { activities,createActivityService,activityMutation,activityResponse } from '../../../lib/activities/service.server';
export const runtime='nodejs';
export async function GET(request:Request){const selected=new URL(request.url).searchParams.get('presenca');return activityResponse(async()=>({atividades:await (selected?createActivityService({subjectId:selected}):activities).list()}));}
export async function POST(request:Request){return activityMutation(request,'create');}
