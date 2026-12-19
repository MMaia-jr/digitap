import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import { NextRequest } from 'next/server';
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';

const auth = vi.hoisted(() => ({getUser:vi.fn(),account:vi.fn(),presence:vi.fn()}));
vi.mock('@supabase/ssr', () => ({createServerClient: () => ({auth})}));
vi.mock('server-only',()=>({}));
vi.mock(import('../../src/lib/supabase/config.server'), async importOriginal => ({
  ...(await importOriginal()),
  localConfig: () => ({url:'https://synthetic.supabase.co',key:'fixture'}),
}));
vi.mock('../../src/lib/supabase/server', () => ({authCookieOptions:{}}));
vi.mock('../../src/lib/supabase/admin.server', () => ({adminClient:()=>({})}));
vi.mock('../../src/lib/auth/supabase-access.server', () => ({createAccessDependencies:()=>({findAccount:auth.account})}));
vi.mock('../../src/lib/auth/person-access.server', () => ({personStateForUser:auth.presence}));
import { proxy, config } from '../../src/proxy';

const actor='30000000-0000-4000-8000-000000000071';
const allowed={auth_user_id:actor,papel:'publicador',situacao:'ativa',organizacao_id:null};
const origin='https://beta-homolog.digitap.com.br';
const req = (path:string,method='GET',headers:Record<string,string>={},base=origin) => new NextRequest(base+path,{method,headers:{host:new URL(base).host,...headers}});
beforeEach(() => {
  vi.stubEnv('NODE_ENV','production');
  vi.stubEnv('APP_ORIGIN', origin);
  vi.stubEnv('DIGITAP_ACCESS_MODE','invite-only');
  vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
  vi.stubEnv('DIGITAP_BETA_PARTICIPANT_IDS',actor);
  auth.getUser.mockResolvedValue({data:{user:null}});
  auth.account.mockResolvedValue(allowed);
  auth.presence.mockResolvedValue({kind:'ready',person:{sujeito_id:'fixture'}});
});
afterEach(() => { vi.unstubAllEnvs(); vi.resetAllMocks(); });
it.each(['/api/atividades','/api/public/atividades','/api/memorias?publica=1','/api/registros/a/arquivos/b.svg'])(
  'denies %s by default before serving any data', async path => expect((await proxy(req(path))).status).toBe(401));
it('routes an unauthenticated page to the exact configured login origin', async () => {
  const r=await proxy(req('/perfil/privado.jpg'));
  expect(r.status).toBe(307);
  expect(r.headers.get('location')).toBe('https://beta-homolog.digitap.com.br/login');
  expect(JSON.stringify(config.matcher)).not.toContain('jpg');
});
it.each([['/login','GET'],['/auth/confirm','GET'],['/recuperar-acesso','GET'],['/api/auth/login','POST'],
  ['/api/auth/recuperar','POST'],['/api/auth/aceitar-convite','POST'],['/api/auth/redefinir','POST']])(
  'leaves only the enrollment and login entry points usable for %s %s', async (path,method) =>
    expect((await proxy(req(path, method))).headers.get('x-middleware-next')).toBe('1'));
it('rejects methods and auth actions outside the explicit allowlist', async () => {
  expect((await proxy(req('/api/auth/login'))).status).toBe(401);
  expect((await proxy(req('/api/auth/cadastro-pf','POST'))).status).toBe(401);
});
it('does not pass a private request when Supabase fails', async () => {
  auth.getUser.mockRejectedValue(new Error('provider unavailable'));
  const r=await proxy(req('/api/atividades'));
  expect(r.status).toBe(503);
  expect(r.headers.get('cache-control')).toBe('private, no-store');
});
it('lets a confirmed native identity proceed to route-level authorization', async () => {
  auth.getUser.mockResolvedValue({data:{user:{id:actor,email_confirmed_at:'2026-12-18'}}});
  expect((await proxy(req('/api/atividades'))).headers.get('x-middleware-next')).toBe('1');
});
it('preserves the original flow when the Beta perimeter is not explicitly enabled', async () => {
  vi.stubEnv('DIGITAP_BETA_PERIMETER','');
  expect((await proxy(req('/api/public/atividades','GET',{},'https://other.example.invalid'))).headers.get('x-middleware-next')).toBe('1');
});

