import {episodes,forumReview,territoryId} from '../territory/demo';

const activityPath=(number:number)=>'/atividade/'+territoryId('40',number);
const library='/biblioteca-acoes#acao-v1-organizacao-coletiva';

type Source={title:string;href:string;kind:'declaração'|'roteiro';summary?:string};
function episodeSource(number:number):Source{
 const episode=episodes.find(entry=>entry.number===number)!;
 return {title:episode.title,href:activityPath(number),kind:'declaração',summary:episode.summary};
}

const drafts={
 rota:{activity:10,title:'Preparar a próxima revisão logística',source:activityPath(7),
  description:'Definir uma janela de chegada e um aviso de atraso antes da próxima revisão da rota.'},
 triagem:{activity:11,title:'Planejar a próxima triagem',source:activityPath(9),
  description:'Reservar material e definir quem pode organizar a triagem antes da formação.'},
 formacao:{activity:11,title:'Adaptar o roteiro para a formação',source:library,
  description:'Propor divisão de tarefas, intervalo de revisão e uma rodada de avaliação participativa.'},
} as const;

export function memoryFor(activity:string):Source[]{
 if(activity===territoryId('40',10))return [episodeSource(6),episodeSource(7)];
 if(activity!==territoryId('40',11))return [];
 return [episodeSource(8),episodeSource(9),episodeSource(14),
  {title:'Avaliação participativa do Fórum · S13',href:'/atividade/'+forumReview,kind:'declaração'},
  {title:'Roteiro de organização coletiva',href:library,kind:'roteiro'}];
}

export function memoryPlanDraft(activity:string,key:string,visible:Source[]){
 if(!Object.hasOwn(drafts,key))return undefined;
 const draft=drafts[key as keyof typeof drafts];
 if(territoryId('40',draft.activity)!==activity||!visible.some(source=>source.href===draft.source))return undefined;
 return {title:draft.title,descricao:`${draft.description} Origem ${draft.source}`};
}

export function memoryPlanOptions(activity:string,visible:Source[]){
 return Object.keys(drafts).flatMap(key=>{
  const draft=memoryPlanDraft(activity,key,visible);
  return draft?[{key,title:draft.title}]:[];
 });
}
