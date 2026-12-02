import Link from 'next/link';
import {authorRecords} from '../lib/activities/author-records.server';

export async function SubjectAuthorRecords({subjectId,privateView=false}:{subjectId:string;privateView?:boolean}) {
 const records=await authorRecords.bySubject(subjectId,privateView).catch(()=>null);
 if(!records?.length)return null;
 return <section className="portfolio-evidence-section" aria-labelledby="participacoes-autorais">
  <h2 id="participacoes-autorais">{privateView?'Meus relatos de participação':'Relatos de participação'}</h2>
  <p>Experiências próprias vinculadas às atividades compartilhadas.</p>
  <ul>{records.map(record=><li key={record.id}>
   <article><h3><Link prefetch={false} href={'/atividade/'+record.atividade_id+'#registros-autorais-titulo'}>{record.atividade_titulo}</Link></h3>
    <p>{record.publica?'Relato público':'Relato privado'}</p><p className="preserve-lines">{record.texto}</p>
    {privateView&&<Link prefetch={false} href={'/atividade/'+record.atividade_id+'#registros-autorais-titulo'}>Retomar meu relato</Link>}
   </article>
  </li>)}</ul>
 </section>;
}
