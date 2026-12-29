import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import {parseMemory,type MemoryContent} from './domain';

const classifications=['documentada','autodeclarada','inferida','verificada','desconhecida'] as const;
const purpose='ativacao_documental_privada';
function invalid():never{throw new ActivityError(422,'Confira o lote, as fontes e a finalidade privada da importação.');}
function object(value:unknown,keys:string[]){
 if(!value||typeof value!=='object'||Array.isArray(value))return invalid();
 const r=value as Record<string,unknown>;
 if(Object.keys(r).length!==keys.length||!keys.every(k=>Object.hasOwn(r,k)))return invalid();
 return r;
}
function key(value:unknown,max:number){if(typeof value!=='string'||value.length>max||! /^[a-z0-9][a-z0-9._:-]*$/.test(value))return invalid();return value;}
export function parsePrivateMemoryImport(value:unknown){
 const b=object(value,['agent','operationId','subjectId','purpose','records']);
 const a=object(b.agent,['id','name']),agentId=key(a.id,64),operationId=key(b.operationId,100);
 if(typeof a.name!=='string'||!a.name.trim()||a.name.length>80||/[<>\u0000-\u001f\u007f]/.test(a.name)||!uuid(b.subjectId)||b.purpose!==purpose||!Array.isArray(b.records)||b.records.length<1||b.records.length>10)return invalid();
 const agent={id:agentId,name:a.name.trim()},seen=new Set<string>();
 const records=b.records.map(value=>{
  const r=object(value,['sourceKey','classification','content']),sourceKey=key(r.sourceKey,100);
  if(seen.has(sourceKey)||!classifications.includes(r.classification as typeof classifications[number]))return invalid();
  seen.add(sourceKey);
  const original=parseMemory(r.content);
  // This endpoint only creates private versions. A later publication remains a
  // separate human action through the existing manual workspace.
  if(original.public||original.sources.length>=12)return invalid();
  const content:MemoryContent=parseMemory({...original,sources:[...original.sources,{
   title:`Importação privada ${operationId} / ${sourceKey}`,
   author:`${agent.name} (${agent.id})`,
   nature:`Agente informado; classificação declarada: ${r.classification}`,
   date:null,url:null,license:null,pages:null,
  }]});
  return{sourceKey,content};
 }).sort((a,b)=>a.sourceKey.localeCompare(b.sourceKey));
 return{agent,operationId,subjectId:(b.subjectId as string).toLowerCase(),records};
}
