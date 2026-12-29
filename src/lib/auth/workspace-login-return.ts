import {uuid} from '../activities/publication';
import {discussionQuery} from '../discussions/location';

export function workspaceLoginReturn(value:unknown):string|null{
 if(value==='/dashboard/comunidade')return value;
 if(value==='/cuidar-de-nos')return value;
 if(typeof value!=='string'||value.length>250)return null;
 if(value==='/meu-espaco/memoria')return value;
 const memory=/^\/meu-espaco\/memoria\/([^/?#]+)$/.exec(value);
 if(memory&&uuid(memory[1]))return '/meu-espaco/memoria/'+memory[1].toLowerCase();
 const match=/^\/dashboard\/projetos\/([^/?]+)\/conversa\?grupo=([^&#]+)(?:&registro=([^&#]+))?$/.exec(value);
 if(!match)return null;
 const [,project,group,entry]=match;
 if(!uuid(project)||!uuid(group)||(entry!==undefined&&!uuid(entry)))return null;
 return '/dashboard/projetos/'+project.toLowerCase()+'/conversa'+discussionQuery(group.toLowerCase(),entry?{registro:entry.toLowerCase()}:{});
}
