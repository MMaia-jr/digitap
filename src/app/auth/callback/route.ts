import { userClient, clearAuthCookies } from '../../../lib/supabase/server';
import { adminClient } from '../../../lib/supabase/admin.server';
import { appOrigin, mutationOrigins } from '../../../lib/supabase/config.server';
import { createGateway } from '../../../lib/auth/gateway.server';
import { oauthDestination } from '../../../lib/auth/oauth.server';
import {workspaceLoginReturn} from '../../../lib/auth/workspace-login-return';
import { privateHeaders } from '../../../lib/auth/http.server';
import {authorRecordReturn,cooperationReturn,ideaReturn,discoveryReturn,commerceReturn} from '../../../lib/auth/author-record-return';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = mutationOrigins(appOrigin()).find(allowed => allowed === url.origin);
  if (!origin) return Response.json({message:'Origem não permitida.'}, {status:400, headers:privateHeaders});
  const redirect = (path: string) => new Response(null, { status: 303, headers: { ...privateHeaders, Location: origin + path } });
  const code = url.searchParams.get('code');
  if (!code || url.searchParams.has('error')) return redirect('/login?status=oauth-falhou');
  const clear = await clearAuthCookies();
  try {
    const client = await userClient();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) throw error;
    const gateway = createGateway(client, adminClient, clear);
    const destination=await oauthDestination(gateway);
    return redirect(destination==='/'?(workspaceLoginReturn(url.searchParams.get('continuar'))??commerceReturn(url.searchParams.get('comercio'),url.searchParams.get('pedido'),url.searchParams.get('presenca'))??cooperationReturn(url.searchParams.get('cooperacao'))??authorRecordReturn(url.searchParams.get('atividade'))??ideaReturn(url.searchParams.get('ideia'),url.searchParams.get('versao'))??discoveryReturn(url.searchParams.get('modelo'),url.searchParams.get('necessidade'))??destination):destination);
  } catch {
    clear();
    return redirect('/login?status=oauth-falhou');
  }
}
