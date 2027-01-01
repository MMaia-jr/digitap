import { logoProposalPng, recoverLogoCommitObject } from '../../../../../lib/discussions/coop-browser-admission.server';
import { privateHeaders } from '../../../../../lib/auth/http.server';

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const source = params.get('source') ?? '';
    if (params.get('format') === 'commit')
      return Response.json(await recoverLogoCommitObject(source), { headers: privateHeaders });
    const bytes = await logoProposalPng(source);
    return new Response(new Uint8Array(bytes), { headers: {
      ...privateHeaders, 'Content-Type': 'image/png', 'X-Content-Type-Options': 'nosniff',
    } });
  } catch {
    return new Response(null, { status: 404, headers: privateHeaders });
  }
}
