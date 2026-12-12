import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {ActivityError} from '../../../../lib/activities/domain';
import {cooperationContext} from '../../../../lib/cooperation/contexts';
import {publicActivities} from '../../../../lib/queries/public.server';
import {cooperation} from '../../../../lib/cooperation/service.server';
import {memoryPlanOptions} from '../../../../lib/cooperation/memory';
import {visibleMemory} from '../../../../lib/cooperation/memory.server';
import {CooperationPanel,StartCooperation} from '../../../../components/CooperationPanel';
import {episodes,territoryId} from '../../../../lib/territory/demo';
import {uuid} from '../../../../lib/activities/publication';

async function authorizedRead<T>(operation:()=>Promise<T>):Promise<T>{
 try{return await operation();}
 catch(error){
  if(error instanceof ActivityError&&error.status===401)redirect('/login');
  if(error instanceof ActivityError&&error.status===404)notFound();
  throw error;
 }
}
export const dynamic='force-dynamic';
export const metadata={title:'Cooperação restrita · DigItap',robots:{index:false,follow:false}};
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams?:Promise<Record<string,string|string[]|undefined>>}){
 const {id}=await params;
 const query=await searchParams??{};
 const queryKeys=Object.keys(query);
 const exact=(keys:string[])=>queryKeys.length===keys.length&&queryKeys.every(key=>keys.includes(key)&&uuid(query[key]));
 if(queryKeys.length){
  if(!uuid(id))notFound();
  if(exact(['need','interest','provider','subject'])){
   const selection={activityId:id,needId:query.need as string,interestId:query.interest as string,providerId:query.provider as string,subjectId:query.subject as string};
   const context=await authorizedRead(()=>cooperation.resolveContext(selection));
   return <section className="workspace-page"><Link href={'/atividade/'+id}>Voltar à atividade</Link><h1>Preparar cooperação · {context.activity.title}</h1><p>Você está consultando uma seleção explícita e autorizada. A consulta não registra proposta nem acordo.</p><h2>Necessidade selecionada</h2><p>{context.need.description} · versão {context.need.version}</p><p>{context.requester.name} e {context.interested.name} · atividade versão {context.activity.version} · manifestação versão {context.interest.version}</p><StartCooperation key={JSON.stringify(selection)} selection={selection}/></section>;
  }
  if(exact(['negotiation','subject'])){
   const item=await authorizedRead(()=>cooperation.readNegotiation(query.negotiation as string,query.subject as string,id));
   const otherSubject=item.subject===item.requester?item.provider:item.requester;
   const otherReference=`/atividade/${id}/cooperacao?negotiation=${query.negotiation as string}&subject=${otherSubject}`;
   return <section className="workspace-page"><Link href={'/atividade/'+id}>Voltar à atividade</Link><h1>Cooperação · negociação independente</h1><p>Histórico restrito às presenças autorizadas. Cada aceite e realização preserva sua versão e autoria declarada.</p><CooperationPanel activity={id} initial={[item]}/><section className="workspace-panel"><h2>Continuidade entre as partes</h2><label htmlFor="cooperation-reference">Referência para a outra parte</label><input id="cooperation-reference" readOnly value={otherReference}/><p>A outra parte precisa entrar na própria sessão e ter sua autoridade revalidada. Esta referência não concede acesso e não envia uma mensagem automaticamente.</p><Link prefetch={false} href={otherReference}>Abrir com a sessão da outra parte</Link></section></section>;
  }
  notFound();
 }
 if(!cooperationContext(id))notFound();
 let records:Awaited<ReturnType<typeof cooperation.read>>;
 let activity:{titulo:string};
 try{
  records=await cooperation.read(id);
  if(!records.length)notFound();
  activity=await publicActivities.get(id).catch(error=>{
   if(error instanceof ActivityError&&error.status===404&&records.some(record=>record.history.length))
    return {titulo:episodes.find(episode=>territoryId('40',episode.number)===id)?.title??'Atividade'};
   throw error;
  });
 }catch(error){
  if(error instanceof ActivityError&&error.status===401)redirect('/login?cooperacao='+id);
  if(error instanceof ActivityError&&error.status===404)notFound();
  throw error;
 }
 const memory=await visibleMemory(id);
 const planOptions=records.some(record=>record.requester===record.subject)?memoryPlanOptions(id,memory):[];
 return <section className="workspace-page">
   <Link href={'/atividade/'+id}>Voltar à atividade</Link>
   <h1>Cooperação · {activity.titulo}</h1>
   <p>Espaço restrito às presenças autorizadas. O aceite registra a manifestação de cada parte no DigItap e indica a versão acordada.</p>
   <p>Documentos do exercício ficam no acervo privado da atividade. Os relatos de participação têm controle próprio de publicação.</p>
   {memory.length>0&&<details className="workspace-panel">
    <summary>Experiências para a próxima ação</summary>
    <ul>{memory.map(source=><li key={source.href}>
     <Link href={source.href}>{source.title}</Link> · {source.kind==='roteiro'?'Roteiro da Biblioteca':'Declaração do exercício'}
     {source.summary&&<p>{source.summary}</p>}
    </li>)}</ul>
    {planOptions.length>0&&<ul>{planOptions.map(option=><li key={option.key}>
     <Link href={`/dashboard/atividade/${id}?memoria=${option.key}#planejamento-atividade`}>{option.title}</Link>
    </li>)}</ul>}
   </details>}
   <CooperationPanel activity={id} initial={records}/>
   <p><Link href={'/atividade/'+id+'#registros-autorais-titulo'}>Consultar ou publicar meu relato</Link></p>
   {records.some(record=>record.requester===record.subject)&&
    <p><Link href={'/dashboard/atividade/'+id+'#evidencias-atividade'}>Consultar acompanhamento e evidências com meu acesso</Link></p>}
  </section>;
}
