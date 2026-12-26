import { beforeEach, expect, it, vi } from 'vitest';
vi.mock('server-only',()=>({}));
const calls=vi.hoisted(()=>({
  request:vi.fn(),status:vi.fn(),claim:vi.fn(),list:vi.fn(),decide:vi.fn(),
}));
vi.mock('../../src/lib/discussions/coop-browser-admission.server',()=>({
  browserAdmissionScope:()=>({ownerId:'11111111-1111-4111-8111-111111111111',
    projectId:'22222222-2222-4222-8222-222222222222',groupId:'33333333-3333-4333-8333-333333333333',
    activityId:'44444444-4444-4444-8444-444444444444'}),
  requestBrowserAdmission:calls.request,browserAdmissionStatus:calls.status,
  claimBrowserAdmission:calls.claim,listBrowserAdmissions:calls.list,decideBrowserAdmission:calls.decide,
}));
vi.mock('../../src/lib/supabase/config.server',()=>({appOrigin:()=> 'https://beta.example.invalid'}));
import * as ingress from '../../src/app/api/beta/coop-ingress/route';
import * as owner from '../../src/app/meu-espaco/beta/coop/route';

const origin='https://beta.example.invalid';
const request=(path:string,init:RequestInit={})=>{
  const headers=new Headers(init.headers);headers.set('host','beta.example.invalid');
  return new Request(origin+path,{...init,headers});
};
beforeEach(()=>{vi.clearAllMocks();calls.request.mockResolvedValue({id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',status:'pending'});
  calls.status.mockResolvedValue({status:'unavailable'});
  calls.claim.mockResolvedValue({agent:'Muse/TxAI',expiresAt:new Date(Date.now()+300_000).toISOString()});
  calls.list.mockResolvedValue({requests:[],sources:[],relations:[]});calls.decide.mockResolvedValue({status:'approved'});});

it('GET de ingresso não solicita nem concede autoridade',async()=>{
  const response=await ingress.GET(request('/api/beta/coop-ingress'));
  expect(response.status).toBe(200);
  expect(await response.text()).toContain('Solicitar ingresso');
  expect(calls.request).not.toHaveBeenCalled();expect(calls.claim).not.toHaveBeenCalled();
});

it('POST de ingresso gera cookie restrito e exibe só correlação, sem bearer no corpo',async()=>{
  const response=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({action:'request',agent:'Muse/TxAI'})}));
  expect(response.status).toBe(202);
  const cookie=response.headers.get('set-cookie')!;
  expect(cookie).toMatch(/^__Host-digitap-coop-pending=[a-f0-9]{64}; Path=\/; HttpOnly; Secure; SameSite=Strict; Max-Age=600$/);
  expect(await response.text()).not.toContain(cookie.split('=')[1].split(';')[0]);
  expect(calls.request).toHaveBeenCalledTimes(1);
  expect(calls.claim).not.toHaveBeenCalled();
});

it('POST repetido da mesma sessão não reserva outro pedido',async()=>{
  calls.status.mockResolvedValue({id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',agent:'Muse/TxAI',status:'pending'});
  const response=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',
      cookie:'__Host-digitap-coop-pending='+ 'a'.repeat(64)},
    body:new URLSearchParams({action:'request',agent:'Muse/TxAI'})}));
  expect(response.status).toBe(202);expect(response.headers.get('set-cookie')).toBeNull();
  expect(calls.request).not.toHaveBeenCalled();
});

it('outra sessão e origem cruzada não reivindicam concessão',async()=>{
  const noCookie=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({action:'claim'})}));
  const otherOrigin=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin:'https://other.invalid','content-type':'application/x-www-form-urlencoded',
      cookie:'__Host-digitap-coop-pending='+ 'a'.repeat(64)},body:new URLSearchParams({action:'claim'})}));
  expect(noCookie.status).toBe(401);expect(otherOrigin.status).toBe(403);
  expect(calls.claim).not.toHaveBeenCalled();
});

it('claim aprovado ainda exige que a sessão corresponda ao pedido persistido',async()=>{
  calls.status.mockResolvedValue({id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',agent:'Muse/TxAI',status:'approved'});
  const response=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',
      cookie:'__Host-digitap-coop-pending='+ 'a'.repeat(64)},body:new URLSearchParams({action:'claim'})}));
  expect(response.status).toBe(200);
  expect(response.headers.get('set-cookie')).toContain('Path=/api/beta/codex; HttpOnly; Secure; SameSite=Strict');
  expect(calls.claim).toHaveBeenCalledTimes(1);
  expect(await response.text()).not.toContain('a'.repeat(64));
});

it('titular precisa de sessão e confirmação CSRF para decidir',async()=>{
  const view=await owner.GET(request('/meu-espaco/beta/coop'));
  expect(view.status).toBe(200);
  expect(await view.clone().text()).toContain('/dashboard/projetos/22222222-2222-4222-8222-222222222222/conversa?grupo=33333333-3333-4333-8333-333333333333&amp;atividade=44444444-4444-4444-8444-444444444444');
  const csrf=view.headers.get('set-cookie')!.match(/csrf=([a-f0-9]{64})/)![1];
  const denied=await owner.POST(request('/meu-espaco/beta/coop',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({action:'deny',id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',csrf})}));
  expect(denied.status).toBe(403);expect(calls.decide).not.toHaveBeenCalled();
  const accepted=await owner.POST(request('/meu-espaco/beta/coop',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:view.headers.get('set-cookie')!.split(';')[0]},
    body:new URLSearchParams({action:'deny',id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',csrf})}));
  expect(accepted.status).toBe(303);expect(calls.decide).toHaveBeenCalledTimes(1);
});
