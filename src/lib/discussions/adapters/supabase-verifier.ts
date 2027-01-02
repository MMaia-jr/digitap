/** Real Supabase SDK adapter logic. The SDK client is initialized by server wiring. */
import type { Connection, Policy } from '../gpt-daily-connection';
const requiredScope: typeof import('../gpt-daily-connection').requiredScope = 'digitap.daily.list';
type Claims = Record<string, unknown>;
type Sdk = {
  auth: {
    getClaims(token: string): Promise<{data: {claims: Claims} | null; error: unknown}>;
    getUser(token: string): Promise<{data: {user: {id: string} | null}; error: unknown}>;
  }
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export function createSupabaseVerifier(sdk: Sdk, policy: Policy, now=Date.now) {
  return async function verifyAuthorization(header:string):Promise<Connection|null>{
    try {
      const match=/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(header);
      if(!match || header.length>8192)return null;
      const token=match[1];
      // getClaims verifies signature/expiry using the configured Auth service.
      const {data,error}=await sdk.auth.getClaims(token);
      const c=data?.claims;
      if(error||!c||c.iss!==policy.issuer||c.aud!==policy.audience||c.client_id!==policy.clientId||
         c.role!=='authenticated'||c.is_anonymous!==false||typeof c.sub!=='string'||!uuid.test(c.sub)||
         typeof c.session_id!=='string'||!uuid.test(c.session_id)||typeof c.exp!=='number'||
         !Number.isSafeInteger(c.exp)||c.exp*1000<=now()||
         // Explicit top-level custom claim from a reviewed server token hook.
         // Supabase OAuth standard scopes do not include this. Never infer it
         // from user metadata, an email, or possession of a generic user token.
         c.digitap_daily_list!==true)return null;
      const user=await sdk.auth.getUser(token);
      if(user.error||user.data.user?.id!==c.sub||c.exp*1000<=now())return null;
      // Database adapter additionally requires that auth.sessions still exists.
      return {issuer:policy.issuer,audience:policy.audience,clientId:policy.clientId,
        subject:c.sub,sessionId:c.session_id,expiresAt:new Date(c.exp*1000).toISOString(),scopes:[requiredScope]};
    } catch {return null;}
  };
}
