import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getViewer } from '../../../components/Viewer.server';
import { CapabilitiesWorkspace } from '../../../components/E4Workspaces';
import { e4Service, E4Error } from '../../../lib/capabilities/service.server';

export const dynamic = 'force-dynamic';

export default async function CapabilitiesPage({searchParams}: {searchParams?:Promise<Record<string,string|string[]|undefined>>}) {
  const viewer = await getViewer();

  if (viewer.kind === 'visitor') redirect('/login');
  if (viewer.kind === 'unavailable') {
    return (
      <section className="card">
        <h1>Serviço indisponível</h1>
        <p>Não foi possível verificar sua autorização agora.</p>
      </section>
    );
  }
  if (viewer.dashboard === '/meu-espaco' && viewer.name === 'Minha conta') {
    return (
      <section className="card">
        <h1>Complete seu perfil primeiro</h1>
        <Link href="/cadastro/pessoa-fisica/completar">Concluir perfil pessoal</Link>
      </section>
    );
  }

  let subjects: Awaited<ReturnType<typeof e4Service.subjects>> = [];
  let initialCapabilities: Awaited<ReturnType<typeof e4Service.listCapabilities>> = [];
  let unavailable = false;
  let selectedSubject: string|undefined;
  let source: Awaited<ReturnType<typeof e4Service.realizationOrigin>>|undefined;
  const params=await searchParams;

  try {
    subjects = await e4Service.subjects();
    selectedSubject=subjects.find(subject=>subject.id===params?.presenca)?.id??subjects[0]?.id;
    initialCapabilities = selectedSubject ? await e4Service.listCapabilities(selectedSubject) : [];
    if(selectedSubject&&params?.presenca===selectedSubject&&params.atividade&&typeof params.registro==='string'){
      source=await e4Service.realizationOrigin(selectedSubject,{activityId:params.atividade,sequence:Number(params.registro)})
        .catch(error=>{if(error instanceof E4Error&&error.status===404)return undefined;throw error;});
    }
  } catch {
    unavailable = true;
  }

  if (unavailable) {
    return (
      <section className="card">
        <h1>Não foi possível abrir Minhas capacidades</h1>
        <p>Entre novamente ou tente em instantes.</p>
      </section>
    );
  }

  return <CapabilitiesWorkspace key={selectedSubject+':'+(source?.origin.sequence??'')} subjects={subjects} initialCapabilities={initialCapabilities} initialSubject={selectedSubject} memorySource={source} />;
}
