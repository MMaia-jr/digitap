import Link from 'next/link';
import type {PublicActivity,PublicPublisher} from '../lib/activities/publication';
import type {MemoryView} from '../lib/memory/read.server';
import {mediaPath,type ProfileMedia} from '../lib/portfolio-media/model';
import {isDemonstrationSubject} from '../lib/territory/demonstration';
import {MediaImage} from './PortfolioMedia';
import {PresenceIdentity} from './PresenceIdentity';
import styles from './HomeMultimedia.module.css';

export type PortfolioHighlight={publisher:PublicPublisher;item:ProfileMedia};
export function portfolioHighlights(publishers:PublicPublisher[],media:Record<string,ProfileMedia[]>){
 const visible=(id:string)=>(media[id]??[]).filter(item=>item.publica&&item.pronta);
 const video=publishers.flatMap(publisher=>visible(publisher.id).filter(item=>item.tipo==='video').map(item=>({publisher,item})))[0];
 const works=publishers.flatMap(publisher=>{const item=visible(publisher.id).find(item=>item.tipo==='galeria');return item?[{publisher,item}]:[];});
 const portraits=Object.fromEntries(publishers.flatMap(publisher=>{const item=visible(publisher.id).find(item=>item.tipo==='retrato');return item?[[publisher.id,item] as const]:[];}));
 return {video,works,portraits};
}
export function PortfolioFeature({highlight}:{highlight?:PortfolioHighlight}){
 if(!highlight)return <aside className={styles.feature+' '+styles.featureEmpty}><p className={styles.eyebrow}>Expressão e trajetória</p><h2>O que você gostaria de compartilhar?</h2><p>Seu portfólio pode reunir imagens e vídeos próprios ou autorizados. Explore as trajetórias e descubra outras possibilidades.</p><Link className={styles.action} href="#trabalhos">Conhecer trajetórias <span aria-hidden="true">↓</span></Link></aside>;
 const {publisher,item}=highlight;
 return <article className={styles.feature}><video controls playsInline preload="metadata" src={mediaPath(publisher.id,item.id)} aria-label={'Vídeo do portfólio de '+publisher.nome_publico} aria-describedby={'home-video-'+item.id}/><div className={styles.content}><p className={styles.eyebrow}>Portfólio em vídeo{isDemonstrationSubject(publisher.id)&&' · Demonstração fictícia'}</p><h2>{publisher.nome_publico}</h2><p id={'home-video-'+item.id}>{item.descricao}</p><Link className={styles.action} href={'/perfil/'+publisher.id}>Conhecer portfólio <span aria-hidden="true">↗</span></Link></div></article>;
}
export function PortfolioWorks({works,portraits}:{works:PortfolioHighlight[];portraits:Record<string,ProfileMedia>}){
 const allDemo=works.length>0&&works.every(({publisher})=>isDemonstrationSubject(publisher.id));
 return <section id="trabalhos" className={styles.section} aria-labelledby="trabalhos-titulo"><div className={styles.sectionhead}><div><p className={styles.eyebrow}>Pessoas e organizações</p><h2 id="trabalhos-titulo">Conheça o que já foi criado</h2><p>Imagens dos portfólios, com suas descrições e trajetórias de origem.</p></div><Link href="/encontros">Explorar Encontros ↗</Link></div>
  {allDemo&&<p className={styles.groupNotice}>Cenário demonstrativo · Os trabalhos desta seção são ilustrações fictícias, não fotografias ou provas de realização.</p>}
  {works.length?<ul className={styles.grid}>{works.slice(0,6).map(({publisher,item})=><li key={publisher.id}><article className={styles.work}><div className={styles.workVisual}><MediaImage subjectId={publisher.id} item={item}/></div><div className={styles.content}><p className={styles.demo}>Galeria de portfólio{!allDemo&&isDemonstrationSubject(publisher.id)&&' · Demonstração fictícia'}</p><h3><PresenceIdentity subjectId={publisher.id} name={publisher.nome_publico} portrait={portraits[publisher.id]}/>{publisher.nome_publico}</h3><p>{item.descricao}</p><Link className={styles.action} href={'/perfil/'+publisher.id}>Conhecer portfólio <span aria-hidden="true">↗</span></Link></div></article></li>)}</ul>:<div className={styles.noMedia}><p>As imagens públicas dos portfólios aparecerão aqui quando forem compartilhadas por presenças elegíveis.</p><Link href="/encontros">Conhecer pessoas, capacidades e necessidades ↗</Link></div>}
 </section>;
}
// Only existing public illustration files with an explicit snapshot reference are embedded.
// No inferred relationship from an owner's gallery; other references remain in the activity detail.
const illustrations=new Set(['/territorio-demo/pecas.webp','/territorio-demo/divulgacao.webp','/forum-demo/chamada.svg']);
const origins=new Set(['https://digitap-beta-fechado-20261116.vercel.app','https://digitap.com.br','https://www.digitap.com.br']);
export function activityReferenceVisual(activity:PublicActivity){
 if(!activity.referencia_oficial)return undefined;
 try{const url=new URL(activity.referencia_oficial);if(!origins.has(url.origin)||url.username||url.password||url.search||url.hash||!illustrations.has(url.pathname))return undefined;
  return {src:url.pathname,source:activity.referencia_oficial,description:'Referência visual vinculada à atividade '+activity.titulo+'. Ilustração ou peça de divulgação; não é comprovação de realização.'};
 }catch{return undefined;}
}
export function MemoryEditorial({entries}:{entries:MemoryView[]}){
 const visible=entries.filter(entry=>entry.public),entry=visible[0];
 return <section className={styles.editorial} id="conhecimentos" aria-labelledby="conhecimentos-titulo"><div><p className={styles.eyebrow}>Memória Viva</p><h2 id="conhecimentos-titulo">Conhecimentos e memórias</h2><p>{visible.length?`${visible.length} ${visible.length===1?'memória pública':'memórias públicas'} com referências e contextos.`:'Experiências e conhecimentos podem ser preservados com suas fontes.'} Conheça os registros e as trajetórias que os contextualizam.</p><Link className={styles.button} href="/biblioteca-acoes">Explorar Biblioteca ↗</Link></div>
  {entry?<article className={styles.editorialArticle}><p className={styles.eyebrow}>{isDemonstrationSubject(entry.subjectId)?'Demonstração fictícia · ':''}{entry.qualification}</p><h3><Link href={'/memoria/'+entry.id}>{entry.title}</Link></h3><p>{entry.text.length>220?entry.text.slice(0,220).replace(/\s+\S*$/,'')+'…':entry.text}</p><p className={styles.memorySource}>Curadoria: {entry.publisherName} · versão {entry.version}</p>{entry.sources[0]&&<p className={styles.memorySource}>Fonte: {entry.sources[0].author}. <cite>{entry.sources[0].title}</cite>.</p>}<Link className={styles.action} href={'/memoria/'+entry.id}>Ler memória e fontes <span aria-hidden="true">↗</span></Link></article>:<div className={styles.editorialArticle}><h3>Uma experiência pode continuar gerando conhecimento.</h3><p>Os registros públicos aparecerão conforme forem autorizados. O acervo mantém autoria, contexto e limites.</p></div>}
 </section>;
}
