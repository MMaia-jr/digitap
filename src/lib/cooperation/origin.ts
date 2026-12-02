import {uuid} from '../activities/publication';

export type MemoryOrigin={activityId:string;sequence:number};

export function parseMemoryOrigin(value:unknown):MemoryOrigin|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==2)return;
 const {activityId,sequence}=value as Record<string,unknown>;
 if(typeof activityId!=='string'||!uuid(activityId)||typeof sequence!=='number'||!Number.isInteger(sequence)||sequence<1||sequence>2147483647)return;
 return {activityId:activityId.toLowerCase(),sequence};
}

export const originHref=(origin:MemoryOrigin)=>`/atividade/${origin.activityId}/cooperacao#realizacao-${origin.sequence}`;
