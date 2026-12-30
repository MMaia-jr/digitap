import { publicationStep } from '../../../../lib/cuidar-de-nos/retomada';
import { ActivityError } from '../../../../lib/activities/domain';
import { activities } from '../../../../lib/activities/service.server';
import { privateHeaders } from '../../../../lib/auth/http.server';
import { activityResumeScope } from '../../../../lib/discussions/coop-browser-admission.server';
import { createProjectDiscussion, discussionEnabled } from '../../../../lib/discussions/service.server';
import { profileUser } from '../../../../lib/queries/profiles.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const reply = (value: unknown, status: number) => Response.json(value, { status, headers: privateHeaders });

export async function GET() {
  try {
    const user = await profileUser();
    if (!user?.id || !user.email_confirmed_at) return reply({ message: 'Entre para consultar a atividade.' }, 401);
    const scope = activityResumeScope();
    const beta = process.env.VERCEL_PROJECT_ID === 'prj_4VYoWBzr1DrF52gD67qTxzL1Lcma'
      && process.env.APP_ORIGIN === 'https://beta-homolog.digitap.com.br'
      && process.env.DIGITAP_BETA_PERIMETER === 'closed';
    if (!beta || !discussionEnabled() || !scope || scope.ownerId !== user.id) {
      return reply({ message: 'Fio da atividade indisponível.' }, 404);
    }
    const activity = await activities.get(scope.activityId);
    if (activity.projeto_id !== scope.projectId) return reply({ message: 'Fio da atividade indisponível.' }, 404);
    const discussion = createProjectDiscussion({ groupId: scope.groupId });
    const thread = await discussion.read(scope.projectId, undefined, undefined, scope.activityId);
    const decision = await discussion.latestOwnActivityDecision(scope.projectId, scope.activityId);
    return reply({
      publication: publicationStep(activity),
      activity: { id: activity.id, title: activity.titulo, state: activity.estado_editorial,
        version: activity.versao_submetida, projectId: scope.projectId },
      entries: thread.entries.map(entry => ({ id: entry.id, order: entry.ordem, kind: entry.tipo,
        text: entry.texto, author: entry.autor, createdAt: entry.criado_em,
        activityId: entry.atividade_id, participant: entry.participant ?? null })),
      older: thread.older,
      decision: decision ? { id: decision.id, order: decision.ordem, text: decision.texto,
        author: decision.autor, createdAt: decision.criado_em, activityId: decision.atividade_id } : null,
      conversation: '/dashboard/projetos/' + scope.projectId + '/conversa?grupo=' + scope.groupId
        + '&atividade=' + scope.activityId,
    }, 200);
  } catch (error) {
    if (error instanceof ActivityError) return reply({ message: error.message }, error.status);
    return reply({ message: 'Fio da atividade indisponível.' }, 503);
  }
}
