import { randomUUID } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { POST } from '../../src/app/api/beta/codex/gpt-daily/consent/route';

const f = vi.hoisted(() => ({
  config: { projectId: '', groupId: '', activityId: '' },
  getClaims: vi.fn(),
  getUser: vi.fn(),
  details: vi.fn(),
  approve: vi.fn(),
  query: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/discussions/codex-config', async importOriginal => ({
  ...await importOriginal<typeof import('../../src/lib/discussions/codex-config')>(),gptDailyMcpEnabled:()=>true,
}));
vi.mock('../../src/lib/supabase/server', () => ({ userClient: async () => ({auth:{
  getClaims:f.getClaims, getUser:f.getUser, oauth:{getAuthorizationDetails:f.details,approveAuthorization:f.approve},
}})}));
vi.mock('../../src/lib/discussions/coop-browser-admission.server', () => ({browserAdmissionScope:()=>f.config}));
vi.mock('../../src/lib/supabase/config.server', () => ({
  appOrigin: ()=>'https://fixture.example.test',
  localConfig: () => ({url:'https://auth.example.test',key:'synthetic-publishable-key'}),
}));
vi.mock('../../src/lib/database.server', () => ({
  withCooperationTransaction: (run:(db:unknown)=>unknown) => run({query:f.query}),
}));

it('binds consent only with the original cookie, the verified provider subject and the exact registered OAuth client', async () => {
  const origin = 'https://fixture.example.test';
  const redirect = 'https://provider.example.test/callback';
  const authorization = randomUUID();
  const subject = randomUUID();
  const client = randomUUID();
  const session = randomUUID();
  const pin = { bindingId:randomUUID(),requestId:randomUUID(),participantId:randomUUID(),
    projectId:randomUUID(),groupId:randomUUID(),activityId:randomUUID(),mandateId:randomUUID(),
    agent:'GPT',purpose:'cooperar',expiresAt:new Date(Date.now()+60000).toISOString() };
  Object.assign(f.config,{projectId:pin.projectId,groupId:pin.groupId,activityId:pin.activityId});
  vi.stubEnv('DIGITAP_GPT_DAILY_OAUTH_CLIENT_ID',client);
  vi.stubEnv('DIGITAP_GPT_DAILY_OAUTH_REDIRECT',redirect);
  vi.stubEnv('DIGITAP_GPT_DAILY_CONNECTION_KEY','e'.repeat(64));
  vi.stubEnv('DIGITAP_GPT_DAILY_PURPOSE',pin.purpose);
  f.getClaims.mockResolvedValue({data:{claims:{iss:'https://auth.example.test/auth/v1',sub:subject,
    session_id:session,is_anonymous:false,exp:Math.floor(Date.now()/1000)+60}}});
  f.getUser.mockResolvedValue({data:{user:{id:subject}}});
  const details = { authorization_id:authorization,client:{id:client},user:{id:subject},redirect_uri:redirect,scope:'openid' };
  const acts:string[]=[];
  f.query.mockImplementation(async (_sql:string,[action, , dbSubject, dbSession, digest]:unknown[])=>{
    expect(dbSubject).toBe(subject);
    expect(dbSession).toBe(session);
    acts.push(String(action));
    if (action==='origin'||action==='bind') expect(digest).toMatch(/^[a-f0-9]{64}$/);
    return {rows:[{result:action==='origin'?{...pin,active:true}:action==='bind'?{associated:true}:null}]};
  });
  f.approve.mockImplementation(async () => {
    acts.push('approve');
    return {data:{redirect_url:redirect+'?code=synthetic&state=synthetic'}};
  });
  const request = (from=origin, cookie='__Host-digitap-coop-remember='+'b'.repeat(64)) => new Request(
    origin+'/api/beta/codex/gpt-daily/consent',{method:'POST',headers:{host:'fixture.example.test',
      origin:from,cookie,'content-type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({authorization_id:authorization})});
  try {
    expect((await POST(request('https://other.example.test'))).status).toBe(403);
    expect((await POST(request(origin,''))).status).toBe(401);
    f.details.mockResolvedValue({data:{...details,client:{id:randomUUID()}}});
    expect((await POST(request())).status).toBe(403);
    expect(acts).toEqual([]);
    f.details.mockResolvedValue({data:details});
    const response = await POST(request());
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(redirect+'?code=synthetic&state=synthetic');
    expect(acts).toEqual(['origin','find','bind','approve']);
  } finally {
    vi.unstubAllEnvs();
  }
});