const confirm=(id=actor)=>auth.getUser.mockResolvedValue({data:{user:{id,email_confirmed_at:'2026-12-18'}}});
it('fails closed on the intended host if either mode flag is absent or incompatible',async()=>{
 for(const [key,value] of [['DIGITAP_BETA_PERIMETER',''],['DIGITAP_ACCESS_MODE','public']]){
  vi.stubEnv(key,value);
  expect((await proxy(req('/login'))).status).toBe(503);
  vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
 }
});
it('fails closed for malformed or missing participant configuration',async()=>{
 vi.stubEnv('DIGITAP_BETA_PARTICIPANT_IDS','not-a-uuid');
 expect((await proxy(req('/login'))).status).toBe(503);
});
it('rejects foreign hostnames with or without untrusted forwarding headers',async()=>{
 for(const base of ['https://some-deployment.vercel.app','https://other.example.invalid']){
  expect((await proxy(req('/login','GET',{'x-forwarded-host':'beta-homolog.digitap.com.br'},base))).status).toBe(421);
 }
 expect((await proxy(req('/login','GET',{host:'other.example.invalid'}))).status).toBe(421);
 expect((await proxy(req('/login','GET',{'x-forwarded-host':'other.example.invalid'}))).status).toBe(421);
});
it('applies the same matching to HEAD, RSC, encoded assets, and image optimization',async()=>{
 for(const url of ['/api/atividades?id=fixture','/api/memorias?_rsc=fixture','/perfil/a.jpg','/api/registros/a/arquivos/fic.png','/_next/image?url=%2Fapi%2Fmemorias&w=64&q=75','/favicon.ico/private'])
  expect(unstable_doesMiddlewareMatch({config,nextConfig:{},url,headers:{rsc:'1'}})).toBe(true);
 expect(unstable_doesMiddlewareMatch({config,nextConfig:{},url:'/_next/static/chunks/fixture.js'})).toBe(false);
 expect((await proxy(req('/api/memorias','HEAD',{rsc:'1'}))).status).toBe(401);
 expect((await proxy(req('/_next/image?url=%2Fapi%2Fmemorias&w=64&q=75'))).status).toBe(404);
});
it('fails closed when the provider returns an error instead of throwing',async()=>{
 auth.getUser.mockResolvedValue({data:{user:null},error:{status:503}});
 expect((await proxy(req('/api/atividades'))).status).toBe(503);
});
it('refuses confirmed visitors outside the pilot and blocks a suspended account with a live cookie',async()=>{
 confirm('30000000-0000-4000-8000-000000000072');
 expect((await proxy(req('/api/atividades'))).status).toBe(403);
 expect(auth.account).not.toHaveBeenCalled();
 confirm();
 auth.account.mockResolvedValue({...allowed,situacao:'bloqueada'});
 expect((await proxy(req('/api/atividades'))).status).toBe(403);
 expect(auth.presence).not.toHaveBeenCalled();
});
it('limits an admitted account without a profile to legitimate enrollment and denies privileged pages',async()=>{
 confirm();
 auth.account.mockResolvedValue(null);
 expect((await proxy(req('/api/atividades'))).status).toBe(403);
 expect((await proxy(req('/cadastro/pessoa-fisica/completar'))).headers.get('x-middleware-next')).toBe('1');
 auth.account.mockResolvedValue(allowed);
 auth.presence.mockResolvedValue({kind:'ready',person:{sujeito_id:'fixture'}});
 expect((await proxy(req('/api/admin/atividades/fixture/publicar','POST'))).status).toBe(403);
 auth.presence.mockResolvedValue({kind:'forbidden'});
 expect((await proxy(req('/api/atividades'))).status).toBe(403);
});

it('uses the HTTP authority when the Next.js listener supplies a local URL', async () => {
  const local = 'http://127.0.0.1:3999';
  expect((await proxy(req('/login', 'GET', {host:new URL(origin).host}, local))).headers.get('x-middleware-next')).toBe('1');
  expect((await proxy(new NextRequest(origin+'/login'))).status).toBe(421);
});

const stableOrigin='https://digitap-beta-fechado-20261116.vercel.app';
it('accepts the configured stable Beta host and redirects private pages to its login',async()=>{
  vi.stubEnv('APP_ORIGIN',stableOrigin);
  expect((await proxy(req('/login','GET',{},stableOrigin))).headers.get('x-middleware-next')).toBe('1');
  const privatePage=await proxy(req('/meu-espaco','GET',{},stableOrigin));
  expect(privatePage.status).toBe(307);
  expect(privatePage.headers.get('location')).toBe(stableOrigin+'/login');
  expect(privatePage.headers.get('cache-control')).toBe('private, no-store');
  expect((await proxy(req('/api/atividades','GET',{},stableOrigin))).status).toBe(401);
});
it('rejects the temporary host on a stable deployment and the stable host on a temporary deployment',async()=>{
  vi.stubEnv('APP_ORIGIN',stableOrigin);
  expect((await proxy(req('/login'))).status).toBe(421);
  expect((await proxy(req('/login','GET',{'x-forwarded-host':new URL(origin).host},stableOrigin))).status).toBe(421);
  vi.stubEnv('APP_ORIGIN',origin);
  expect((await proxy(req('/login','GET',{},stableOrigin))).status).toBe(421);
});
it('fails closed on the stable host if the closed Beta flag is missing',async()=>{
  vi.stubEnv('APP_ORIGIN',stableOrigin);
  vi.stubEnv('DIGITAP_BETA_PERIMETER','');
  expect((await proxy(req('/login','GET',{},stableOrigin))).status).toBe(503);
});
it('denies a non-Beta origin before calling Auth in a closed deployment',async()=>{
  const wrong='https://digitap.com.br';
  vi.stubEnv('APP_ORIGIN',wrong);
  expect((await proxy(req('/login','GET',{},wrong))).status).toBe(503);
  expect(auth.getUser).not.toHaveBeenCalled();
});
