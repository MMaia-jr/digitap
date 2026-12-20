import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {ProjectDiscussionComposer} from '../../../../../components/ProjectDiscussionComposer';
import {ActivityError} from '../../../../../lib/activities/domain';
import {describeActivityList} from '../../../../../lib/activities/list-presentation';
import {createActivityService} from '../../../../../lib/activities/service.server';
import {discussionEnabled,projectDiscussion} from '../../../../../lib/discussions/service.server';

export const dynamic='force-dynamic';

export default async function ProjectConversation({params,searchParams}:{
 params:Promise<{id:string}>;searchParams:Promise<{antes?:string;registro?:string}>;
}){
 if(!discussionEnabled())notFound();
 const {id}=await params;
 const {antes,registro}=await searchParams;
 let thread;
 try{thread=await projectDiscussion.read(id,antes,registro);}
 catch(error){
  if(error instanceof ActivityError&&error.status===401)redirect('/login');
  if(error instanceof ActivityError&&error.status===404)notFound();
  throw error;
 }
 const activities=await createActivityService({subjectId:thread.subjectId}).list({includeCreatedAt:true}).catch(()=>[]);
 const linked=describeActivityList(activities.filter(activity=>activity.projeto_id===id))
  .map(({activity,label})=>({id:activity.id,title:label}));
 const path='/dashboard/projetos/'+id+'/conversa';
 return <section className="workspace-panel">
  <Link href="/dashboard/pessoa-fisica">Meus projetos</Link>
  <h1>{thread.title}</h1>
  <h2>Conversa privada</h2>
  {thread.older&&<Link href={path+'?antes='+thread.older}>Ver registros anteriores</Link>}
  {(antes||registro)&&<p><Link href={path}>Voltar aos registros recentes</Link></p>}
  {thread.entries.length?<ol>{thread.entries.map(entry=><li key={entry.id}>
   <article id={'registro-'+entry.id}>
    {entry.tipo==='decisao'?<>
     <p><strong>Decisão registrada por {entry.autor}</strong></p>
     <p>Registro de participante. A aprovação institucional segue o fluxo de governança.</p>
    </>:<p><strong>{entry.autor}</strong></p>}
    <p style={{whiteSpace:'pre-wrap'}}>{entry.texto}</p>
    {entry.atividade_id&&<Link href={'/dashboard/atividade/'+entry.atividade_id}>Consultar atividade vinculada</Link>}
    <p><Link href={path+'?registro='+entry.id+'#registro-'+entry.id}>Referência do registro</Link></p>
   </article>
  </li>)}</ol>:<p>Ainda não há registros nesta conversa.</p>}
  {!antes&&!registro&&<ProjectDiscussionComposer key={thread.viewerScope+id} projectId={id} viewerScope={thread.viewerScope} canWrite={thread.canWrite} activities={linked}/>}
  <p><Link href="/dashboard/pessoa-fisica/nova">Criar atividade</Link></p>
  <p><Link href={'/meu-espaco/presencas/'+thread.subjectId+'#memory-workspace'}>Abrir minha Memória Viva</Link></p>
 </section>;
}
