import { privateHeaders } from '../../../../../../lib/auth/http.server';
import { appOrigin } from '../../../../../../lib/supabase/config.server';
import { approveOriginConsent } from '../../../../../../lib/discussions/adapters/gpt-daily-wiring.server';
import { boundedBody } from '../../../../../../lib/discussions/coop-mcp.server';
import { gptDailyMcpEnabled } from '../../../../../../lib/discussions/codex-config';

export const runtime = 'nodejs';

const id = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const cookie = '__Host-digitap-coop-remember';
const deny = (status: number) => new Response(null, {status,headers:privateHeaders});

function hostAllowed(request: Request) {
  const expected = new URL(appOrigin());
  return new URL(request.url).origin === expected.origin && request.headers.get('host') === expected.host;
}

export async function GET(request: Request) {
  if (!gptDailyMcpEnabled()) return deny(404);
  if (!hostAllowed(request)) return deny(403);
  const values = new URL(request.url).searchParams.getAll('authorization_id');
  if (values.length !== 1 || !id.test(values[0])) return deny(400);
  return new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Conectar GPT ao DigItap</title>
    <h1>Conectar GPT ao DigItap</h1><p>Permitir que esta conexão leia as demandas da atividade vinculada nesta sessão. O mandato atual continua valendo até seu vencimento ou revogação.</p>
    <form method="post"><input type="hidden" name="authorization_id" value="${values[0]}"><button type="submit">Autorizar leitura</button></form></html>`,
    {headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8',
      'Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"}});
}

export async function POST(request: Request) {
  if (!gptDailyMcpEnabled()) return deny(404);
  if (!hostAllowed(request) || request.headers.get('origin') !== appOrigin() ||
      request.headers.get('sec-fetch-site') === 'cross-site') return deny(403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return deny(415);
  const remembered = (request.headers.get('cookie') ?? '').split(';').map(value=>value.trim())
    .filter(value=>value.startsWith(cookie+'=')).map(value=>value.slice(cookie.length+1));
  if (remembered.length !== 1 || !/^[a-f0-9]{64}$/.test(remembered[0])) return deny(401);
  try {
    const body = await boundedBody(request.body, AbortSignal.any([request.signal,AbortSignal.timeout(8000)]), 1024);
    if (!body) return deny(400);
    const form = new URLSearchParams(body);
    const authorizationId = form.get('authorization_id');
    if (form.size !== 1 || !authorizationId || !id.test(authorizationId)) return deny(400);
    const location = await approveOriginConsent(authorizationId,remembered[0]);
    return new Response(null,{status:303,headers:{...privateHeaders,Location:location}});
  } catch {
    return deny(403);
  }
}
