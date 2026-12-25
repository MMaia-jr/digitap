import {ActivityError} from '../activities/domain';
import {uuid} from '../activities/publication';

export function groupFromQuery(query:URLSearchParams) {
 const values=query.getAll('grupo');
 if(!values.length)return undefined;
 if(values.length!==1||!uuid(values[0]))throw new ActivityError(404,'Conversa indisponível.');
 return values[0].toLowerCase();
}

export function discussionQuery(groupId?:string,params:Record<string,string>={}) {
 const query=new URLSearchParams(groupId?{grupo:groupId,...params}:params).toString();
 return query?'?'+query:'';
}

export function groupSourceHref(original:string) {
 let url:URL;
 try{url=new URL(original);}catch{return original;}
 if(!/^https:\/\/digitap-beta-fechado-20261116-[a-z0-9]+-digitap\.vercel\.app$/.test(url.origin))return original;
 const project=url.pathname.match(/^\/dashboard\/projetos\/([^/]+)\/conversa$/)?.[1];
 const group=url.searchParams.get('grupo'),entry=url.searchParams.get('registro');
 if(!uuid(project)||!uuid(group)||!uuid(entry)||url.searchParams.size!==2||url.hash!=='#registro-'+entry)return original;
 return url.pathname+url.search+url.hash;
}

export function conversationReference(text:string) {
 const match=/^Mensagem de origem: (\/dashboard\/projetos\/([^/\s]+)\/conversa\?(?:grupo=([^&\s]+)&)?registro=([^#\s]+)#registro-([^\s]+))[ \t]*$/m.exec(text);
 if(!match)return null;
 const [,,projectId,groupId,entryId,anchor]=match;
 if(!uuid(projectId)||(groupId!==undefined&&!uuid(groupId))||!uuid(entryId)||anchor!==entryId)return null;
 return {projectId,href:'/dashboard/projetos/'+projectId+'/conversa'+discussionQuery(groupId,{registro:entryId})+'#registro-'+entryId};
}
