import { privateHeaders } from '../../../../../lib/auth/http.server';
import { createAssociatedGptMcp } from '../../../../../lib/discussions/adapters/gpt-daily-wiring.server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    return await createAssociatedGptMcp()(request);
  } catch {
    return new Response(null, { status: 404, headers: privateHeaders });
  }
}
