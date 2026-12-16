import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { E4Error, e4Service } from '../../../../../lib/capabilities/service.server';
import { ProjectNeedsWorkspace } from '../../../../../components/E4Workspaces';
import { publicActivities } from '../../../../../lib/queries/public.server';
import { inviteCollaborator } from '../../../collaboration-actions';

export const dynamic = 'force-dynamic';

export default async function NeedsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  type ProjectNeeds = Awaited<ReturnType<typeof e4Service.listProjectNeeds>>;

  let result: ProjectNeeds | null = null;
  let interests: Awaited<ReturnType<typeof e4Service.projectInterests>> = [];
  let loadError: unknown;

  try {
    result = await e4Service.listProjectNeeds(id);
    interests = await e4Service.projectInterests(id);
  } catch (error) {
    loadError = error;
  }

  if (loadError) {
    if (loadError instanceof E4Error && loadError.status === 401) redirect('/login');
    if (loadError instanceof E4Error && [403, 404].includes(loadError.status)) notFound();
    return (
      <section className="card">
        <h1>Necessidades indisponíveis</h1>
        <p>Não foi possível verificar o vínculo de gestão deste projeto.</p>
      </section>
    );
  }

  if (!result) notFound();

  // Revalidate again through resolveContext before any negotiation mutation.
  let published: Awaited<ReturnType<typeof publicActivities.byPublisher>> = [];
  let publicationUnavailable = false;
  try { published = await publicActivities.byPublisher(result.project.sujeito_id, id); }
  catch { publicationUnavailable = true; }

  return (
    <>
      <Link href={`/dashboard/projetos/${id}/colaboradores`}>← Gerenciar colaboradores</Link>
      <ProjectNeedsWorkspace project={result.project} needs={result.needs} interests={interests} />
      <section className="workspace-panel" aria-label="Preparar cooperação">
        <h2>Da necessidade à cooperação</h2>
        <p>Revisar o contexto não inicia negociação nem registra aceite. O início exige atividade publicada e colaboração ativa; um interesse sozinho não concede esse vínculo.</p>
        {publicationUnavailable && <p role="status">Não foi possível verificar as atividades publicadas. A gestão privada permanece disponível.</p>}
        {interests.filter((item: Record<string, unknown>) =>
          item.status === 'ativo' && item.tipo === 'pessoa_fisica' &&
          item.sujeito_id !== result.project.sujeito_id &&
          result.needs.some(need => need.id === item.necessidade_id && need.estado === 'aberta' && need.visibilidade === 'visivel')
        ).map((item: Record<string, unknown>) => <details key={String(item.id)}>
          <summary>Revisar cooperação com {String(item.nome_publico)}</summary>
          <p>{result.needs.find(need => need.id === item.necessidade_id)?.descricao}</p>
          <ul>{published.filter(activity => activity.estado_programacao !== 'cancelada').map(activity =>
            <li key={activity.id}><Link prefetch={false} href={'/atividade/' + activity.id + '/cooperacao?' + new URLSearchParams({
              need: String(item.necessidade_id), interest: String(item.id),
              provider: String(item.sujeito_id), subject: result.project.sujeito_id,
            }).toString()}>Revisar cooperação em {activity.titulo}</Link></li>
          )}</ul>
          {!published.length && <p>Nenhuma atividade publicada disponível para este projeto.</p>}
        </details>)}
      </section>
      {interests
        .filter((item: Record<string, unknown>) => item.tipo === 'pessoa_fisica')
        .map((item: Record<string, unknown>) => (
          <form key={String(item.id)} action={inviteCollaborator}>
            <input type="hidden" name="projeto_id" value={id} />
            <input type="hidden" name="pessoa_id" value={String(item.sujeito_id)} />
            <input type="hidden" name="papel" value="colaborador" />
            <button type="submit">Convidar {String(item.nome_publico)} pelo fluxo existente</button>
          </form>
        ))}
    </>
  );
}
