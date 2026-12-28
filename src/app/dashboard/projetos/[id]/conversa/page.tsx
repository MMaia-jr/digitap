import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {DiscussionMemoryForm} from '../../../../../components/DiscussionMemoryForm';
import {ProjectDiscussionComposer} from '../../../../../components/ProjectDiscussionComposer';
import {CommunityIcon} from '../../../../../components/CommunityIcons';
import {GroupSymbol} from '../../../../../components/GroupSymbol';
import {workspaceDirectory} from '../../../../../components/AuthenticatedWorkspace';
import {ActivityError} from '../../../../../lib/activities/domain';
import {describeActivityList} from '../../../../../lib/activities/list-presentation';
import {createActivityService} from '../../../../../lib/activities/service.server';
import {createProjectDiscussion,discussionEnabled,projectDiscussion} from '../../../../../lib/discussions/service.server';
import {discussionQuery,groupFromQuery} from '../../../../../lib/discussions/location';
import {describeTechnology} from '../../../../../lib/discussions/participant-presentation';
import {uuid} from '../../../../../lib/activities/publication';

export const dynamic='force-dynamic';
const clock=new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'});

export default async function ProjectConversation({params,searchParams}:{
 params:Promise<{id:string}>;searchParams:Promise<{antes?:string;registro?:string;grupo?:string|string[];atividade?:string|string[]}>;
}){
 if(!discussionEnabled())notFound();
 const {id}=await params;
 const {antes,registro,grupo,atividade}=await searchParams;
 if(atividade!==undefined&&(typeof atividade!=='string'||!uuid(atividade)))notFound();
 const activityId=atividade?.toLowerCase();
 const context:Record<string,string>=activityId?{atividade:activityId}:{};
 let thread, availableGroup;
 let groupId:string|undefined;
 try{
  const query=new URLSearchParams();
  if(grupo!==undefined)for(const value of (typeof grupo==='string'?[grupo]:grupo))query.append('grupo',value);
  groupId=groupFromQuery(query);
  const discussion=groupId?createProjectDiscussion({groupId}):projectDiscussion;
  thread=await discussion.read(id,antes,registro,activityId);
  availableGroup=groupId?null:await projectDiscussion.availableGroup(id);
 }
 catch(error){
  if(error instanceof ActivityError&&error.status===401)redirect('/login');
  if(error instanceof ActivityError&&error.status===404)notFound();
  throw error;
 }
 const [activities,groups]=await Promise.all([
  createActivityService({subjectId:thread.subjectId}).list({includeCreatedAt:true}).catch(()=>[]),
  groupId?workspaceDirectory().catch(()=>[]):[],
 ]);
 const linked=describeActivityList(activities.filter(activity=>activity.projeto_id===id))
  .map(({activity,label})=>({id:activity.id,title:label}));
 const group=groups.find(item=>item.groupId===groupId&&item.projectId===id);
 const base='/dashboard/projetos/'+id;
 const path=base+'/conversa';
 const memory='/meu-espaco/memoria/'+thread.subjectId;
 return <section className="dt-conversation" aria-label={'Conversa de '+thread.title}>
  <div className="dt-thread-bar">
   <div className="dt-thread-identity">
    <span className="dt-thread-icon">{groupId?<GroupSymbol groupId={groupId}/>:<CommunityIcon name="chat"/>}</span>
    <div>
     <p className="dt-breadcrumb">{groupId?
      <Link href="/dashboard/comunidade">{group?.communityName??'Comunidade'}</Link>:
      <Link href="/dashboard/pessoa-fisica#meus-projetos">Projetos</Link>}</p>
     <h1>{thread.title}</h1>
    </div>
   </div>
   <div className="dt-thread-actions">
    {group?.canManage&&<Link href={base+'/comunidade'}><CommunityIcon name="people"/> <span>Membros</span></Link>}
    <Link href={memory}><CommunityIcon name="leaf"/> <span>Memória Viva</span></Link>
   </div>
  </div>
  <div className="dt-thread-columns">
   <div className="dt-thread-main">
    <div className="dt-thread-history">
     <div className="dt-thread-section-title">
      <h2>Conversa</h2>
      <span className="dt-private-label"><CommunityIcon name="lock"/> {groupId?'Grupo privado':'Projeto privado'}</span>
     </div>
     {availableGroup&&<p><Link href={path+discussionQuery(availableGroup.id)}>Abrir grupo {availableGroup.nome}</Link></p>}
     {thread.older&&<p><Link href={path+discussionQuery(groupId,{...context,antes:thread.older})}>Carregar registros anteriores</Link></p>}
     {(antes||registro)&&<p><Link href={path+discussionQuery(groupId,context)}>Voltar à conversa recente</Link></p>}
     {thread.entries.length?<ol className="dt-messages">{thread.entries.map(entry=>{
      const date=entry.criado_em?new Date(entry.criado_em):null;
      const decision=entry.tipo==='decisao';
      return <li key={entry.id}><article id={'registro-'+entry.id} className={'dt-message'+(registro===entry.id?' dt-message-selected':'')}>
       <div className="dt-message-avatar" aria-hidden="true">{entry.autor.trim().slice(0,2).toUpperCase()||'D'}</div>
       <div className="dt-message-content">
        <div className="dt-message-byline">
         <strong>{decision?'Decisão registrada por '+entry.autor:entry.autor}</strong>
         {entry.participant&&<small>Participante {entry.participant.id.slice(0,8)}</small>}
         {date&&!Number.isNaN(date.getTime())&&<time dateTime={date.toISOString()}>{clock.format(date)}</time>}
        </div>
        {decision&&<p className="hint">Registro de participante. A aprovação institucional segue o fluxo de governança.</p>}
        {entry.participant&&<details><summary>Origem da contribuição</summary>
         <p>{describeTechnology(entry.participant.declared)}</p>
         <small>Referência do participante no DigItap · {entry.participant.id}</small>
        </details>}
        <p className="dt-message-text">{entry.texto}</p>
        <div className="dt-message-actions">
         {entry.solicitacao_codex&&<Link href={path+discussionQuery(groupId,{...context,registro:entry.solicitacao_codex})+'#registro-'+entry.solicitacao_codex}>Ver mensagem de origem</Link>}
         {entry.commit_codex&&<a href={'https://github.com/MMaia-jr/digitap/commit/'+entry.commit_codex}>Commit informado pelo participante</a>}
         {entry.atividade_id&&<Link href={'/dashboard/atividade/'+entry.atividade_id}>Atividade vinculada</Link>}
         <Link className="dt-message-reference" href={path+discussionQuery(groupId,{...context,registro:entry.id})+'#registro-'+entry.id}>Link da mensagem</Link>
         {thread.canWrite&&entry.minha_autoria&&<Link prefetch={false} href={'/meu-espaco/ideia'+discussionQuery(groupId,{projeto:id,mensagem:entry.id})+'#editor-ideia'}>Preparar proposta</Link>}
         {thread.canSaveMemory&&(entry.minha_autoria||entry.commit_codex)&&<DiscussionMemoryForm key={thread.viewerScope+entry.id} projectId={id} groupId={groupId} entryId={entry.id} subjectId={thread.subjectId} viewerScope={thread.viewerScope}/>}
        </div>
       </div>
      </article></li>;
     })}</ol>:<div className="dt-thread-empty"><span><CommunityIcon name="chat"/></span><h3>A conversa começa aqui</h3>
      <p>{thread.canWrite?'Compartilhe uma ideia ou registre o próximo passo.':'As contribuições do grupo aparecerão aqui.'}</p>
     </div>}
    </div>
    {!antes&&!registro&&<ProjectDiscussionComposer key={thread.viewerScope+id} projectId={id} groupId={groupId} groupName={groupId?thread.title:undefined} viewerScope={thread.viewerScope} canWrite={thread.canWrite} canRequestAgents={thread.canRequestAgents} activities={linked} initialActivityId={activityId}/>}
   </div>
   <aside className="dt-thread-context" aria-label="Contexto da conversa">
    <div className="dt-context-block">
     <h2><CommunityIcon name="people"/> {groupId?'Sobre o grupo':'Sobre o projeto'}</h2>
     {group&&<p>{group.projectName}</p>}
     {group?.canManage&&<Link href={base+'/comunidade'}>Administrar grupo <span aria-hidden="true">↗</span></Link>}
     {group?.canManage&&<Link href={base+'/colaboradores'}>Equipe do projeto <span aria-hidden="true">↗</span></Link>}
     {group?.canManage&&<Link href={base+'/necessidades'}>Necessidades do projeto</Link>}
    </div>
    <div className="dt-context-block">
     <h2><CommunityIcon name="calendar"/> Trabalho do grupo</h2>
     {thread.canWrite&&<Link href={'/dashboard/pessoa-fisica/nova?projeto='+encodeURIComponent(id)}>Criar atividade</Link>}
     {linked.slice(0,3).map(activity=><Link key={activity.id} href={'/dashboard/atividade/'+activity.id}>{activity.title}</Link>)}
     <details>
      <summary>Encontrar ajuda e referências</summary>
      <Link href="/encontros">Encontrar pessoas e necessidades</Link>
      <Link href="/biblioteca-acoes">Roteiros da Biblioteca</Link>
     </details>
    </div>
    <div className="dt-context-block dt-context-memory">
     <h2><CommunityIcon name="leaf"/> Memória Viva</h2>
     {thread.canSaveMemory&&<p>Guarde uma ideia da conversa. Você pode voltar à mensagem original.</p>}
     <Link href={memory}>Abrir minha Memória Viva <span aria-hidden="true">↗</span></Link>
    </div>
   </aside>
  </div>
 </section>;
}
