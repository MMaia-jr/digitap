import Link from 'next/link';
import type {TerritorialRelation} from '../lib/territory/relations';
import {recordedAt} from '../lib/territory/demo';

const date = (iso:string) => iso.split('-').reverse().join('/');

export function TerritorialRelations({items,activityId}:{items:TerritorialRelation[];activityId?:string}) {
 if(!items.length)return null;
 return <section id="relacoes-territoriais" className="record-section territory-relations" aria-labelledby="relacoes-territoriais-titulo">
  <h2 id="relacoes-territoriais-titulo">Relações no território</h2>
  <p>Demonstração fictícia registrada em <time dateTime={recordedAt}>{date(recordedAt)}</time>. Cada relato conserva sua autoria. Os estados de entrega e pagamento são declarações do exercício.</p>
  <ul className="territory-relations-list">{items.map(item=><li key={item.id}><article>
   <h3>{activityId===item.id?item.title:<Link prefetch={false} href={'/atividade/'+item.id+'#relacoes-territoriais'}>{item.title}</Link>}</h3>
   <p>{item.category} · <strong>{item.state}</strong></p>
   <p>Período do exercício <time dateTime={item.from}>{date(item.from)}</time>{item.from!==item.until&&<> a <time dateTime={item.until}>{date(item.until)}</time></>}</p>
   {item.participants.length>0&&<ul aria-label="Papéis na relação">{item.participants.map(participant=>
    <li key={participant.id}>{participant.role} · <Link prefetch={false} href={'/perfil/'+participant.id+'#relacoes-territoriais'}>{participant.name}</Link></li>)}</ul>}
   {activityId&&item.links.map(link=><p key={link.id}>{link.label} · <Link prefetch={false} href={'/atividade/'+link.id+'#relacoes-territoriais'}>{link.title}</Link></p>)}
   {activityId&&item.forum&&<p><Link prefetch={false} href={'/atividade/'+item.forum}>Consultar a avaliação S13 do Fórum</Link></p>}
   {activityId&&item.learning&&<p><Link href="/biblioteca-acoes#acao-v1-organizacao-coletiva">Abrir o roteiro de organização coletiva</Link></p>}
  </article></li>)}</ul>
 </section>;
}
