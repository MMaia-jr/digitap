import {TerritoryAscii} from '../components/TerritoryAscii';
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
 return <div className={'home-feed '+styles.page} data-home-terminal>
  <section id="territorio-digital" className={styles.hero} data-vis-hero data-brand-territory aria-labelledby="home-title">
   <div className={styles.intro}>
    <p className={styles.eyebrow}>DigItap / Beta experimental</p>
    <p className={styles.signature}>Do território para o mundo</p>
    <h1 id="home-title">Conhecimento em ação. <em>Memória para continuar.</em></h1>
    <p className={styles.lead}>Um espaço para organizar conhecimentos, aproximar capacidades e dar continuidade ao que você quer realizar.</p>
   </div>
    <div className={styles.buttons+' '+styles.intentions} data-home-intents role="group" aria-label="Ações principais">
     <div className={styles.intention}><a className={styles.button} href="#explorar" aria-describedby="intencao-explorar" aria-label="Explorar">Explorar</a><p id="intencao-explorar">Conheça possibilidades públicas, sem entrar.</p></div>
     <div className={styles.intention}><Link className={styles.button+' '+styles.secondary} href="/meu-espaco" aria-describedby="intencao-continuar" aria-label="Continuar meu trabalho">Continuar meu trabalho</Link><p id="intencao-continuar">{viewer.kind==='ready'?'Acesse seu espaço para retomar o trabalho disponível ao seu perfil.':'Seu espaço exige login. Após entrar, escolha este caminho novamente para retomar seu trabalho.'}</p></div>
     <div className={styles.intention}><a className={styles.button+' '+styles.secondary} href="#contribuir" aria-describedby="intencao-contribuir" aria-label="Contribuir">Contribuir</a><p id="intencao-contribuir">Escolha como participar e veja as condições de acesso.</p></div>
    </div>
   <TerritoryAscii variant="hero"/>
   <div className={styles.guidance} data-home-guidance>
    {viewer.kind==='unavailable'&&<p className={styles.small} role="status">Não foi possível verificar sua sessão. A retomada e as contribuições privadas não estão confirmadas; a exploração pública continua disponível.</p>}
    {controlledAccess()&&<p className={styles.small}>Explore livremente. Nesta fase experimental, o cadastro é por convite.</p>}
    <p className={styles.small}>Feito de gente. Feito aqui.</p>
    <details className={styles.onboarding} data-home-onboarding>
     <summary>Como começar</summary>
     <ol><li>Explore conhecimentos e possibilidades públicas.</li><li>Entre para organizar seu trabalho e escolher uma próxima ação.</li><li>Registre o que realizou e retome o aprendizado depois.</li></ol>
     <p>Você decide o que preservar e compartilhar. Esta introdução é opcional e não cria registros.</p>
    </details>
    <div className={styles.chegada} data-home-chegada>
      <p className={styles.eyebrow}>Chegada</p>
      <h2>O que você gostaria de realizar?</h2>
      <p>Comece por um caminho. Você pode apenas conhecer; nada é registrado sem você.</p>
      <ul className={styles.chegadaLinks}>
        <li><Link href="/cartao-vivo">Conhecer o DigItap</Link></li>
        <li><Link href="/encontros">Pedir ajuda</Link></li>
        <li><Link href="/biblioteca-acoes">Encontrar um caminho</Link></li>
      </ul>
      <p className={styles.small}>
        <strong>Realização atual:</strong>{' '}
        <Link href="/cuidar-de-nos">Cuidar de Nós — melhorar a chegada e a experiência das pessoas no DigItap</Link>.
        É uma realização local de desenvolvimento, não atividade pública registrada.
      </p>
      <p className={styles.small}>
        “Quero ajudar” e “Tenho uma ideia” estão em Contribuir abaixo. <strong>Realização local de desenvolvimento:</strong>
        “Cuidar de Nós — estamos melhorando a chegada de novas pessoas ao DigItap.” Não registra
        atividade, presença ou progresso; a página detalha a entrega e o que ainda precisa ser decidido.
      </p>
    </div>
   </div>
  </section>
  <section id="contribuir" tabIndex={-1} className={styles.contribution} aria-labelledby="contribuir-titulo">
   <h2 id="contribuir-titulo">Como você quer contribuir?</h2>
   <p>Você escolhe o que oferecer ou realizar. Consultar estes caminhos não cria registros, publica conteúdo nem envia informações para IA.</p>
   <details><summary>Escolher uma contribuição</summary>
    {viewer.kind==='visitor'&&<p>Para registrar contribuições privadas, entre na sua conta. O login comum retorna à página inicial; depois, escolha Contribuir novamente. <Link href="/login">Entrar para contribuir</Link></p>}
    {viewer.kind==='unavailable'&&<p>As opções privadas dependem de uma sessão verificada. <Link href="/meu-espaco">Verificar meu acesso</Link></p>}
    <ul className={styles.contributionChoices}>
     <li><h3>{viewer.kind==='ready'?<Link href="/meu-espaco/capacidades">Apresentar capacidades</Link>:'Apresentar capacidades'}</h3><p>Declare o que sabe ou pode oferecer. O registro começa privado; a apresentação pública exige escolha própria.</p></li>
     <li><h3>{viewer.kind==='ready'?<Link href="/meu-espaco/ideia">Organizar uma ideia</Link>:'Organizar uma ideia'}</h3><p>Prepare ou retome um rascunho privado. Você pode seguir manualmente, sem conversar com IA.</p></li>
     <li><h3><Link href="/encontros">Conhecer necessidades públicas</Link></h3><p>Consulte pedidos publicados sem entrar. Manifestar interesse exige identificação e confirmação no fluxo existente.</p></li>
     <li><h3>{viewer.kind==='ready'?<Link href={viewer.dashboard==='/dashboard/pessoa-fisica'?'/dashboard/pessoa-fisica/nova':viewer.dashboard==='/dashboard'?'/dashboard/nova-atividade':'/meu-espaco'}>Preparar uma atividade</Link>:'Preparar uma atividade'}</h3><p>Organize uma ação no espaço correspondente ao seu perfil e autorizações. Pode ser necessário completar o cadastro. Abrir o caminho não cria nem publica uma atividade.</p></li>
    </ul>
   </details>
  </section>
  <HomeExploreAnchor className={styles.exploration}>
   <section aria-labelledby="explorar-titulo"><h2 id="explorar-titulo">Conheça as possibilidades</h2><ul className={styles.routes}>
    <li><Link href="/encontros">Encontros ↗</Link></li><li><Link href="/atividades">Atividades ↗</Link></li><li><Link href="/biblioteca-acoes">Biblioteca ↗</Link></li>
   </ul><p className={styles.small}>Você não precisa criar uma conta para explorar os conteúdos públicos do DigItap.</p>
    <p className={styles.small}><a href="#atividades-publicas">Ver atividades publicadas</a> · <Link href={publish}>Quero publicar uma atividade</Link></p>
   </section>
   <div className={styles.discoveryMedia} data-home-media><PortfolioFeature highlight={video}/><PortfolioWorks works={works} portraits={portraits}/></div>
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
