import { createHash, createHmac } from 'node:crypto';
import type { Association, Connection, Grant, Identity, Listing, Pin, Ports, Transaction } from '../gpt-daily-connection';
type Sql = { query<T extends Record<string,unknown>>(text:string,values?:unknown[]): Promise<{rows:T[]}> };
type DbTransaction = <T>(fn:(sql:Sql)=>Promise<T>)=>Promise<T>;
const hex=/^[a-f0-9]{64}$/;
const hash=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');

/** Uses the project's withCooperationTransaction, never the owner pool.
 * The HMAC capability remains server-internal; its hash only is persisted.
 * Every method uses one database transaction and the restricted SQL function.
 * Identity must have just passed the provider verifier in the same request. */
export function postgresPorts(database:DbTransaction, verify:(header:string)=>Promise<Connection|null>, keyHex:string):Ports {
  if(!hex.test(keyHex))throw Error('COOP_CONNECTION_UNAVAILABLE');
  const key=Buffer.from(keyHex,'hex');
  function proof(identity:Identity){
    return createHmac('sha256',key).update(JSON.stringify([
      'digitap-gpt-daily-connection-v1',identity.issuer,identity.subject,
      identity.audience,identity.clientId,identity.sessionId
    ])).digest('hex');
  }
  // One instance per authenticated request (wiring below constructs it anew).
  // No token, cookie or verifier state is reused between requests.
  let verified:Connection|null=null;
  return {
    async verifyAuthorization(header){
      verified=await verify(header);
      return verified;
    },
    async transaction<T>(fn:(tx:Transaction)=>Promise<T>):Promise<T>{
      const identity=verified;
      if(!identity||Date.parse(identity.expiresAt)<=Date.now())throw Error('COOP_CONNECTION_UNAVAILABLE');
      // Server-only: check all identity fields before using the capability.
      const {subject,sessionId}=identity;
      const cap=proof(identity);
      const same=(candidate:Identity)=>proof(candidate)===cap;
      return database(async sql=>{
        let originDigest:string|null=null;
        async function call<T>(action:string, pin:Pin|null=null):Promise<T|null>{
          const {rows}=await sql.query<{result:T|null}>(
            'select digitap_beta.gpt_daily_connection($1,$2,$3,$4,$5,$6::jsonb) as result',
            [action,cap,subject,sessionId,originDigest,pin?JSON.stringify(pin):null]);
          return rows[0]?.result??null;
        }
        const tx:Transaction={
          async proveOrigin(cookie){if(!hex.test(cookie))return null;originDigest=hash(cookie);return call<Grant>('origin');},
          async find(candidate){if(!same(candidate))return null;const pin=await call<Pin>('find');return pin?{identity:candidate,pin}:null;},
          async insertExact(a:Association){if(!same(a.identity)||!originDigest||!await call('bind',a.pin))throw Error('COOP_CONNECTION_UNAVAILABLE');},
          current:pin=>call<Grant>('current',pin),
          async list(pin){const r=await call<Listing>('list',pin);if(!r)throw Error('COOP_CONNECTION_UNAVAILABLE');return r;}
        };
        const result=await fn(tx);
        if(Date.parse(identity.expiresAt)<=Date.now())throw Error('COOP_CONNECTION_UNAVAILABLE');
        return result;
      });
    }
  };
}
