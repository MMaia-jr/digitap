import 'server-only';
import {createHash} from 'node:crypto';
import {withTransaction,type Transaction} from '../database.server';
import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import {ownedProfile,profileUser} from '../queries/profiles.server';
import {parseMemory,type MemoryContent} from './domain';
import {createMemoryService} from './service.server';
import {memoryView,type MemoryRow} from './read.server';

type User={id:string;email_confirmed_at?:string|null};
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
function stableId(parts:string[]){
 const h=createHash('sha256').update(JSON.stringify(parts)).digest('hex');
 return `${h.slice(0,8)}-${h.slice(8,12)}-5${h.slice(13,16)}-8${h.slice(17,20)}-${h.slice(20,32)}`;
}
function parse(value:unknown){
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

/** A session-authorized import, not a standing agent credential or mandate.
 * Agent identity/classification are declarations, never authorization evidence.
 * Account/beneficiary and the immutable version are recorded by memory.save.
 */
export function createMemoryImporter(options:{transaction?:Transaction;actor?:()=>Promise<User|null>}={}){
 const tx=options.transaction??withTransaction,actor=options.actor??profileUser;
 return{
  async import(value:unknown){
   const user=await actor();if(!user?.email_confirmed_at)throw new ActivityError(401,'Entre com sua conta confirmada.');
   const batch=parse(value);
   return tx(async sql=>{
    if(!await ownedProfile(sql,user.id,batch.subjectId,true))throw new ActivityError(404,'Presença indisponível.');
    const memory=createMemoryService({transaction:async fn=>fn(sql),actor:async()=>user});
    const results=[];
    for(const item of batch.records){
     // Source identity survives a new operation ID: a new nonce cannot cause a
     // duplicate or silently replace a human correction of the imported record.
     const id=stableId(['memory-import',user.id,batch.subjectId,batch.agent.id,item.sourceKey]);
     const requestId=stableId(['memory-import-request',id,batch.operationId]);
     const current=(await sql.query<MemoryRow>(`select m.*,s.nome_publico from public.registros_memoria m join public.sujeitos_publicadores s on s.id=m.sujeito_id where m.id=$1 order by m.versao desc limit 1 for update of m`,[id])).rows[0];
     if(current){
      const hash=createHash('sha256').update(JSON.stringify(item.content)).digest('hex');
      if(current.sujeito_id!==batch.subjectId||current.versao!==1||current.pedido_id!==requestId||current.conteudo_sha256!==hash)throw new ActivityError(409,'Este registro já existe ou foi corrigido. A versão atual foi preservada; não será sobrescrita pela importação.');
      results.push({sourceKey:item.sourceKey,status:'repeated' as const,record:await memoryView(sql,current)});
     }else{
      const record=await memory.save({id,subjectId:batch.subjectId,expectedVersion:0,requestId,content:item.content});
      results.push({sourceKey:item.sourceKey,status:'created' as const,record});
     }
    }
    return{operationId:batch.operationId,agent:batch.agent,agentIdentity:'declared' as const,purpose,subjectId:batch.subjectId,results};
   });
  },
 };
}
export const memoryImporter=createMemoryImporter();
