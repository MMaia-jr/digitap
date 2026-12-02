import Link from 'next/link';
import type {MemoryView} from '../lib/memory/read.server';
const kinds={experiencia:'Experiência',producao:'Produção',conhecimento:'Conhecimento',memoria:'Memória pessoal',decisao_historica:'Decisão histórica documentada'};
export function MemoryCards({entries,expanded=false}:{entries:MemoryView[];expanded?:boolean}){
 const visible=entries.filter(entry=>entry.public);
 if(!visible.length)return <p>As memórias autorizadas aparecerão aqui conforme forem reunidas e compartilhadas.</p>;
 return <ul className="activity-list">{visible.map(entry=><li key={entry.id}><article className="workspace-panel">
  <p className="eyebrow">{kinds[entry.kind]} · {entry.qualification}</p>
  <h3><Link href={'/memoria/'+entry.id}>{entry.title}</Link></h3>
  <p>{entry.start??'Data em reconstrução'}{entry.end&&entry.end!==entry.start?' a '+entry.end:''} · {entry.precision}</p>
  <p className="hint">Curadoria: {entry.publisherName} · versão {entry.version} · registro em {new Date(entry.createdAt).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})}</p>
  <details open={expanded}><summary>Ler experiência, autoria e fontes</summary>
   <p className="preserve-lines">{entry.text}</p>
   {entry.limits&&<p className="hint">Contexto e limites: {entry.limits}</p>}
   <h4>Fontes e autoria original</h4><ol>{entry.sources.map((source,index)=><li key={index}>
    {source.author}. <cite>{source.url?<a href={source.url} target="_blank" rel="noreferrer noopener">{source.title}</a>:source.title}</cite>.
    {source.date&&<> {source.date}.</>}{source.pages&&<> Páginas {source.pages}.</>} {source.nature}.
    <p className="hint">{source.license??'Licença de reprodução não identificada; a referência não autoriza copiar o original.'}</p>
   </li>)}</ol>
   <p className="hint">Autoria da obra, declaração pessoal e curadoria são atribuições diferentes. A referência não constitui verificação independente.</p>
  </details>
  {entry.projects.length>0&&<p>Também nestas trajetórias: {entry.projects.map((project,index)=><span key={project.id}>{index>0?' · ':''}<Link href={'/iniciativa/'+project.id}>{project.title}</Link></span>)}</p>}
  {!expanded&&<p><Link href={'/memoria/'+entry.id}>Ler memória e fontes</Link></p>}
 </article></li>)}</ul>;
}
