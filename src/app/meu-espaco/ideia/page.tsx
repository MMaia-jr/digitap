import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getViewer } from '../../../components/Viewer.server';
import { IdeasWorkspace } from '../../../components/IdeasWorkspace';
import { userClient } from '../../../lib/supabase/server';
import { createIdeasService, ideaView } from '../../../lib/ideas/service.server';
import { canUseBetaInterpretation } from '../../../lib/proposals/beta-access.server';
import { ideaReturn } from '../../../lib/auth/author-record-return';
import { uuid } from '../../../lib/activities/publication';
import { ActivityError } from '../../../lib/activities/domain';
import { createProjectDiscussion, discussionEnabled, projectDiscussion } from '../../../lib/discussions/service.server';
import { discussionQuery } from '../../../lib/discussions/location';
export const dynamic = 'force-dynamic';
export default async function IdeaPage({ searchParams }: { searchParams?: Promise<{ ideia?: string; versao?: string; projeto?: string; grupo?: string; mensagem?: string }> }) {
  const query = await searchParams;
  const initialIdeaId = typeof query?.ideia === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(query.ideia) ? query.ideia : undefined;
  const referencedVersion = typeof query?.versao === 'string' && /^[1-9][0-9]{0,9}$/.test(query.versao) && Number(query.versao) <= 2147483647 ? Number(query.versao) : undefined;
  const loginPath = initialIdeaId && ideaReturn(initialIdeaId, query?.versao)
    ? '/login?ideia=' + initialIdeaId + (referencedVersion ? '&versao=' + referencedVersion : '') : '/login';
  const viewer = await getViewer();
  if (viewer.kind === 'visitor') redirect(loginPath);
  if (viewer.kind !== 'ready') return <section className="card"><h1>Acesso indisponível</h1><p>Não foi possível verificar sua conta. Tente novamente mais tarde.</p></section>;
  const { data, error } = await (await userClient()).auth.getUser();
  if (error || !data.user?.id || !data.user.email_confirmed_at) redirect(loginPath);
  let ideas;
  try { ideas = (await createIdeasService().list(data.user.id)).map(ideaView); }
  catch { return <section className="card"><h1>Minhas ideias indisponíveis</h1><p>Não foi possível carregar seus rascunhos privados. Tente novamente mais tarde.</p></section>; }
  const sourceRequested = query?.mensagem !== undefined || query?.grupo !== undefined || query?.projeto !== undefined;
  let conversationSource: {href:string; projectId:string} | undefined;
  if (sourceRequested && !initialIdeaId && discussionEnabled() &&
      query?.projeto && uuid(query.projeto) && query.mensagem && uuid(query.mensagem) &&
      (query.grupo === undefined || uuid(query.grupo))) {
    const {projeto, grupo, mensagem} = query;
    try {
      const discussion = grupo ? createProjectDiscussion({groupId:grupo}) : projectDiscussion;
      const thread = await discussion.read(projeto, undefined, mensagem);
      if (thread.canWrite && thread.entries.some(entry=>entry.id===mensagem && entry.minha_autoria)) {
        conversationSource = {
          href:'/dashboard/projetos/'+projeto+'/conversa'+discussionQuery(grupo,{registro:mensagem})+'#registro-'+mensagem,
          projectId:projeto,
        };
      }
    } catch (cause) {
      if (!(cause instanceof ActivityError && [401,403,404].includes(cause.status))) throw cause;
    }
  }
  const manualActivityHref = viewer.dashboard === '/dashboard/pessoa-fisica' ? '/dashboard/pessoa-fisica/nova'
    : viewer.dashboard === '/dashboard' ? '/dashboard/nova-atividade' : undefined;
  return <section className="card"><h1>{conversationSource?'Preparar proposta':'Descreva sua ideia'}</h1>
    {sourceRequested&&!conversationSource&&<p role="status">A mensagem de origem não está disponível nesta conta.</p>}
    <IdeasWorkspace
    key={initialIdeaId ? `${initialIdeaId}:${referencedVersion ?? 'atual'}` : conversationSource?.href ?? 'nova'} initialIdeas={ideas}
    conversationSource={conversationSource}
    canInterpret={canUseBetaInterpretation(data.user.id)} manualActivityHref={manualActivityHref}
    initialIdeaId={initialIdeaId} referencedVersion={referencedVersion} />
    <p><Link href="/meu-espaco">Voltar ao Meu espaço</Link></p></section>;
}
