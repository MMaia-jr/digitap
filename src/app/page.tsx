import styles from '../components/HomeMultimedia.module.css';
import {PortfolioFeature,PortfolioWorks,MemoryEditorial,portfolioHighlights,activityReferenceVisual} from '../components/HomeMultimedia';
import {PresenceIdentity} from '../components/PresenceIdentity';
import {publicIdentityPresences} from '../lib/portfolio-media/identity-publication.server';
import {publicPortfolioMedia,publicMediaSubjectIds} from '../lib/portfolio-media/portraits.server';
import {isDemonstrationSubject} from '../lib/territory/demonstration';
import {controlledAccess} from '../lib/auth/controlled-access';
import {publicInitiativeLinks} from '../lib/queries/initiatives.server';
import Link from 'next/link';
import {publicMemory} from '../lib/memory/read.server';
import {publicActivities} from '../lib/queries/public.server';
import {publicPublisher,type PublicActivity,type PublicPublisher} from '../lib/activities/publication';
import {getViewer} from '../components/Viewer.server';
import {ActivityCard,demonstrationMarker} from '../components/ActivityCard';
import {ActivityDiscoveryHeading,HomeExploreAnchor} from '../components/ActivityDiscoveryHeading';
export const dynamic='force-dynamic';
export default async function Home(){
 const [viewer,result,memoryResult,identityPresences]=await Promise.all([getViewer(),publicActivities.list().then(activities=>({activities,unavailable:false})).catch(()=>({activities:[] as PublicActivity[],unavailable:true})),publicMemory.list().catch(()=>[]),publicIdentityPresences().catch(()=>[])]);
 const memories=memoryResult.filter(entry=>entry.public);
 const publishersById=new Map<string,PublicPublisher>();
 if(!result.unavailable)for(const activity of result.activities){const publisher=publicPublisher(activity);if(!publishersById.has(publisher.id))publishersById.set(publisher.id,publisher);}
 for(const entry of memories)if(entry.publisherType&&!publishersById.has(entry.subjectId))publishersById.set(entry.subjectId,{id:entry.subjectId,nome_publico:entry.publisherName,tipo:entry.publisherType});
 for(const presence of identityPresences)if(!publishersById.has(presence.id))publishersById.set(presence.id,presence);
 const initiativeMap=new Map((await publicInitiativeLinks(result.activities.map(a=>a.id)).catch(()=>[])).map(p=>[p.id,p]));
 for(const entry of memories)for(const project of entry.projects)if(!initiativeMap.has(project.id))initiativeMap.set(project.id,{id:project.id,titulo:project.title});
 const aliases=await publicMediaSubjectIds(Array.from(publishersById.keys())).catch(()=>({} as Record<string,string>));
 const subjectId=(id:string)=>aliases[id]??id;
 const canonicalPublishers=new Map<string,PublicPublisher>();
 for(const p of publishersById.values()){const id=subjectId(p.id);if(!canonicalPublishers.has(id))canonicalPublishers.set(id,{...p,id});}
 const publishers=Array.from(canonicalPublishers.values());
 const media=await publicPortfolioMedia(publishers.map(item=>item.id)).catch(()=>({}));
 const {video,works,portraits}=portfolioHighlights(publishers,media);
 const associated=result.activities.filter(activity=>activityReferenceVisual(activity));
 const featured=(associated.length?associated:result.activities).slice(0,3),featuredIds=new Set(featured.map(activity=>activity.id));
 const remaining=result.activities.filter(activity=>!featuredIds.has(activity.id));
 const demonstrationGroup=result.activities.length>0&&result.activities.every(activity=>demonstrationMarker(activity.descricao));
 const publish=viewer.kind==='ready'?viewer.dashboard:'/login';
 return <div className={'home-feed '+styles.page}>
  <section className={styles.hero} data-vis-hero>
   <div>
    <p className={styles.eyebrow}>Beta experimental</p>
    <h1>Registre o que você sabe fazer. <em>Encontre o que precisa.</em></h1>
    <p className={styles.lead}>Conheça pessoas, aprenda, organize suas ideias, encontre oportunidades e descubra o que podemos realizar juntos.</p>
    <div className={styles.buttons}><a className={styles.button} href="#explorar">Explorar</a><Link className={styles.button+' '+styles.secondary} href={viewer.kind==='ready'?'/meu-espaco':'/login'}>{viewer.kind==='ready'?'Meu espaço':'Entrar'}</Link></div>
    {controlledAccess()&&<p className={styles.small}>Explore livremente. Nesta fase experimental, o cadastro é por convite.</p>}
    <p className={styles.small}>Feito de gente. Feito aqui.</p>
   </div>
   <PortfolioFeature highlight={video}/>
  </section>
  <HomeExploreAnchor className={styles.exploration}>
   <PortfolioWorks works={works} portraits={portraits}/>
   <section aria-labelledby="explorar-titulo"><h2 id="explorar-titulo">Conheça as possibilidades</h2><ul className={styles.routes}>
    <li><Link href="/encontros">Encontros ↗</Link></li><li><Link href="/atividades">Atividades ↗</Link></li><li><Link href="/biblioteca-acoes">Biblioteca ↗</Link></li>
   </ul><p className={styles.small}>Você não precisa criar uma conta para explorar os conteúdos públicos do DigItap.</p>
    <p className={styles.small}><a href="#atividades-publicas">Ver atividades publicadas</a> · <Link href={publish}>Quero publicar uma atividade</Link></p>
   </section>
  </HomeExploreAnchor>
  <section className={styles.section} id="atividades" aria-labelledby="atividades-publicas"><div className={styles.sectionhead}><div><p className={styles.eyebrow}>Experiências e referências</p><ActivityDiscoveryHeading/><p>Peças visuais vinculadas às atividades e seus registros originais. Uma ilustração não comprova realização.</p></div><Link href="/atividades">Todas as atividades ↗</Link></div>
   {result.unavailable?<div className={styles.noMedia} role="status"><h3>Uma pausa por aqui.</h3><p>Não foi possível carregar as atividades. Tente novamente em instantes.</p></div>:result.activities.length===0?<div className={styles.noMedia}><h3>O DigItap está esperando a primeira atividade</h3><p>Uma roda de conversa, uma oficina ou uma ação: cada realização pode começar de um jeito.</p><Link href={publish}>Quero criar uma atividade<span aria-hidden="true"> ↗</span></Link></div>:<>
    {demonstrationGroup&&<div className={styles.groupNotice}><h3>Cenário demonstrativo</h3><p>Os exemplos desta seção são fictícios e foram criados para demonstrar como o DigItap funciona.</p></div>}
    <ul className={styles.grid+' '+styles.activityGrid+' activity-grid'}>{featured.map(activity=><li key={activity.id}><ActivityCard activity={activity} portrait={portraits[subjectId(publicPublisher(activity).id)]} portraitSubjectId={subjectId(publicPublisher(activity).id)} demonstrationGroup={demonstrationGroup} visual={activityReferenceVisual(activity)}/></li>)}</ul>
    {remaining.length>0&&<details className={styles.more}><summary>Mais atividades publicadas ({remaining.length})</summary><ul>{remaining.map(activity=><li key={activity.id}>{demonstrationMarker(activity.descricao)&&<span className="demo-tag">Demonstração fictícia · </span>}<Link href={'/atividade/'+activity.id}>{activity.titulo}</Link> · <Link href={'/perfil/'+publicPublisher(activity).id}>{publicPublisher(activity).nome_publico}</Link></li>)}</ul></details>}
   </>}
  </section>
  <MemoryEditorial entries={memories}/>
  {publishers.length>0&&<section className={styles.trajectories} aria-labelledby="publicadores-titulo"><h2 id="publicadores-titulo">Trajetórias para conhecer</h2><ul>{publishers.map(publisher=><li key={publisher.id}><Link aria-label={'Ver perfil e portfólio de '+publisher.nome_publico+(isDemonstrationSubject(publisher.id)?' — Exemplo fictício':'')} href={'/perfil/'+publisher.id}><PresenceIdentity subjectId={publisher.id} name={publisher.nome_publico} portrait={portraits[publisher.id]}/><span>{publisher.nome_publico}{isDemonstrationSubject(publisher.id)&&<small className={styles.presenceDemo}>Exemplo fictício</small>}</span></Link></li>)}</ul></section>}
  {initiativeMap.size>0&&<section className={styles.trajectories} aria-labelledby="iniciativas-publicas"><h2 id="iniciativas-publicas">Iniciativas que conectam ações</h2><ul>{Array.from(initiativeMap.values()).map(project=><li key={project.id}><Link href={'/iniciativa/'+project.id}>{project.titulo}<span aria-hidden="true"> ↗</span></Link></li>)}</ul></section>}
  <aside className={styles.noMedia}><h2>Tem uma ideia que merece companhia?</h2><p>Conheça experiências, organize suas ideias e prepare a próxima ação.</p><Link className={styles.action} href={publish}>Vamos criar um encontro ↗</Link></aside>
 </div>;
}
