import { createCooperationWeb, createWebCooperationOperation } from '../../../../lib/discussions/coop-web.server';
import { ActivityError } from '../../../../lib/activities/domain';
import { FlowError } from '../../../../lib/auth/flow.server';
import { handleMutation, privateHeaders } from '../../../../lib/auth/http.server';
import { appOrigin } from '../../../../lib/supabase/config.server';
import { codexPilotEnabled, cooperationMcpEnabled } from '../../../../lib/discussions/codex-config';
import { createCodexGroupOperation } from '../../../../lib/discussions/codex.server';
import { withCooperationTransaction } from '../../../../lib/database.server';

import { createCooperationMcp } from '../../../../lib/discussions/coop-mcp.server';
import { memoryGrant } from '../../../../lib/discussions/coop-memory.server';
import { authorizedLocalReviews, isAuthorizedLocalMuseRegrant } from '../../../../lib/discussions/coop-handoff.server';
import { cooperationWindow, isAuthorizedMuseFirst } from '../../../../lib/discussions/coop-admission.server';

export const runtime = 'nodejs';
const cooperation = process.env.DIGITAP_AGENT_COOP_PILOT === 'enabled';
const operate = createCodexGroupOperation(withCooperationTransaction, { cooperation });
const privateOperate = createCodexGroupOperation(withCooperationTransaction, {
  cooperation: true, requireClientBinding: true, reviews: authorizedLocalReviews,
});

const privateMuseRegrant = createCodexGroupOperation(withCooperationTransaction, {
  cooperation: true, requireClientBinding: true, allowMuseRegrant: true, reviews: authorizedLocalReviews,
});

const webOperate = createWebCooperationOperation(privateOperate, privateMuseRegrant,
  (mandate, source, requestOperationId) => isAuthorizedLocalMuseRegrant(authorizedLocalReviews(), mandate, source) ||
    isAuthorizedMuseFirst(cooperationWindow(), mandate, requestOperationId));

export async function GET(request: Request) {
  if (!cooperationMcpEnabled()) return new Response(null, {status:404,headers:privateHeaders});
  return createCooperationWeb(webOperate, appOrigin())(request);
}

export async function POST(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0] === 'application/x-www-form-urlencoded') {
    if (!cooperationMcpEnabled()) return new Response(null, {status:404,headers:privateHeaders});
    return createCooperationWeb(webOperate, appOrigin())(request);
  }
  if (request.headers.get('accept')?.split(',').some(value => value.trim() === 'text/event-stream')) {
    if (!cooperationMcpEnabled()) return new Response(null,{status:404,headers:privateHeaders});
    const pinnedAgent = request.headers.get('x-digitap-coop-agent');
    const memory = memoryGrant(request.headers.get('x-digitap-coop-mandate'),pinnedAgent);
    if (memory && ['x-digitap-coop-request','x-digitap-coop-issuer','x-digitap-coop-subject']
      .every(header => Boolean(request.headers.get(header)))) {
      const readMemory = createCodexGroupOperation(withCooperationTransaction,{
        cooperation:true, requireClientBinding:true, memoryScope:memory,
      });
      return createCooperationMcp({origin:appOrigin(),memoryOnly:true,operate:readMemory,
        authorize:credential => readMemory(credential,null,'authorize')})(request);
    }
    const mandate = request.headers.get('x-digitap-coop-mandate');
    const source = request.headers.get('x-digitap-coop-request');
    const requestOperationId = request.headers.get('x-digitap-coop-operation');
    const hasIdentityPins = Boolean(request.headers.get('x-digitap-coop-issuer') &&
      request.headers.get('x-digitap-coop-subject'));
    const localRegrant = pinnedAgent === 'Muse/TxAI' && hasIdentityPins &&
      (isAuthorizedLocalMuseRegrant(authorizedLocalReviews(), mandate, source) ||
        isAuthorizedMuseFirst(cooperationWindow(), mandate, requestOperationId));
    const operate = localRegrant ? privateMuseRegrant : privateOperate;
    return createCooperationMcp({origin:appOrigin(),operate,
      authorize: credential => operate(credential,null,'authorize')})(request);
  }
  if (!codexPilotEnabled()) {
    return Response.json({ message: 'Solicitação indisponível.' }, { status: 404, headers: privateHeaders });
  }
  return handleMutation(request, appOrigin(), async input => {
    try {
      const result = await operate(request.headers.get('authorization'), input);
      return { message: 'Operação registrada.', ...result };
    } catch (error) {
      if (error instanceof ActivityError) throw new FlowError(error.status, error.message);
      throw error;
    }
  }, 8192);
}
