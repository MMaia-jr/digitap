import { privateHeaders } from '../../../../../../../lib/auth/http.server';
import { gptDailyResourceMetadata } from '../../../../../../../lib/discussions/adapters/gpt-daily-wiring.server';

export const runtime = 'nodejs';

export async function GET() {
  try {
    return Response.json(gptDailyResourceMetadata(), { headers: privateHeaders });
  } catch {
    return new Response(null, { status: 404, headers: privateHeaders });
  }
}
