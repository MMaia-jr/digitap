import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { userClient } from '../../supabase/server';
import { appOrigin, localConfig } from '../../supabase/config.server';
import { withCooperationTransaction } from '../../database.server';
import { gptDailyMcpEnabled, gptDailyMcpPath, gptDailyMetadataPath } from '../codex-config';
import { browserAdmissionScope } from '../coop-browser-admission.server';
import { createCooperationMcp } from '../coop-mcp.server';
import { createGptDailyConnection, dailyMcpOptions, requiredScope } from '../gpt-daily-connection';
import { createSupabaseVerifier } from './supabase-verifier';
import { postgresPorts } from './postgres-ports';

function configuration() {
  if (!gptDailyMcpEnabled()) throw Error('COOP_CONNECTION_UNAVAILABLE');
  const origin = appOrigin();
  const scope = browserAdmissionScope();
  const clientId = process.env.DIGITAP_GPT_DAILY_OAUTH_CLIENT_ID;
  const key = process.env.DIGITAP_GPT_DAILY_CONNECTION_KEY;
  const purpose = process.env.DIGITAP_GPT_DAILY_PURPOSE;
  if (!scope || !clientId || !key || !/^[a-f0-9]{64}$/.test(key) ||
      !purpose || !['solicitar','revisar','cooperar'].includes(purpose)) throw Error('COOP_CONNECTION_UNAVAILABLE');
  const {url,key:publishable} = localConfig();
  const policy = {issuer:new URL('/auth/v1',url).href,audience:origin+gptDailyMcpPath,
    clientId,projectId:scope.projectId,groupId:scope.groupId,activityId:scope.activityId,purpose};
  return {origin,url,publishable,key,policy};
}

export function gptDailyResourceMetadata() {
  const {policy} = configuration();
  return {resource:policy.audience,authorization_servers:[policy.issuer],
    scopes_supported:['openid'],bearer_methods_supported:['header']};
}

function requestConnection(config = configuration()) {
  const {url,publishable,policy,key} = config;
  const sdk=createClient(url,publishable,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
  const verify=createSupabaseVerifier({
    auth:{
      async getClaims(token){
        const {data,error}=await sdk.auth.getClaims(token);
        return {data:data?{claims:data.claims as Record<string,unknown>}:null,error};
      },
      async getUser(token){return sdk.auth.getUser(token);}
    }
  },policy);
  return createGptDailyConnection(postgresPorts(withCooperationTransaction,verify,key),policy);
}

/** The first-party consent page receives the existing HttpOnly custody cookie.
 * Supabase owns the authorization ID, client binding, PKCE exchange and tokens. */
export async function approveOriginConsent(authorizationId: string, rememberedCookie: string) {
  const config = configuration();
  const {policy} = config;
  const redirect = new URL(process.env.DIGITAP_GPT_DAILY_OAUTH_REDIRECT ?? '');
  if (redirect.protocol !== 'https:' || redirect.username || redirect.password || redirect.search || redirect.hash)
    throw Error('COOP_CONNECTION_UNAVAILABLE');
  const auth = (await userClient()).auth;
  const {data: identity, error: claimsError} = await auth.getClaims();
  const {data: verified, error: userError} = await auth.getUser();
  const claims = identity?.claims;
  if (claimsError || userError || !verified?.user || !claims || claims.iss !== policy.issuer ||
      claims.sub !== verified.user.id || claims.is_anonymous !== false ||
      typeof claims.session_id !== 'string' || typeof claims.exp !== 'number')
    throw Error('COOP_CONNECTION_UNAVAILABLE');

  const {data: details, error} = await auth.oauth.getAuthorizationDetails(authorizationId);
  if (error || !details || !('authorization_id' in details) || details.authorization_id !== authorizationId ||
      details.client.id !== policy.clientId || details.user.id !== claims.sub ||
      details.redirect_uri !== redirect.href ||
      details.scope.split(/\s+/).some(scope => !['openid','offline_access'].includes(scope)) ||
      !details.scope.split(/\s+/).includes('openid')) throw Error('COOP_CONNECTION_UNAVAILABLE');

  // This is explicit, origin-side consent. Finish the association before
  // releasing any authorization code from the provider to the exact callback.
  await requestConnection(config).associateOrigin({
    issuer: policy.issuer, subject: claims.sub, clientId: policy.clientId, audience: policy.audience,
    sessionId: claims.session_id, expiresAt: new Date(claims.exp * 1000).toISOString(), scopes: [requiredScope],
  }, rememberedCookie);

  const {data: approved, error: approveError} = await auth.oauth.approveAuthorization(authorizationId,
    {skipBrowserRedirect: true});
  if (approveError || !approved?.redirect_url) throw Error('COOP_CONNECTION_UNAVAILABLE');
  const next = new URL(approved.redirect_url);
  if (next.origin !== redirect.origin || next.pathname !== redirect.pathname || next.username ||
      next.password || next.hash || next.searchParams.getAll('code').length !== 1 || !next.searchParams.get('code'))
    throw Error('COOP_CONNECTION_UNAVAILABLE');
  return next.href;
}

/** Once a dedicated OAuth resource/endpoint is configured, instantiate per request.
 * No default/fallback to the old MCP and no tool to change the association.
 */
export function createAssociatedGptMcp(){
  const config = configuration();
  return createCooperationMcp({ ...dailyMcpOptions(config.origin,requestConnection(config)),
    path: gptDailyMcpPath, resourceMetadata: config.origin + gptDailyMetadataPath });
}
