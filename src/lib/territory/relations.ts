import {actors,episodes,forumReview,territoryId} from './demo';
import type {PublicActivity} from '../activities/publication';

export type RelationContext = {activityId:string} | {subjectId:string} | {projectId:string};

export function contextualEpisodes(context:RelationContext) {
 return episodes.filter(episode=>
  'activityId' in context ? territoryId('40',episode.number)===context.activityId :
  'subjectId' in context ? episode.roles.some(([actor])=>actors[actor]===context.subjectId) :
  episode.project!==undefined&&territoryId('30',episode.project)===context.projectId);
}

function neighbours(number:number) {
 const episode=episodes.find(item=>item.number===number)!;
 return [...episodes.filter(item=>item.next.includes(number)).map(item=>item.number),...episode.next];
}

export function relationSources(context:RelationContext) {
 const selected=contextualEpisodes(context);
 const numbers=new Set(selected.flatMap(episode=>[episode.number,...neighbours(episode.number)]));
 const ids=[...numbers].map(number=>territoryId('40',number));
 if(selected.some(episode=>episode.learning))ids.push(forumReview);
 return ids;
}

export function projectRelations(context:RelationContext,activities:PublicActivity[],subjects:ReadonlyMap<string,string>) {
 const authorized=new Map(activities.filter(activity=>
  activity.estado_programacao!=='cancelada'&&(
   activity.id===forumReview ||
   (activity.versao===1&&episodes.some(episode=>territoryId('40',episode.number)===activity.id&&episode.title===activity.titulo))
  )).map(activity=>[activity.id,activity.titulo]));
 return contextualEpisodes(context).flatMap(episode=>{
  const id=territoryId('40',episode.number);
  if(!authorized.has(id))return [];
  const participants=episode.roles.flatMap(([actor,role])=>{
   const subjectId=actors[actor],name=subjects.get(subjectId);
   return name?[{id:subjectId,name,role}]:[];
  });
  const links=neighbours(episode.number).flatMap(number=>{
   const linkedId=territoryId('40',number),title=authorized.get(linkedId);
   return title?[{id:linkedId,title,label:episode.next.includes(number)?'Próxima relação':'Relação anterior'}]:[];
  });
  return [{id,title:episode.title,category:episode.category,state:episode.state,from:episode.from,until:episode.until,
   participants,links,learning:Boolean(episode.learning),forum:episode.learning&&authorized.has(forumReview)?forumReview:null}];
 });
}
export type TerritorialRelation = ReturnType<typeof projectRelations>[number];
