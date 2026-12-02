import {actors,territoryId} from '../territory/demo';

export const formationRepairNeed='a9e7f917-55e3-44f8-a969-72ac73fc9418';
export const formationRepairActivity=territoryId('40',11);
export const formationRepairProvider=actors.tecnico;

export function cooperationContext(activityId:string){
 const ids=[10,11,12];
 const number=ids.find(n=>territoryId('40',n)===activityId);
 if(number===undefined)return null;
 const sides=number===10
  ? {requester:actors.distribuidora,providers:[actors.rota]}
  : number===11
   ? {requester:actors.casa,providers:[actors.artesao,actors.recuperacao,formationRepairProvider]}
   : {requester:actors.loja,providers:[actors.tecnico]};
 return {activityId,needId:territoryId('0a',number),...sides};
}

export function cooperationNeedFor(context:NonNullable<ReturnType<typeof cooperationContext>>,provider:string){
 return context.activityId===formationRepairActivity&&provider===formationRepairProvider?formationRepairNeed:context.needId;
}
