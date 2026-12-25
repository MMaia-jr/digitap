import { ActivityError } from '../../../../lib/activities/domain';
import { FlowError } from '../../../../lib/auth/flow.server';
import { handleMutation, privateHeaders } from '../../../../lib/auth/http.server';
import { appOrigin } from '../../../../lib/supabase/config.server';
import { codexPilotEnabled } from '../../../../lib/discussions/codex-config';
import { createCodexGroupOperation } from '../../../../lib/discussions/codex.server';

export const runtime = 'nodejs';
const operate = createCodexGroupOperation(undefined, { cooperation: process.env.DIGITAP_AGENT_COOP_PILOT === 'enabled' });

export async function POST(request: Request) {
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
