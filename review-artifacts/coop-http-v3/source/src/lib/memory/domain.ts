import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';
import {normalizePublicHttpUrl} from '../public-links';
export const memoryKinds=['experiencia','producao','conhecimento','memoria','decisao_historica'] as const;
export type MemoryKind=typeof memoryKinds[number];
export type MemorySource={title:string;author:string;nature:string;date:string|null;url:string|null;license:string|null;pages:string|null};
export type MemoryContent={title:string;text:string;kind:MemoryKind;qualification:string;start:string|null;end:string|null;precision:string;sources:MemorySource[];limits:string;public:boolean;projectIds:string[]};
function invalid():never{throw new ActivityError(422,'Confira o texto, as datas, a autoria e as fontes da memória.');}
function obj(value:unknown,keys:string[]){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))return invalid();return value as Record<string,unknown>;}
function text(value:unknown,max:number,min=0){if(typeof value!=='string')return invalid();const t=value.trim().normalize('NFC');if(t.length<min||t.length>max||/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(t))return invalid();return t;}
function date(value:unknown):string|null{
 if(value===null)return null;
 if(typeof value!=='string'||!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(value))return invalid();
 const [y,m,d]=value.split('-').map(Number);if(y<1000||y>9999||m!==undefined&&(m<1||m>12)||d!==undefined&&(d<1||d>new Date(Date.UTC(y,m,0)).getUTCDate()))return invalid();return value;
}
function bound(value:string,end=false){const [y,m,d]=value.split('-').map(Number);return Date.UTC(y,m===undefined?(end?11:0):m-1,d??(end?new Date(Date.UTC(y,m??12,0)).getUTCDate():1));}
export function privateActivitySourceId(url:unknown) {
 if(typeof url!=='string')return null;
 const id=/^\/dashboard\/atividade\/([^/]+)#realizacao-atividade$/.exec(url)?.[1];
 return typeof id==='string'&&uuid(id)?id.toLowerCase():null;
}
function source(value:unknown):MemorySource{
 const x=obj(value,['title','author','nature','date','url','license','pages']);
 let url:string|null=null;
 if(typeof x.url==='string'&&privateActivitySourceId(x.url)){url=x.url;}
 else if(x.url!==null){url=normalizePublicHttpUrl(x.url);if(!url)return invalid();const u=new URL(url);let fragment:string;try{fragment=decodeURIComponent(u.hash);}catch{return invalid();}const host=u.hostname.toLowerCase().replace(/\.$/,'');if(host==='chatgpt.com'||host.endsWith('.chatgpt.com')||host==='chat.openai.com'||host.endsWith('.chat.openai.com')||Array.from(u.searchParams.keys()).some(k=>/token|secret|signature|api.key|vercel_share|password|passwd|credential/i.test(k))||/(?:token|secret|signature|api.key|password|passwd|credential)\s*=/i.test(fragment))return invalid();}
 return {title:text(x.title,500,3),author:text(x.author,500,3),nature:text(x.nature,120,3),date:date(x.date),url,license:x.license===null?null:text(x.license,300),pages:x.pages===null?null:text(x.pages,100)};
}
export function parseMemory(value:unknown):MemoryContent{
 const x=obj(value,['title','text','kind','qualification','start','end','precision','sources','limits','public','projectIds']);
 if(!memoryKinds.includes(x.kind as MemoryKind)||typeof x.public!=='boolean'||!Array.isArray(x.sources)||x.sources.length<1||x.sources.length>12||!Array.isArray(x.projectIds)||x.projectIds.length>12||x.projectIds.some(p=>!uuid(p))||new Set(x.projectIds).size!==x.projectIds.length)return invalid();
 const sources=x.sources.map(source);
 if(x.public&&sources.some(item=>privateActivitySourceId(item.url)))return invalid();
 const start=date(x.start),end=date(x.end);if(start&&end&&bound(start)>bound(end,true))return invalid();
 return {title:text(x.title,180,3),text:text(x.text,12000,20),kind:x.kind as MemoryKind,qualification:text(x.qualification,160,3),start,end,precision:text(x.precision,100,3),sources,limits:text(x.limits??'',2000),public:x.public,projectIds:(x.projectIds as string[]).map(id=>id.toLowerCase()).sort()};
}
