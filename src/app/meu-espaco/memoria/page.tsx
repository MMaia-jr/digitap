import Link from 'next/link';
import {redirect} from 'next/navigation';
import {editablePresences} from '../../../lib/queries/profiles.server';

export const dynamic='force-dynamic';

export default async function MemoryHome(){
 const subjects=await editablePresences();
 if(!subjects)redirect('/login');
 if(subjects.length===1)redirect('/meu-espaco/memoria/'+subjects[0].id);
 return <section className="workspace-panel">
  <h1>Memória Viva</h1>
  {subjects.length?<><p>De quem você quer consultar as memórias?</p><ul className="dt-community-list">
   {subjects.map(subject=><li key={subject.id}><Link href={'/meu-espaco/memoria/'+subject.id}>{subject.name}</Link></li>)}
  </ul></>:<p>Você ainda não tem uma presença com acesso à Memória Viva.</p>}
 </section>;
}
