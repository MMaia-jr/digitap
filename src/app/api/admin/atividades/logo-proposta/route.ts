import { logoProposalPng } from '../../../../../lib/discussions/coop-browser-admission.server';
import { privateHeaders } from '../../../../../lib/auth/http.server';

export async function GET(request: Request) {
  try {
    const bytes = await logoProposalPng(new URL(request.url).searchParams.get('source') ?? '');
    return new Response(new Uint8Array(bytes), { headers: {
      ...privateHeaders, 'Content-Type': 'image/png', 'X-Content-Type-Options': 'nosniff',
    } });
  } catch {
    return new Response(null, { status: 404, headers: privateHeaders });
  }
}
