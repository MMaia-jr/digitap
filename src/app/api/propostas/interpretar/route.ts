import { FlowError } from '../../../../lib/auth/flow.server';
import { handleMutation, privateHeaders } from '../../../../lib/auth/http.server';
import { createGateway } from '../../../../lib/auth/gateway.server';
import { userClient } from '../../../../lib/supabase/server';
import { adminClient } from '../../../../lib/supabase/admin.server';
import { appOrigin } from '../../../../lib/supabase/config.server';
import { interpretationOperations } from '../../../../lib/proposals/operations.server';
import { canUseBetaInterpretation } from '../../../../lib/proposals/beta-access.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const windowMs = 600000;
// Process-local cost guard, not a distributed quota. Only verified Auth IDs are
// keys. No proposal text or user data is retained here; failures consume attempts.
const attempts = new Map<string, { until: number; count: number }>();
const running = new Set<string>();
let total = { until: 0, count: 0 };
function reserve(id: string): () => void {
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  if (total.until <= now) total = { until: now + windowMs, count: 0 };
  const entry = attempts.get(id) ?? { until: now + windowMs, count: 0 };
  if (running.has(id) || running.size >= 2 || entry.count >= 3 || total.count >= 20 || (!attempts.has(id) && attempts.size >= 1000)) {
    throw new FlowError(429, 'Limite temporário de interpretação atingido. Tente novamente mais tarde.');
  }
  entry.count++; total.count++; attempts.set(id, entry); running.add(id);
  return () => { running.delete(id); };
}
export async function POST(request: Request): Promise<Response> {
  const started = performance.now();
  const response = await handleMutation(request, appOrigin(), async input => {
    const gateway = createGateway(await userClient(), adminClient, () => {});
    const user = await gateway.currentUser();
    if (!user?.id || !user.email_confirmed_at) throw new FlowError(401, 'Entre com uma conta confirmada.');
    if (!canUseBetaInterpretation(user.id)) throw new FlowError(403, 'Interpretação reservada às contas autorizadas.', { interpretationAccess: 'beta' });
    const account = await gateway.account(user.id);
    if (account && (account.auth_user_id !== user.id || account.situacao !== 'ativa')) throw new FlowError(403, 'Conta indisponível.');
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new FlowError(422, 'Pedido inválido.');
    const value = input as Record<string, unknown>;
    const exact = (keys: string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
    if (value.action === 'prepare' && (exact(['action','texto']) || exact(['action','texto','subjectId']))) {
      if (typeof value.texto !== 'string' || (value.subjectId !== undefined && typeof value.subjectId !== 'string')) throw new FlowError(422, 'Confira o texto e a presença.');
      const release = reserve('prepare:' + user.id);
      try { return { message: 'Preparação privada para sua confirmação.', operation: await interpretationOperations.prepare(user.id, value.texto, value.subjectId as string | undefined) }; }
      finally { release(); }
    }
    if (value.action === 'cancel' && exact(['action','operationId']) && typeof value.operationId === 'string') {
      await interpretationOperations.cancel(user.id, value.operationId);
      return { message: 'Cancelamento solicitado; processamento externo pode ter ocorrido.' };
    }
    if (value.action !== 'interpret' || !exact(['action','operationId','digest','confirm']) || value.confirm !== true || typeof value.operationId !== 'string' || typeof value.digest !== 'string' || !/^[0-9a-f]{64}$/.test(value.digest)) throw new FlowError(422, 'Prepare e confirme uma operação específica.');
    const release = reserve(user.id);
    try { return { message: 'Prévia para revisão humana.', interpretacao: await interpretationOperations.run(user.id, value.operationId, value.digest, request.signal) }; }
    finally { release(); }
  });
  if (!response.ok) console.warn('proposal_operation_failed', { status: response.status, elapsedMs: Math.round(performance.now() - started) });
  return response;
}

export async function GET(request:Request):Promise<Response>{
  try{
    const gateway=createGateway(await userClient(),adminClient,()=>{}),user=await gateway.currentUser();
    if(!user?.id||!user.email_confirmed_at)throw new FlowError(401,'Sessão necessária.');
    const id=new URL(request.url).searchParams.get('operationId');
    if(!id)throw new FlowError(422,'Informe a operação.');
    return Response.json(await interpretationOperations.read(user.id,id),{headers:privateHeaders});
  }catch(error){return Response.json({message:error instanceof FlowError?error.message:'Operação indisponível.'},{status:error instanceof FlowError?error.status:503,headers:privateHeaders});}
}
