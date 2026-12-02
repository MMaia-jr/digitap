import {isDemonstrationSubject} from '../../../lib/territory/demonstration';
import {relationSources} from '../../../lib/territory/relations';
import Link from 'next/link';
import {MemoryCards} from '../../../components/MemoryCards';
import {notFound} from 'next/navigation';
import {cache} from 'react';
import type {Metadata} from 'next';
import {publicInitiative} from '../../../lib/queries/initiatives.server';
import {ActivityError} from '../../../lib/activities/domain';
import {ActivityCard} from '../../../components/ActivityCard';
import {SharePublicLink} from '../../../components/SharePublicLink';
import {publicSiteOrigin} from '../../../lib/public-site';
const read=cache(publicInitiative);
export const dynamic='force-dynamic';
type Props={params:Promise<{id:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
 try{
  const {project}=await read((await params).id),url=publicSiteOrigin()+'/iniciativa/'+project.id;
  return {title:project.titulo,description:project.descricao.slice(0,180),alternates:{canonical:url},openGraph:{title:project.titulo,description:project.descricao.slice(0,180),url,images:['/opengraph-image']}};
 }catch{return {title:'Iniciativa · DigItap'};}
}
export default async function Initiative({params}:Props){
 let data;
 try{data=await read((await params).id)}catch(error){
  if(error instanceof ActivityError&&error.status===404)notFound();
  throw error;
 }
 const {project,subject,needs,memories=[]}=data;
const territorial=relationSources({projectId:project.id}).length>0;
 const TerritorialRelationsSection=territorial?(await import('../../../components/TerritorialRelations.server')).TerritorialRelationsSection:null;
  return <section className="workspace-page">
  <Link href="/">Voltar à Praça</Link>
  {isDemonstrationSubject(subject.id)&&<p className="hint">Iniciativa demonstrativa · participantes e relações sintéticos. Uma referência histórica não torna seus participantes usuários deste exercício.</p>}
  <h1>{project.titulo}</h1><p className="preserve-lines">{project.descricao}</p>
  <SharePublicLink title={project.titulo} description={project.descricao}/>
  <p><Link href={'/perfil/'+subject.id}>{subject.tipo==='pessoa_fisica'?'Conhecer quem mantém este acervo':'Conhecer quem conduz'}</Link> · {subject.nome_publico}</p>
  {memories.length>0&&<section aria-labelledby="initiative-memory"><h2 id="initiative-memory">Histórias, conhecimentos e aprendizagens</h2><p>Curadoria de {subject.nome_publico}. Reunir estas referências não constitui mandato para representar seus participantes.</p><MemoryCards entries={memories}/></section>}
  {TerritorialRelationsSection&&<TerritorialRelationsSection context={{projectId:project.id}}/>}
  <section aria-labelledby="initiative-activities"><h2 id="initiative-activities">Atividades desta iniciativa</h2>
   <ul className="activity-grid">{project.activities.map(activity=><li key={activity.id}><ActivityCard activity={activity}/></li>)}</ul>
  </section>
  <section aria-labelledby="initiative-needs"><h2 id="initiative-needs">Onde contribuir</h2>
   {needs.length?<ul>{needs.map(need=><li key={need.id}><h3>{need.descricao}</h3><p>{need.condicoes}</p></li>)}</ul>:<p>As necessidades públicas aparecerão aqui quando forem declaradas.</p>}
   <Link href="/encontros">Encontrar capacidades e possibilidades de colaboração</Link>
  </section>
  <p><Link href="/biblioteca-acoes#acao-v1-organizacao-coletiva">Explorar roteiros de organização coletiva</Link></p>
 </section>;
}
