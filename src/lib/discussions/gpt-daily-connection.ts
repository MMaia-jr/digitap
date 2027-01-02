/**
 * Isolated candidate: bind a verified provider connection to the EXISTING
 * daily GPT authority. No HTTP routes, provider, database or credentials here.
 * Ports are trusted server implementations, never request parameters.
 */
export type Connection = Readonly<{
  issuer: string; subject: string; audience: string; clientId: string; sessionId: string;
  expiresAt: string; scopes: readonly string[];
}>;
export type Identity = Readonly<Pick<Connection, 'issuer' | 'subject' | 'audience' | 'clientId' | 'sessionId'>>;
export type Pin = Readonly<{
  bindingId: string; requestId: string; participantId: string;
  projectId: string; groupId: string; activityId: string; mandateId: string;
  agent: 'GPT'; purpose: string; expiresAt: string;
}>;
export type Grant = Pin & { active: boolean };
export type Listing = {
  agent: string; purpose: string; activityId: string; groupId: string;
  projectId: string; mandateId: string; expiresAt: string;
  participant: { id: string }; tasks: unknown[];
};
export type Association = Readonly<{ identity: Identity; pin: Pin }>;
export type Policy = Readonly<{
  issuer: string; audience: string; clientId: string;
  projectId: string; groupId: string; activityId: string;
  purpose: string;
}>;
export const requiredScope = 'digitap.daily.list';

export interface Transaction {
  // The origin proof is a secret already in the originating session. Validate
  // via the existing remembered_digest and current daily scope, not a label.
  proveOrigin(cookie: string): Promise<Grant | null>;
  // Unique (issuer, subject, audience, clientId) and one connection per
  // original binding during this mandate. Implement DB locks/uniqueness.
  find(identity: Identity): Promise<Association | null>;
  insertExact(association: Association): Promise<void>;
  // Re-resolve from the authoritative request, binding, participant and
  // mandate in this transaction; lock against revocation/rotation.
  current(pin: Pin): Promise<Grant | null>;
  // Existing daily LIST only, under the same transaction and verified
  // remembered_digest. No new grant, no raw cookie recovery, no writes.
  list(pin: Pin): Promise<Listing>;
}
export interface Ports {
  // Provider SDK/official verifier: validate signature, audience, issuer,
  // client, expiration, consented scopes and applicable revocation.
  // Return null if any authentication/consent check fails. Never decode-only.
  verifyAuthorization(header: string): Promise<Connection | null>;
  transaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T>;
}
export class ConnectionDenied extends Error {
  constructor() { super('COOP_CONNECTION_UNAVAILABLE'); }
}
function check(value: unknown): asserts value {
  if (!value) throw new ConnectionDenied();
}
const ids = ['bindingId', 'requestId', 'participantId', 'projectId', 'groupId', 'activityId', 'mandateId'] as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const samePin = (a: Pin, b: Pin) => ids.every(key => a[key] === b[key])
  && a.agent === b.agent && a.purpose === b.purpose && a.expiresAt === b.expiresAt;
const sameIdentity = (a: Identity, b: Identity) => a.issuer === b.issuer && a.subject === b.subject
  && a.audience === b.audience && a.clientId === b.clientId && a.sessionId === b.sessionId;
const live = (value: string, now: () => number) => Date.parse(value) > now();
function pinOf(g: Grant): Pin {
  const {bindingId,requestId,participantId,projectId,groupId,activityId,mandateId,agent,purpose,expiresAt}=g;
  return {bindingId,requestId,participantId,projectId,groupId,activityId,mandateId,agent,purpose,expiresAt};
}
function matchesListing(pin: Pin, l: Listing) {
  return l.agent === pin.agent && l.purpose === pin.purpose && l.expiresAt === pin.expiresAt
    && l.projectId === pin.projectId && l.groupId === pin.groupId && l.activityId === pin.activityId
    && l.mandateId === pin.mandateId && l.participant?.id === pin.participantId && Array.isArray(l.tasks);
}

function allowedEndpoint(value: string) {
  const url = new URL(value);
  return url.protocol === 'https:' || (process.env.NODE_ENV === 'development' &&
    !process.env.VERCEL && url.protocol === 'http:' && url.hostname === '127.0.0.1');
}

