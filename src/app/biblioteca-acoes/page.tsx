import Link from 'next/link';
import styles from '../../components/PublicDiscovery.module.css';
import {ActionLibrary} from '../../components/ActionLibrary';
import {MemoryCards} from '../../components/MemoryCards';
import {actionTemplates} from '../../lib/actions/catalog';
import {publicMemory} from '../../lib/memory/read.server';
export const dynamic='force-dynamic';
export default async function ActionLibraryPage({searchParams}:{searchParams:Promise<{busca?:string}>}){
 const {busca}=await searchParams;
 const {entries,unavailable}=await publicMemory.list({search:busca}).then(entries=>({entries,unavailable:false})).catch(()=>({entries:[],unavailable:true}));
 return <div className={styles.library}><nav className={styles.back} aria-label="Caminho da página"><Link href="/">DigItap</Link><span aria-hidden="true">/</span><span>Biblioteca</span></nav><section className="workspace-page" aria-labelledby="conhecimentos-publicos"><p className="eyebrow">Biblioteca · Acervo público</p><h1 id="conhecimentos-publicos">Conhecimentos e memórias</h1><p className={styles.lead}>Conheça experiências, produções e suas fontes. Uma memória documenta uma perspectiva; suas referências ajudam a compreender o contexto.</p><form role="search" className={styles.search} action="/biblioteca-acoes"><div><label htmlFor="memory-search">O que você quer compreender?</label><input id="memory-search" name="busca" defaultValue={busca} maxLength={160}/></div><button type="submit">Buscar conhecimentos</button></form>{unavailable?<p role="status" className={styles.notice}>Os conhecimentos não puderam ser carregados agora. Os roteiros abaixo continuam disponíveis.</p>:<MemoryCards entries={entries}/>}</section><ActionLibrary templates={actionTemplates}/></div>;
}
