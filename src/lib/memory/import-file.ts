import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import {parsePrivateMemoryImport} from './import-contract';

function invalid():never{throw new ActivityError(422,'Confira o arquivo JSON e a presença selecionada para a importação privada.');}

/** Format preview only. Session authorization and ownership remain server-side.
 * Keep the validated input separate: the canonical parser appends provenance.
 */
export function preparePrivateMemoryFile(text:string,subjectId:string){
 if(typeof text!=='string'||!uuid(subjectId))return invalid();
 const trimmed=text.trim(),fenced=trimmed.match(/^```json[\t ]*\r?\n([\s\S]*?)\r?\n```$/);
 let value:unknown;
 try{value=JSON.parse(fenced?fenced[1]:trimmed);}catch{return invalid();}
 if(!value||typeof value!=='object'||Array.isArray(value))return invalid();
 const request=value as Record<string,unknown>;
 if(Object.hasOwn(request,'subjectId')){
  if(typeof request.subjectId!=='string'||request.subjectId.toLowerCase()!==subjectId.toLowerCase())return invalid();
 }else request.subjectId=subjectId;
 if(new TextEncoder().encode(JSON.stringify(request)).byteLength>262144)return invalid();
 return {request,preview:parsePrivateMemoryImport(request)};
}