export function createGptDailyConnection(ports: Ports, policy: Policy, now = Date.now) {
  check(allowedEndpoint(policy.issuer) && allowedEndpoint(policy.audience) && policy.clientId &&
    [policy.projectId,policy.groupId,policy.activityId].every(x=>uuid.test(x)) && policy.purpose);
  async function authenticate(authorization: string): Promise<Identity & {expiresAt:string}> {
    check(typeof authorization === 'string' && /^Bearer [^\s]+$/.test(authorization) && authorization.length <= 8192);
    const c = await ports.verifyAuthorization(authorization);
    check(c && c.issuer === policy.issuer && c.audience === policy.audience && c.clientId === policy.clientId
      && typeof c.subject === 'string' && c.subject.length > 0 && c.subject.length <= 256
      && uuid.test(c.sessionId) && live(c.expiresAt, now) && c.scopes.includes(requiredScope));
    return {issuer:c.issuer,subject:c.subject,audience:c.audience,clientId:c.clientId,sessionId:c.sessionId,expiresAt:c.expiresAt};
  }
  function permitted(g: Grant | null): asserts g is Grant {
    check(g && g.active && g.agent === 'GPT' && g.purpose === policy.purpose && live(g.expiresAt,now)
      && ids.every(key=>uuid.test(g[key])) && g.projectId===policy.projectId
      && g.groupId===policy.groupId && g.activityId===policy.activityId);
  }
  async function resolve(tx:Transaction,identity:Identity & {expiresAt:string}): Promise<Pin> {
    check(live(identity.expiresAt,now));
    const association=await tx.find(identity);
    check(association && sameIdentity(association.identity,identity));
    const current=await tx.current(association.pin);
    permitted(current);
    check(samePin(current,association.pin));
    return association.pin;
  }
  return {
    async authorize(authorization:string) {
      const identity=await authenticate(authorization);
      return ports.transaction(async tx=>{
        const pin=await resolve(tx,identity);
        return {agent:pin.agent,mandateId:pin.mandateId,requestId:pin.requestId,
          issuer:identity.issuer,subject:identity.subject,activityId:pin.activityId,expiresAt:pin.expiresAt};
      });
    },
    // ONLY called by the origin-side, consented association flow. Never
    // register as an MCP tool, accept cookie in MCP payload or expose a route
    // before provider, CSRF, persistence and authorization are reviewed.
    async associate(authorization: string, rememberedCookie: string, expectedMandate: string) {
      check(uuid.test(expectedMandate) && /^[a-f0-9]{64}$/.test(rememberedCookie));
      const identity = await authenticate(authorization);
      return ports.transaction(async tx=>{
        check(live(identity.expiresAt,now));
        const g=await tx.proveOrigin(rememberedCookie);
        permitted(g);
        check(g.mandateId===expectedMandate);
        const pin=pinOf(g);
        const prior=await tx.find(identity);
        if(prior) {
          check(sameIdentity(prior.identity,identity) && samePin(prior.pin,pin));
        } else {
          await tx.insertExact({identity,pin});
        }
        check(live(identity.expiresAt,now));
        return {status:'ASSOCIATED' as const,mandateId:pin.mandateId,activityId:pin.activityId};
      });
    },
    // Authenticated, exact pinned list only. No ingress, regrant, renewal,
    // writes to activity, token generation or fallback to a different pin.
    async list(authorization: string) {
      const identity=await authenticate(authorization);
      return ports.transaction(async tx=>{
        const pin=await resolve(tx,identity);
        const result=await tx.list(pin);
        check(matchesListing(pin,result) && live(pin.expiresAt,now) && live(identity.expiresAt,now));
        return result;
      });
    }
  };
}

/** Supply only to createCooperationMcp after real provider/storage wiring.
 * No association or cookie operation is exported as an MCP tool. */
export function dailyMcpOptions(origin:string,api:ReturnType<typeof createGptDailyConnection>) {
  check(allowedEndpoint(origin));
  return {
    origin,dailyReadOnly:true as const,
    authorize:api.authorize,
    async operate(authorization:string,input:unknown) {
      check(input && typeof input==='object' && !Array.isArray(input)
        && Object.keys(input).length===1 && 'action' in input && input.action==='list');
      return api.list(authorization);
    }
  };
}
