import {cooperationContext} from '../../../lib/cooperation/contexts';
import {relationSources} from '../../../lib/territory/relations';
import {publicInitiativeLinks} from '../../../lib/queries/initiatives.server';
import {ActivityAuthorRecords} from '../../../components/AuthorRecords.server';
import {realizationDetails} from '../../../lib/activities/realization';
import {cache} from 'react';
import type {Metadata} from 'next';
import {RealizationPhoto} from '../../../components/RealizationPhoto';
import {publicPublisher} from '../../../lib/activities/publication';
import {publicSiteOrigin} from '../../../lib/public-site';
import {SharePublicLink} from '../../../components/SharePublicLink';
import {notFound} from 'next/navigation';
import Link from 'next/link';
import {publicActivities} from '../../../lib/queries/public.server';
import {publicRecords} from '../../../lib/queries/records.server';
import {ActivityError} from '../../../lib/activities/domain';
import {ActivityArtwork} from '../../../components/ActivityArtwork';
import {CommunityIcon} from '../../../components/CommunityIcons';
import {ActivityParticipation} from '../../../components/ActivityParticipation';
export const dynamic='force-dynamic';
const types={pessoa_fisica:'Pessoa Física',coletivo_informal:'Coletivo informal',organizacao:'Organização'};
const activityForRequest=cache((id:string)=>publicActivities.get(id));
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 const {id}=await params;
 try{
  const activity=await activityForRequest(id),publisher=publicPublisher(activity),title=`${activity.titulo} · Atividade na Praça`,description=activity.descricao.replace(/\s+/g,' ').slice(0,180),url=`${publicSiteOrigin()}/atividade/${encodeURIComponent(id)}`;
  return {title,description,alternates:{canonical:url},openGraph:{type:'article',siteName:'A Praça',title,description,url,images:[{url:'/opengraph-image',width:1200,height:630,alt:'A Praça — Feito de gente. Feito aqui.'}]},twitter:{card:'summary_large_image',title,description,images:['/opengraph-image']},authors:[{name:publisher.nome_publico,url:`${publicSiteOrigin()}/perfil/${encodeURIComponent(publisher.id)}`}]};
 }catch{return {title:'Atividade comunitária · A Praça',description:'Conheça atividades e encontros compartilhados pela comunidade da Praça.'};}
}
export default async function PublicActivity({params}:{params:Promise<{id:string}>}){
 let activity;try{activity=await activityForRequest((await params).id);}catch(error){if(error instanceof ActivityError&&error.status===404)notFound();return <section className="card"><h1>Atividade indisponível</h1><p>Não foi possível consultar a atividade agora.</p></section>;}
 let record;let recordUnavailable=false;try{record=await publicRecords.get(activity.id);}catch(error){if(!(error instanceof ActivityError&&error.status===404))recordUnavailable=true;}
 const initiatives=await publicInitiativeLinks([activity.id]).catch(()=>[]);
 const territorial=relationSources({activityId:activity.id}).length>0;
 const TerritorialRelationsSection=territorial?(await import('../../../components/TerritorialRelations.server')).TerritorialRelationsSection:null;
 const scenarioAsset=territorial&&activity.referencia_oficial?new URL(activity.referencia_oficial).pathname:null;
 const demoAsset=scenarioAsset==='/territorio-demo/pecas.webp'||scenarioAsset==='/territorio-demo/divulgacao.webp'?scenarioAsset:null;
 const publisher=publicPublisher(activity);
 const completed=activity.estado_programacao==='realizada';
 const realization=record?realizationDetails(record.origem_informacao):null;
 const date=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'long'}).format(new Date(activity.inicio_previsto));
 const time=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',timeStyle:'short'}).format(new Date(activity.inicio_previsto));
 return <article className="activity-detail">
  <nav className="breadcrumbs" aria-label="Você está aqui"><Link href="/">Início</Link><span>/</span><Link href="/#atividades-publicas">Atividades publicadas</Link><span>/</span><span>Um encontro na Praça</span></nav>
  <ActivityArtwork title={activity.titulo} large/>
  <div className="detail-layout"><div className="detail-main"><span className="pill"><span className="tiny-dot"/>Atividade publicada</span><h1>{activity.titulo}</h1><div className="detail-share"><SharePublicLink title={activity.titulo} description={activity.descricao}/></div><p className="detail-byline">Um encontro proposto por <Link prefetch={false} href={'/perfil/'+publisher.id}>{publisher.nome_publico}</Link></p>
   {initiatives.length>0&&<nav aria-label="Iniciativas desta atividade">{initiatives.map(project=><p key={project.id}><Link prefetch={false} href={'/iniciativa/'+project.id}>Voltar à iniciativa {project.titulo}</Link></p>)}</nav>}
   <section className="detail-about"><h2>Sobre este encontro</h2><p className="preserve-lines">{activity.descricao}</p></section>
   <section className="access-note"><div className="note-icon"><CommunityIcon name="pin"/></div><div><h2>{completed?'Orientações registradas':'Como participar'}</h2><p className="preserve-lines">{activity.orientacao_acesso}</p>{activity.referencia_oficial&&<a className="text-link" href={demoAsset??activity.referencia_oficial} rel="noreferrer noopener">{demoAsset?'Abrir ilustração do exercício':'Mais informações no link oficial'}<CommunityIcon name="arrow"/></a>}</div></section>
   <section className="organizer-section"><h2>Quem está organizando</h2><Link prefetch={false} className="organizer-panel" href={'/perfil/'+publisher.id} aria-label={'Ver perfil de '+publisher.nome_publico}><span className="profile-avatar organizer-avatar" aria-hidden="true">{Array.from(publisher.nome_publico)[0]}</span><span><strong>{publisher.nome_publico}</strong><small>{types[publisher.tipo]}</small></span><CommunityIcon name="arrow"/></Link></section>
   {record&&realization?<section className="realization-public" aria-labelledby="realizacao-titulo"><span className="realization-label">Memória compartilhada</span><h2 id="realizacao-titulo">Esta atividade já aconteceu</h2><p className="realization-attribution">Segundo o relato do responsável pela atividade</p><p className="realization-story preserve-lines">{Array.from(record.descricao_factual).length>200?Array.from(record.descricao_factual).slice(0,200).join('')+'…':record.descricao_factual}</p><div className="realization-facts"><span><strong>{realization.participantes}</strong> participantes declarados</span><span>Registrado em <time dateTime={realization.registrado_em}>{new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'long'}).format(new Date(realization.registrado_em))}</time></span></div>{record.estado_apuracao==='contestado'&&<p role="status">Este relato foi contestado; há uma divergência em análise.</p>}{record.evidencias.map(e=><RealizationPhoto key={e.id} url={e.url_publica}/>)}<p className="realization-disclosure">Relato autorizado e revisado para divulgação. Não representa verificação independente nem pontuação de reputação.</p></section>:(record||recordUnavailable)&&<section className="record-section" aria-label="Registro da realização">{record?<><h2>Registro da realização</h2><p>Data efetiva: {record.data_realizacao}</p><p>Apuração: {record.estado_apuracao}. Registro não é evidência nem reputação.</p>{record.estado_apuracao==='contestado'&&<p>Há divergência registrada; não há conclusão consensual.</p>}<p>{record.descricao_factual}</p><p>Origem: {record.origem_informacao}</p><ul>{record.evidencias.map(e=><li key={e.id}><a href={e.url_publica} rel="noreferrer noopener">{e.tipo_fonte}</a><p>Afirmação sustentada: {e.afirmacao_sustentada}</p></li>)}</ul></>:<p>Registro indisponível. Tente novamente.</p>}</section>}
  {TerritorialRelationsSection&&<TerritorialRelationsSection context={{activityId:activity.id}}/>}
  {cooperationContext(activity.id)&&<p><Link prefetch={false} href={'/atividade/'+activity.id+'/cooperacao'}>Abrir proposta e acompanhamento da cooperação</Link></p>}
  <ActivityAuthorRecords activityId={activity.id}/></div><aside className="detail-sidebar"><div className="event-plan"><p className="eyebrow">{completed?'Atividade declarada como realizada':'Guarde esse encontro'}</p><div className="plan-row"><span className="plan-icon"><CommunityIcon name="calendar"/></span><div><strong>{date}</strong><time dateTime={activity.inicio_previsto}>{time} · horário de Itaperuna</time></div></div><div className="plan-row"><span className="plan-icon"><CommunityIcon name="people"/></span><div><strong>Programação</strong><span className="programming-label">{activity.estado_programacao}</span></div></div>{!completed&&<><div className="plan-divider"/><ActivityParticipation activityId={activity.id}/></>}</div><p className="detail-footnote">{completed?'Informação declarada pela organização responsável.':'Uma boa experiência começa com informações claras. Confira as orientações antes de participar.'}</p></aside></div>
 </article>;
}
