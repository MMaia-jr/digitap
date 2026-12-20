import type {PrivateActivity,PrivateState} from './domain';

const labels:Record<PrivateState,string>={
 rascunho:'Rascunho privado',enviada:'Enviada para revisão',em_revisao:'Em revisão',
 aprovada:'Aprovada',devolvida:'Devolvida',rejeitada:'Rejeitada',publicada:'Publicada',retirada:'Retirada',
};
const dateTime=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'medium'});

export function describeActivityList(activities:PrivateActivity[]){
 const descriptions=activities.map(activity=>{
  const state=labels[activity.estado_editorial];
  const createdAt=activity.criada_em;
  const createdLabel=createdAt&&Number.isFinite(Date.parse(createdAt))?dateTime.format(new Date(createdAt)):null;
  const label=[activity.titulo,state,createdLabel&&'Criada em '+createdLabel].filter(Boolean).join(' · ');
  return {activity,state,createdAt,createdLabel,label};
 });
 const frequencies=new Map<string,number>();
 for(const {label} of descriptions)frequencies.set(label,(frequencies.get(label)??0)+1);
 return descriptions.map(item=>{
  const reference=(frequencies.get(item.label)??0)>1?item.activity.id:null;
  return {...item,reference,label:reference?item.label+' · Referência '+reference:item.label};
 });
}
