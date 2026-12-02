import 'server-only';
import {publicActivities} from '../queries/public.server';
import {memoryFor} from './memory';

export async function visibleMemory(activity:string){
 const sources=memoryFor(activity);
 const ids=sources.flatMap(source=>source.href.startsWith('/atividade/')?[source.href.slice('/atividade/'.length)]:[]);
 const visible=new Set(ids.length?(await publicActivities.byIds(ids).catch(()=>[])).map(entry=>entry.id):[]);
 return sources.filter(source=>source.kind==='roteiro'||visible.has(source.href.slice('/atividade/'.length)));
}
