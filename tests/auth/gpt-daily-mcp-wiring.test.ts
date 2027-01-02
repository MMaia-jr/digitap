import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { expect, it, vi } from 'vitest';
import { createCooperationMcp } from '../../src/lib/discussions/coop-mcp.server';
import { createGptDailyConnection, dailyMcpOptions, type Pin } from '../../src/lib/discussions/gpt-daily-connection';
import { postgresPorts } from '../../src/lib/discussions/adapters/postgres-ports';
import { createSupabaseVerifier } from '../../src/lib/discussions/adapters/supabase-verifier';

vi.mock('server-only', () => ({}));

const origin = 'https://gpt-daily.example.test';
const path = '/api/beta/codex/gpt-daily';
const authHost = 'https://auth.example.test';
const issuer = authHost + '/auth/v1';

function request(method: string, authorization?: string, params: object = {}) {
  const headers = new Headers({ host: new URL(origin).host, 'content-type': 'application/json',
    accept: 'application/json, text/event-stream' });
  if (authorization) headers.set('authorization', authorization);
  return new Request(origin + path, { method: 'POST', headers,
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
}

async function mcpReply(response: Response) {
  const raw = await response.text();
  const content = response.headers.get('content-type')?.includes('text/event-stream')
    ? raw.split('\n').find(line => line.startsWith('data: '))?.slice(6) : raw;
  return JSON.parse(content ?? '');
}

it('denies resource discovery and MCP by default, before provider or database setup', async () => {
  vi.stubEnv('DIGITAP_GPT_DAILY_MCP', '');
  try {
    const { GET } = await import('../../src/app/.well-known/oauth-protected-resource/api/beta/codex/gpt-daily/route');
    const { POST } = await import('../../src/app/api/beta/codex/gpt-daily/route');
    expect((await GET()).status).toBe(404);
    expect((await POST(request('tools/list'))).status).toBe(404);
  } finally {
    vi.unstubAllEnvs();
  }
});

it('rotates the signed provider session without a new association and revalidates the original mandate', async () => {
  const pin: Pin = { bindingId: randomUUID(), requestId: randomUUID(), participantId: randomUUID(),
    projectId: randomUUID(), groupId: randomUUID(), activityId: randomUUID(), mandateId: randomUUID(),
    agent: 'GPT', purpose: 'cooperar', expiresAt: new Date(Date.now() + 120000).toISOString() };
  const policy = { issuer, audience: origin + path, clientId: randomUUID(), projectId: pin.projectId,
    groupId: pin.groupId, activityId: pin.activityId, purpose: pin.purpose };
  const user = randomUUID();
  const session = randomUUID();
  const renewed = randomUUID();
  const liveSessions = new Set<string>([session, renewed]);
  const task = { id: randomUUID(), text: 'Demanda sintética de Cuidar de Nós' };
  const {privateKey, publicKey} = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const kid = randomUUID();
  const publicJwk = { ...publicKey.export({ format: 'jwk' }), kid, alg: 'ES256', use: 'sig' };
  function bearer(overrides: object = {}) {
    const json = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const payload = json({ sub: user, session_id: session, iss: issuer, aud: policy.audience,
      client_id: policy.clientId, role: 'authenticated', is_anonymous: false, digitap_daily_list: true,
      iat: Math.floor(Date.now()/1000), exp: Math.floor(Date.now()/1000)+60, jti: randomUUID(), ...overrides });
    const body = json({ alg: 'ES256', typ: 'JWT', kid }) + '.' + payload;
    return 'Bearer ' + body + '.' + sign('sha256', Buffer.from(body),
      { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  }
  const sdk = createClient(authHost, 'synthetic-publishable-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { async fetch(input) {
      const url = new URL(String(input));
      expect(url.origin).toBe(authHost);
      if (url.pathname.endsWith('/.well-known/jwks.json')) return Response.json({ keys: [publicJwk] });
      if (url.pathname.endsWith('/user')) return Response.json({ id: user, aud: 'authenticated', role: 'authenticated' });
      throw Error('UNEXPECTED_PROVIDER_REQUEST');
    }},
  });
  const verify = createSupabaseVerifier({ auth: {
    async getClaims(token) {
      const {data,error}=await sdk.auth.getClaims(token);
      return {data:data?{claims:data.claims as Record<string,unknown>}:null,error};
    },
    getUser: token => sdk.auth.getUser(token),
  }}, policy);
  const calls: string[] = [];
  let bound: unknown;
  let active = true;
  const api = () => createGptDailyConnection(postgresPorts(async operation => operation({
    async query<T extends Record<string, unknown>>(_sql: string, params: unknown[] = []) {
      const [action, proof, subject, sessionId, digest] = params;
      expect(subject).toBe(user);
      if (!liveSessions.has(String(sessionId))) return { rows: [{result:null} as unknown as T] };
      calls.push(String(action));
      const grant = { ...pin, active };
      let result: unknown = null;
      if (action === 'origin' && typeof digest === 'string') result = grant;
      if (action === 'bind') { bound = proof; result = { associated: true }; }
      if (bound === proof && action === 'find') result = pin;
      if (bound === proof && action === 'current') result = grant;
      if (bound === proof && action === 'list') result = { ...pin, participant: { id:pin.participantId }, tasks: [task] };
      return { rows: [{result} as unknown as T] };
    },
  }), verify, 'd'.repeat(64)), policy);
  const resourceMetadata = origin + '/.well-known/oauth-protected-resource' + path;
  const handler = () => createCooperationMcp({ ...dailyMcpOptions(origin, api()), path, resourceMetadata });

  const discovered = await handler()(request('tools/list'));
  expect(discovered.status).toBe(200);
  const tools = (await mcpReply(discovered)).result.tools;
  expect(tools.map((tool: {name:string})=>tool.name)).toEqual(['list_daily_activity']);
  const call = (token?:string) => handler()(request('tools/call', token, {name:'list_daily_activity',arguments:{}}));
  const noToken = await call();
  expect(noToken.status).toBe(401);
  expect(noToken.headers.get('www-authenticate')).toContain(resourceMetadata);
  expect(calls).toEqual([]);

  const withoutClaim = await call(bearer({ digitap_daily_list: false }));
  expect(withoutClaim.status).toBe(401);
  expect(calls).toEqual([]);
  // Synthetic origin proof only. The application never accepts this value in an MCP call.
  await api().associate(bearer(), 'b'.repeat(64), pin.mandateId);
  liveSessions.delete(session);
  expect((await call(bearer())).status).toBe(401);
  const response = await call(bearer({session_id: renewed}));
  expect(response.status).toBe(200);
  const body = await mcpReply(response);
  expect(JSON.parse(body.result.content[0].text)).toMatchObject({mandateId:pin.mandateId,
    activityId:pin.activityId,tasks:[task]});
  expect(calls.filter(action=>action==='bind')).toHaveLength(1);
  active = false;
  expect((await call(bearer({session_id: renewed}))).status).toBe(401);
  expect(calls.filter(action=>action==='list')).toHaveLength(1);
});

it('classifies a local database configuration failure without logging connection material', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('DIGITAP_COOP_DB_DIAGNOSTICS', 'enabled');
  vi.stubEnv('DIGITAP_COOP_DB_URL', 'invalid://synthetic-sensitive-value');
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const { withCooperationTransaction } = await import('../../src/lib/database.server');
    const operation = vi.fn();
    await expect(withCooperationTransaction(operation)).rejects.toThrow('Configuração PostgreSQL');
    expect(operation).not.toHaveBeenCalled();
    expect(warning.mock.calls).toEqual([[JSON.stringify({
      event: 'coop_db_failure', stage: 'configuration', category: 'configuration',
    })]]);
  } finally {
    warning.mockRestore();
    vi.unstubAllEnvs();
  }
});
