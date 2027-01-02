import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { appOrigin, localConfig } from '../../supabase/config.server';
import { withCooperationTransaction } from '../../database.server';
import { gptDailyMcpEnabled, gptDailyMcpPath, gptDailyMetadataPath } from '../codex-config';
import { browserAdmissionScope } from '../coop-browser-admission.server';
import { createCooperationMcp } from '../coop-mcp.server';
import { createGptDailyConnection, dailyMcpOptions } from '../gpt-daily-connection';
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

/** Call only from the reviewed origin-side OAuth association callback.
 * The caller must establish consent and CSRF, extract the original HttpOnly
 * cookie on the server and obtain the provider token through the OAuth flow.
 * No value from chat or tool payload is a valid substitute.
 */
export async function associateConsentedGptConnection(authorization:string,originalCookie:string,expectedMandate:string){
  return requestConnection().associate(authorization,originalCookie,expectedMandate);
}

/** Once a dedicated OAuth resource/endpoint is configured, instantiate per request.
 * No default/fallback to the old MCP and no tool to change the association.
 */
export function createAssociatedGptMcp(){
  const config = configuration();
  return createCooperationMcp({ ...dailyMcpOptions(config.origin,requestConnection(config)),
    path: gptDailyMcpPath, resourceMetadata: config.origin + gptDailyMetadataPath });
}
