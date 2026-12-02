import {MemoryCards} from '../../../components/MemoryCards';
import {isDemonstrationSubject} from '../../../lib/territory/demonstration';
import {relationSources} from '../../../lib/territory/relations';
import {SubjectAuthorRecords} from '../../../components/SubjectAuthorRecords.server';
import {MediaImage,PortfolioMedia} from '../../../components/PortfolioMedia';
import mediaStyles from '../../../components/PresenceMediaEditor.module.css';
import {PortfolioMediaEditor} from '../../../components/PortfolioMediaEditor';
import {listMedia,mediaEnabled} from '../../../lib/portfolio-media/service.server';
import Link from 'next/link';
import {cache} from 'react';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {publicPortfolio} from '../../../lib/queries/portfolio.server';
import {publicSiteOrigin} from '../../../lib/public-site';
import {PrintPortfolioButton,PortfolioSource} from '../../../components/PrintPortfolioButton';
import {SharePublicLink} from '../../../components/SharePublicLink';
import {PortfolioEvidenceList} from '../../../components/PortfolioEvidenceList';
import {ActivityError} from '../../../lib/activities/domain';
import {ActivityCard} from '../../../components/ActivityCard';
import {CommunityIcon} from '../../../components/CommunityIcons';
import {updateProfileName} from './actions';
import {e4Service} from '../../../lib/capabilities/service.server';
import {ExternalChannel} from '../../../components/ExternalChannel';
export const dynamic='force-dynamic';
const types={pessoa_fisica:'Pessoa Física',coletivo_informal:'Coletivo informal',organizacao:'Organização'};
const portfolioForRequest=cache(publicPortfolio);
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 const {id}=await params;
 try{
  const {subject}=await portfolioForRequest(id),title=`${subject.nome_publico} · Portfólio na Praça`,description=(subject.bio||`Conheça as atividades, iniciativas e realizações de ${subject.nome_publico} na comunidade da Praça.`).replace(/\s+/g,' ').slice(0,180),url=`${publicSiteOrigin()}/perfil/${encodeURIComponent(id)}`;
  return {title,description,alternates:{canonical:url},openGraph:{type:'profile',siteName:'A Praça',title,description,url,images:[{url:'/opengraph-image',width:1200,height:630,alt:'A Praça — Feito de gente. Feito aqui.'}]},twitter:{card:'summary_large_image',title,description,images:['/opengraph-image']}};
 }catch{return {title:'Portfólio comunitário · A Praça',description:'Conheça pessoas, organizações e iniciativas da comunidade da Praça.'};}
}
export default async function Profile({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{status?:string}>}){
 let profile;try{profile=await portfolioForRequest((await params).id);}catch(error){if(error instanceof ActivityError&&error.status===404)notFound();return <section className="card"><h1>Perfil indisponível</h1><p>Não foi possível carregar este perfil agora. Tente novamente em instantes.</p></section>;}
 const {subject,activities,canEdit,evidence,projects,ungrouped,memories=[]}=profile;const personal=subject.tipo==='pessoa_fisica';const {status}=await searchParams;
 const territorial=relationSources({subjectId:subject.id}).length>0;
 const TerritorialRelationsSection=territorial?(await import('../../../components/TerritorialRelations.server')).TerritorialRelationsSection:null;
 const [media,capabilities]=await Promise.all([listMedia(subject.id,canEdit&&mediaEnabled()).catch(()=>null),e4Service.publicCapabilities(subject.id).catch(()=>[])]);
 const editMedia=canEdit&&mediaEnabled()&&media!==null;
 const cover=media?.find(item=>item.tipo==='capa'&&item.pronta), avatar=media?.find(item=>item.tipo==='retrato'&&item.pronta);
 return <div className="profile-page portfolio-page"><nav className="breadcrumbs" aria-label="Você está aqui"><Link href="/">Início</Link><span>/</span><span>Portfólios da comunidade</span></nav>
  {isDemonstrationSubject(subject.id)&&<p className="feedback">Perfil demonstrativo · pessoa ou organização fictícia. As relações deste exercício não representam vínculos reais.</p>}
  <section className="profile-hero portfolio-hero">{cover?<div className="profile-cover"><MediaImage subjectId={subject.id} item={cover} hero/></div>:<div className="profile-cover" aria-hidden="true"><div className="profile-cover-sun"/><div className="profile-cover-ring"/><CommunityIcon name="leaf"/><span>{personal?'Uma trajetória que se constrói fazendo.':'Raízes no território. Futuro em comum.'}</span></div>}{editMedia&&<div className={mediaStyles.heroControl}><PortfolioMediaEditor subjectId={subject.id} subjectType={subject.tipo} items={media??[]} section="capa"/></div>}<div className="profile-identity"><div className={mediaStyles.identityFrame}>{avatar?<div className="profile-avatar"><MediaImage subjectId={subject.id} item={avatar} hero/></div>:<div className="profile-avatar" aria-hidden="true">{Array.from(subject.nome_publico)[0]}</div>}{editMedia&&<div className={mediaStyles.identityControl}><PortfolioMediaEditor subjectId={subject.id} subjectType={subject.tipo} items={media??[]} section="retrato"/></div>}</div><div className="profile-heading"><p className="eyebrow">Portfólio de atuação · A Praça</p><span className="pill">{types[subject.tipo]}</span><h1>{subject.nome_publico}</h1><p>Atividades, realizações e referências reunidas em um só lugar.</p><div className="profile-meta"><span><CommunityIcon name="leaf"/>Na comunidade da Praça</span><span><strong>{activities.length}</strong> {activities.length===1?'atividade publicada':'atividades publicadas'}</span></div></div></div>
   <div className="portfolio-toolbar"><div className="portfolio-actions"><SharePublicLink title={subject.nome_publico} description={`Conheça o portfólio de ${subject.nome_publico} na Praça.`}/><div><PrintPortfolioButton/><p id="portfolio-print-hint">Na janela de impressão, escolha “Salvar como PDF”.</p></div></div><span>Um link para apresentar sua trajetória.<br/>Um documento para levar com você.</span></div>
   {canEdit&&<details className="profile-editor"><summary className="button button-outline"><CommunityIcon name="edit"/>Editar Perfil</summary>{subject.tipo==='coletivo_informal'?<p>Para alterar o nome do coletivo, solicite revisão pelo <a href="mailto:muralitaperuna@gmail.com">canal de contato da Praça</a>.</p>:<form action={updateProfileName}><input type="hidden" name="sujeito_id" value={subject.id}/><div className="field"><label htmlFor="perfil-nome">Seu nome público</label><input id="perfil-nome" name="nome_publico" defaultValue={subject.nome_publico} minLength={2} maxLength={160} required/><p className="hint">Este nome fica visível no seu perfil. Não informe CPF, endereço ou documentos.</p></div><button type="submit">Salvar nome público</button></form>}</details>}
  </section>
  {status==='atualizado'&&<p role="status" className="feedback">Seu nome público foi atualizado.</p>}{status==='nome-invalido'&&<p role="alert" className="feedback error">Use de 2 a 160 caracteres de texto para o nome público, sem HTML.</p>}{status==='indisponivel'&&<p role="alert" className="feedback error">Não foi possível salvar o perfil. Verifique seu acesso e tente novamente.</p>}
  <section className="portfolio-bio" aria-labelledby="portfolio-sobre"><div><p className="eyebrow">Apresentação</p><h2 id="portfolio-sobre">{personal?'Bio Pessoal':'Bio Institucional'}</h2></div><p className="publisher-bio">{subject.bio||(personal?'Uma trajetória em construção. Conheça minhas atividades e realizações na Praça.':'Nossa história se constrói no território. Conheça os projetos e as ações que realizamos juntos.')}</p>{subject.tipo==='organizacao'&&<ExternalChannel url={subject.canal_publico}/>}</section>
  {memories.length>0&&<section className="portfolio-evidence-section" aria-labelledby="perfil-memoria"><h2 id="perfil-memoria">Histórias e conhecimentos</h2><MemoryCards entries={memories}/></section>}
  {editMedia&&activities.length===0&&<p className="feedback" role="status">Retrato, logotipo e capa podem ser publicados expressamente quando a presença é elegível à apresentação pública. Galerias e vídeos continuam dependendo de uma atividade pública. Você pode preparar suas mídias privadas agora.</p>}
  {editMedia&&<div className={mediaStyles.galleryControls}><PortfolioMediaEditor subjectId={subject.id} subjectType={subject.tipo} items={media??[]} section="galeria"/><PortfolioMediaEditor subjectId={subject.id} subjectType={subject.tipo} items={media??[]} section="video"/></div>}
  {media?<PortfolioMedia subjectId={subject.id} items={media}/>:<p role="status">Não foi possível carregar as mídias agora.</p>}
  <div className="portfolio-stats" aria-label="Trajetória publicada"><div><strong>{activities.length}</strong><span>atividades publicadas</span></div><div><strong>{evidence.unavailable?'—':evidence.items.length}</strong><span>relatos publicados</span></div><div><strong>{evidence.unavailable||evidence.participations===null?'—':new Intl.NumberFormat('pt-BR').format(evidence.participations)}</strong><span>participações declaradas</span></div><p>Participações podem incluir a mesma pessoa em encontros diferentes. Relatos contestados ficam fora desse total.</p></div>
  <nav className="portfolio-tabs" aria-label="Seções do portfólio"><a href="#perfil-atividades">{personal?'Minha Trajetória':'Nossos Projetos'} <span>{personal?activities.length:projects.length}</span></a><a href="#perfil-evidencias">{personal?'Minhas Evidências':'Nossas Evidências'} <span>{evidence.unavailable?'—':evidence.items.length}</span></a></nav>
  <section className="profile-activities" aria-labelledby="perfil-atividades"><div className="section-heading"><div><p className="eyebrow">01 · Atuação</p><h2 id="perfil-atividades">{personal?'Minha Trajetória':'Nossos Projetos'}</h2></div><span className="feed-label"><CommunityIcon name="calendar"/>Encontros na comunidade</span></div>{projects.length>0&&<div className="public-projects">{projects.map(project=><article className="public-project" key={project.id}><div className="project-heading"><span className="project-year">{project.ano}</span><div><p className="eyebrow">Um propósito, muitas ações</p><h3><Link prefetch={false} href={'/iniciativa/'+project.id}>{project.titulo}</Link></h3></div></div><p className="project-description">{project.descricao}</p>{project.activities.length?<ul className="activity-grid">{project.activities.map(activity=><li key={activity.id}><ActivityCard activity={activity}/></li>)}</ul>:<p>As atividades deste projeto aparecerão aqui após a publicação.</p>}</article>)}</div>}{!personal&&ungrouped.length>0&&<h3 className="ungrouped-heading">Outras atividades</h3>}{(personal?activities:ungrouped).length?<ul className="activity-grid">{(personal?activities:ungrouped).map(activity=><li key={activity.id}><ActivityCard activity={activity}/></li>)}</ul>:projects.length===0&&<div className="empty-state"><div className="empty-illustration"><CommunityIcon name="leaf"/></div><h3>Os próximos encontros começam aqui.</h3><p>Quando uma atividade deste perfil for publicada, ela também aparecerá nesta vitrine.</p></div>}</section>
  <section className="portfolio-evidence-section" aria-labelledby="perfil-evidencias"><div className="section-heading"><div><p className="eyebrow">02 · Memória e referências</p><h2 id="perfil-evidencias">{personal?'Minhas Evidências':'Nossas Evidências'}</h2></div><span className="feed-label"><CommunityIcon name="leaf"/>O que ficou dos encontros</span></div><p className="portfolio-section-intro">Relatos de realização aprovados para divulgação. Participantes são informados pelo responsável; aprovação editorial não significa comprovação independente.</p><PortfolioEvidenceList items={evidence.items} unavailable={evidence.unavailable}/></section>
  {capabilities.length>0&&<section className="portfolio-evidence-section" aria-labelledby="capacidades-publicas"><h2 id="capacidades-publicas">Capacidades declaradas</h2><ul>
   {capabilities.map(capability=><li key={capability.id}><p>{capability.descricao}</p>{capability.condicoes&&<p>{capability.condicoes}</p>}</li>)}
  </ul></section>}
  {TerritorialRelationsSection&&<TerritorialRelationsSection context={{subjectId:subject.id}}/>}
  <SubjectAuthorRecords subjectId={subject.id}/><aside className="portfolio-method"><CommunityIcon name="leaf"/><div><strong>Uma trajetória aberta à consulta.</strong><p>Os registros mantêm suas datas e referências para consulta. Os números são declarados pelos responsáveis; abra cada atividade para conhecer o contexto e as fontes da realização.</p></div></aside><p className="portfolio-document-footer">Portfólio público · A Praça · Itaperuna e região<br/>Consulte a versão atualizada:<br/><PortfolioSource/></p>
 </div>;
}
