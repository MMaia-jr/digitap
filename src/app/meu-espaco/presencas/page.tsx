import Link from 'next/link';
import { redirect } from 'next/navigation';
import { editablePresences } from '../../../lib/queries/profiles.server';

const types = { pessoa_fisica: 'Pessoa física', coletivo_informal: 'Coletivo', organizacao: 'Organização' };

export default async function Presences() {
  let subjects;
  try {
    subjects = await editablePresences();
  } catch {
    return <section className="card"><h1>Minhas presenças</h1><p>Não foi possível consultar seus vínculos agora.</p></section>;
  }
  if (!subjects) redirect('/login');
  return <section className="workspace-panel">
    <Link href="/meu-espaco">Voltar ao meu espaço</Link>
    <h1>Minhas presenças</h1>
    {subjects.length ? <><p>Escolha o portfólio que deseja editar.</p><ul>{subjects.map(subject =>
      <li key={subject.id}><Link href={'/meu-espaco/presencas/' + subject.id}>{subject.name}</Link>
        {' · '}{types[subject.type as keyof typeof types]}{' · '}
        <Link href={'/meu-espaco/presencas/'+subject.id+'#memory-workspace'} aria-label={'Memórias e importação privada de '+subject.name}>Memórias e importação privada</Link></li>)}</ul></> :
      <p>Você ainda não tem um vínculo de edição ativo.</p>}
  </section>;
}
