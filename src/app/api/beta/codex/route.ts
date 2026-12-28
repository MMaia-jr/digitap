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
import { browserAdmissionScope, dailyBrowserOperation } from '../../../../lib/discussions/coop-browser-admission.server';

export const runtime = 'nodejs';
const cooperation = process.env.DIGITAP_AGENT_COOP_PILOT === 'enabled';
const operate = createCodexGroupOperation(withCooperationTransaction, { cooperation });
const privateOperate = createCodexGroupOperation(withCooperationTransaction, {
  cooperation: true, requireClientBinding: true, dailyActivity: true, reviews: authorizedLocalReviews,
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
  // The closed Beta cooperative JSON contract has its own gate. The legacy
  // Codex pilot remains limited to its original preview-only configuration.
  if (!codexPilotEnabled() && !(request.headers.get('x-digitap-coop-daily') === '1' && cooperationMcpEnabled())) {
    return Response.json({ message: 'Solicitação indisponível.' }, { status: 404, headers: privateHeaders });
  }
  return handleMutation(request, appOrigin(), async input => {
    try {
      if (request.headers.get('x-digitap-coop-daily') === '1') {
        // This is the existing JSON endpoint, using the first-party remembered
        // cookie to prove the single activity mandate; selecting a task grants no authority.
        if (request.headers.has('authorization')) throw new ActivityError(401,'Sessão diária indisponível.');
        const scope=cooperationMcpEnabled()?browserAdmissionScope():undefined;
        const cookies=(request.headers.get('cookie')??'').split(';').map(x=>x.trim())
          .filter(x=>x.startsWith('__Host-digitap-coop-remember='));
        if (!scope || cookies.length!==1) throw new ActivityError(401,'Sessão diária indisponível.');
        const secret=cookies[0].slice('__Host-digitap-coop-remember='.length);
        const result=await dailyBrowserOperation(scope,secret,
          request.headers.get('x-digitap-coop-source')??undefined,input,privateOperate,
          request.headers.get('x-digitap-coop-mandate')??undefined);
        return {message:'Operação registrada.',result};
      }
      const result = await operate(request.headers.get('authorization'), input);
      return { message: 'Operação registrada.', ...result };
    } catch (error) {
      if (error instanceof ActivityError) throw new FlowError(error.status, error.message);
      throw error;
    }
  }, 8192);
}
