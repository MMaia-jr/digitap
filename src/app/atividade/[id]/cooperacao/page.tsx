import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {ActivityError} from '../../../../lib/activities/domain';
import {cooperationContext} from '../../../../lib/cooperation/contexts';
import {publicActivities} from '../../../../lib/queries/public.server';
import {cooperation} from '../../../../lib/cooperation/service.server';
import {memoryPlanOptions} from '../../../../lib/cooperation/memory';
import {visibleMemory} from '../../../../lib/cooperation/memory.server';
import {CooperationPanel} from '../../../../components/CooperationPanel';
import {episodes,territoryId} from '../../../../lib/territory/demo';

export const dynamic='force-dynamic';
export const metadata={title:'Cooperação restrita · DigItap',robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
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
