import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { E4Error, e4Service } from '../../../../../lib/capabilities/service.server';
import { ProjectNeedsWorkspace } from '../../../../../components/E4Workspaces';
import { inviteCollaborator } from '../../../collaboration-actions';
import { ActivityError } from '../../../../../lib/activities/domain';
import { publicActivities } from '../../../../../lib/queries/public.server';
import { cooperation } from '../../../../../lib/cooperation/service.server';

export const dynamic = 'force-dynamic';

export default async function NeedsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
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
    if ((loadError instanceof E4Error || loadError instanceof ActivityError) && loadError.status === 401) redirect('/login');
    if ((loadError instanceof E4Error || loadError instanceof ActivityError) && [403, 404].includes(loadError.status)) notFound();
    return (
      <section className="card">
        <h1>Necessidades indisponíveis</h1>
        <p>Não foi possível verificar o vínculo de gestão deste projeto.</p>
      </section>
    );
  }

  if (!result) notFound();
  const projectId = result.project.id;
  const query: Record<string, string | string[] | undefined> = await (searchParams ?? Promise.resolve({}));
  const selectableNeeds = result.needs.filter(need => need.projeto_id === projectId && need.estado === 'aberta' && need.visibilidade === 'visivel');
  const selectableInterests = interests.filter((item: Record<string, unknown>) => item.tipo === 'pessoa_fisica' && item.status === 'ativo' && item.projeto_id === projectId && selectableNeeds.some(need => need.id === item.necessidade_id));
  let activities: Awaited<ReturnType<typeof publicActivities.byPublisher>>;
  let context: Awaited<ReturnType<typeof cooperation.resolveContext>> | undefined;
  try {
    activities = await publicActivities.byPublisher(result.project.sujeito_id, projectId);
    if (Object.keys(query).length) {
      const keys = ['necessidade', 'manifestacao', 'atividade'];
      const unavailable = () => new ActivityError(404, 'Contexto indisponível.');
      if (Object.keys(query).length !== keys.length || Object.keys(query).some(key => !keys.includes(key)) || keys.some(key => typeof query[key] !== 'string' || !query[key])) throw unavailable();
      const need = selectableNeeds.find(item => item.id === query.necessidade);
      const interest = selectableInterests.find((item: Record<string, unknown>) => item.id === query.manifestacao && item.necessidade_id === need?.id);
      const activity = activities.find(item => item.id === query.atividade);
      if (!need || !interest || !activity) throw unavailable();
      context = await cooperation.resolveContext({activityId: activity.id, needId: need.id, interestId: String(interest.id), providerId: String(interest.sujeito_id), subjectId: result.project.sujeito_id});
      if (context.projectId !== projectId || context.subjectId !== result.project.sujeito_id || context.requester.id !== result.project.sujeito_id) throw unavailable();
    }
  } catch (error) {
    if (error instanceof ActivityError && error.status === 401) redirect('/login');
    if (error instanceof ActivityError && [403, 404].includes(error.status)) notFound();
    return <section className="card"><h1>Contexto indisponível</h1><p role="alert">Não foi possível consultar o contexto agora. Tente novamente.</p></section>;
  }

  return (
    <>
      <Link href={`/dashboard/projetos/${id}/colaboradores`}>← Gerenciar colaboradores</Link>
      <ProjectNeedsWorkspace project={result.project} needs={result.needs} interests={interests} />
      <section className="workspace-panel" aria-labelledby="consultar-contexto">
        <h2 id="consultar-contexto">Consultar contexto de cooperação</h2>
        <p>Escolha a necessidade, a manifestação e a atividade. A consulta verifica a situação atual e não registra uma associação histórica ou compromisso.</p>
        <p>As atividades listadas possuem uma publicação disponível. A elegibilidade e as permissões serão reconferidas ao consultar.</p>
        <form method="get" action={`/dashboard/projetos/${projectId}/necessidades`}>
          <div className="field"><label htmlFor="context-need">Necessidade para consultar</label><select id="context-need" name="necessidade" required defaultValue={context?.need.id ?? ''}><option value="">Selecione uma necessidade</option>{selectableNeeds.map(need => <option key={need.id} value={need.id}>{need.descricao}</option>)}</select></div>
          <div className="field"><label htmlFor="context-interest">Manifestação interessada</label><select id="context-interest" name="manifestacao" required defaultValue={context?.interest.id ?? ''}><option value="">Selecione uma manifestação</option>{selectableInterests.map((item: Record<string, unknown>) => <option key={String(item.id)} value={String(item.id)}>{String(item.nome_publico)} — {String(item.necessidade_descricao)}</option>)}</select></div>
          <div className="field"><label htmlFor="context-activity">Atividade do projeto</label><select id="context-activity" name="atividade" required defaultValue={context?.activity.id ?? ''}><option value="">Selecione uma atividade</option>{activities.map(activity => <option key={activity.id} value={activity.id}>{activity.titulo}</option>)}</select></div>
          <button type="submit" disabled={!selectableNeeds.length || !selectableInterests.length || !activities.length}>Consultar contexto</button>
        </form>
        {(!selectableNeeds.length || !selectableInterests.length || !activities.length) && <p>A consulta precisa de uma necessidade aberta e visível, uma manifestação ativa e uma atividade do projeto com publicação disponível.</p>}
      </section>
      {context && <section className="workspace-panel" aria-labelledby="contexto-consultado">
        <h2 id="contexto-consultado">Contexto consultado</h2>
        <p role="status">Contexto consultado — nenhum acordo registrado por esta ação.</p>
        <dl>
          <dt>Projeto</dt><dd>{result.project.titulo}</dd>
          <dt>Necessidade</dt><dd><p>{context.need.description}</p><p>Aberta · Visível</p></dd>
          <dt>Solicitante</dt><dd><p>{context.requester.name}</p><p>Presença ativa</p></dd>
          <dt>Interessado</dt><dd><p>{context.interested.name}</p><p>{context.interested.state === 'ativo' ? 'Presença ativa' : 'Presença pendente'}</p></dd>
          <dt>Manifestação</dt><dd>Ativa</dd>
          <dt>Colaboração no projeto</dt><dd>Colaboração ativa</dd>
          <dt>Atividade</dt><dd><p>{context.activity.title}</p><p>Publicada · Versão {context.activity.version} · {({programada: 'Programada', adiada: 'Adiada', realizada: 'Realizada'} as Record<string, string>)[context.activity.schedule]}</p></dd>
        </dl>
      </section>}
      {interests
        .filter((item: Record<string, unknown>) => item.tipo === 'pessoa_fisica' && item.status === 'ativo' && item.projeto_id === projectId)
        .map((item: Record<string, unknown>) => (
          <form key={String(item.id)} action={inviteCollaborator}>
            <p>Necessidade: {String(item.necessidade_descricao)}</p>
            <input type="hidden" name="projeto_id" value={id} />
            <input type="hidden" name="pessoa_id" value={String(item.sujeito_id)} />
            <input type="hidden" name="papel" value="colaborador" />
            <button type="submit">Convidar {String(item.nome_publico)} pelo fluxo existente</button>
          </form>
        ))}
    </>
  );
}
