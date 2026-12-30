import { FlowError } from '../../../../lib/auth/flow.server';
import { createGateway } from '../../../../lib/auth/gateway.server';
import { handleMutation, privateHeaders } from '../../../../lib/auth/http.server';
import { caringDecisionService, type CaringChoice } from '../../../../lib/cuidar-de-nos/decision.server';
import { adminClient } from '../../../../lib/supabase/admin.server';
import { appOrigin, mutationOrigins } from '../../../../lib/supabase/config.server';
import { userClient } from '../../../../lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const service = caringDecisionService();
const json = (value: unknown, status = 200) => Response.json(value, { status, headers: privateHeaders });

async function identity(): Promise<string> {
  const gateway = createGateway(await userClient(), adminClient, () => {});
  const user = await gateway.currentUser();
  if (!user?.id) throw new FlowError(401, 'Entre para registrar sua decisão.');
  if (!user.email_confirmed_at) throw new FlowError(403, 'Confirme seu e-mail antes de decidir.');
  const account = await gateway.account(user.id);
  if (account && (account.auth_user_id !== user.id || account.situacao !== 'ativa')) throw new FlowError(403, 'Acesso indisponível para esta conta.');
  return user.id;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const origin = appOrigin();
    const host = request.headers.get('host');
    const requested = request.headers.get('origin');
    const allowed = mutationOrigins(origin);
    if (request.headers.get('sec-fetch-site') === 'cross-site'
      || (requested !== null && (!allowed.includes(requested) || host !== new URL(requested).host))
      || (host !== null && !allowed.some(value => new URL(value).host === host))) {
      return json({ message: 'Origem não permitida.' }, 403);
    }
    return json({ decision: await service.read(await identity()) });
  } catch (error) {
    if (error instanceof FlowError) return json({ message: error.message }, error.status);
    if (error instanceof Error && error.message === 'SCOPE_DENIED') return json({ message: 'Acesso indisponível para esta conta.' }, 403);
    return json({ message: 'Decisão indisponível. Tente novamente.' }, 503);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    return await handleMutation(request, appOrigin(), async input => {
      if (!input || typeof input !== 'object' || Array.isArray(input)
        || Object.keys(input).some(key => !['choice', 'note', 'expectedVersion'].includes(key))) {
        throw new FlowError(400, 'Decisão inválida.');
      }
      const value = input as Record<string, unknown>;
      if (typeof value.choice !== 'string' || !['aceitar', 'revisar', 'depois', 'encerrar'].includes(value.choice)
        || typeof value.note !== 'string' || !Number.isSafeInteger(value.expectedVersion)) {
        throw new FlowError(400, 'Decisão inválida.');
      }
      try {
        return { message: 'Decisão privada registrada.', decision: await service.confirm(await identity(), value.choice as CaringChoice, value.note, value.expectedVersion as number) };
      } catch (error) {
        if (error instanceof Error && error.message === 'VERSION_CONFLICT') throw new FlowError(409, 'A decisão mudou. Recarregue antes de decidir.');
        if (error instanceof Error && error.message === 'INVALID_DECISION') throw new FlowError(400, 'Confira o texto da decisão.');
        if (error instanceof Error && error.message === 'SCOPE_DENIED') throw new FlowError(403, 'Acesso indisponível para esta conta.');
        throw error;
      }
    }, 2048);
  } catch {
    return json({ message: 'Decisão indisponível. Tente novamente.' }, 503);
  }
}
