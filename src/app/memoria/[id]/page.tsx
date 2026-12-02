import Link from 'next/link';
import {cache} from 'react';
import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import {publicMemory} from '../../../lib/memory/read.server';
import {MemoryCards} from '../../../components/MemoryCards';
import {SharePublicLink} from '../../../components/SharePublicLink';
import {ActivityError} from '../../../lib/activities/domain';
import {publicSiteOrigin} from '../../../lib/public-site';
export const dynamic='force-dynamic';
const read=cache((id:string)=>publicMemory.get(id));
type Props={params:Promise<{id:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
 try{const r=await read((await params).id),url=publicSiteOrigin()+'/memoria/'+r.id;return {title:r.title,description:r.text.replace(/\s+/g,' ').slice(0,180),alternates:{canonical:url},openGraph:{title:r.title,description:r.text.replace(/\s+/g,' ').slice(0,180),url,images:['/opengraph-image']}};}
 catch{return {title:'Memória · DigItap'};}
}
export default async function Page({params}:Props){
 let record;try{record=await read((await params).id);}catch(error){if(error instanceof ActivityError&&error.status===404)notFound();throw error;}
 return <section className="workspace-page"><Link href="/biblioteca-acoes#conhecimentos-publicos">Voltar aos conhecimentos</Link><h1>{record.title}</h1><SharePublicLink title={record.title} description={record.text.slice(0,180)}/><p><Link href={'/perfil/'+record.subjectId}>Conhecer a trajetória de {record.publisherName}</Link></p><MemoryCards entries={[record]} expanded/><p>Encontrou uma lacuna? A curadoria pode complementar ou corrigir o registro preservando suas versões. Uma referência não atribui participação, cargo ou parceria a terceiros.</p></section>;
}
