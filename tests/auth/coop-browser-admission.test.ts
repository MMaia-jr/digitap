import { beforeEach, expect, it, vi } from 'vitest';
import { ActivityError } from '../../src/lib/activities/domain';
vi.mock('server-only',()=>({}));
const calls=vi.hoisted(()=>({
  request:vi.fn(),status:vi.fn(),claim:vi.fn(),rememberedStatus:vi.fn(),renew:vi.fn(),list:vi.fn(),decide:vi.fn(),
}));
vi.mock('../../src/lib/discussions/coop-browser-admission.server',()=>({
  browserAdmissionScope:()=>({ownerId:'11111111-1111-4111-8111-111111111111',
    projectId:'22222222-2222-4222-8222-222222222222',groupId:'33333333-3333-4333-8333-333333333333',
    activityId:'44444444-4444-4444-8444-444444444444'}),
  requestBrowserAdmission:calls.request,browserAdmissionStatus:calls.status,
  claimBrowserAdmission:calls.claim,rememberedBrowserStatus:calls.rememberedStatus,
  renewBrowserAdmission:calls.renew,
  listBrowserAdmissions:calls.list,decideBrowserAdmission:calls.decide,
}));
vi.mock('../../src/lib/supabase/config.server',()=>({appOrigin:()=> 'https://beta.example.invalid'}));
import * as ingress from '../../src/app/api/beta/coop-ingress/route';
import * as owner from '../../src/app/meu-espaco/beta/coop/route';

const origin='https://beta.example.invalid';
const request=(path:string,init:RequestInit={})=>{
  const headers=new Headers(init.headers);headers.set('host','beta.example.invalid');
  return new Request(origin+path,{...init,headers});
};

it('painel aceita URL interna do deployment somente com autoridade HTTP canônica',async()=>{
  const internal='https://deployment.example.invalid/meu-espaco/beta/coop';
  const canonicalHeaders={host:'beta.example.invalid','x-forwarded-host':'beta.example.invalid'};
  const view=await owner.GET(new Request(internal,{headers:canonicalHeaders}));
  expect(view.status).toBe(200);
  expect((await owner.GET(new Request(internal,{headers:{host:'deployment.example.invalid'}}))).status).toBe(404);
  expect((await owner.GET(new Request(internal,{headers:{...canonicalHeaders,'x-forwarded-host':'deployment.example.invalid'}}))).status).toBe(404);
  expect((await owner.GET(new Request(internal+'?next=other',{headers:canonicalHeaders}))).status).toBe(404);
  const sessionCookie=view.headers.get('set-cookie')!.split(';')[0];
  const body=new URLSearchParams({action:'deny',id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',csrf:sessionCookie.split('=')[1]});
  expect((await owner.POST(new Request(internal,{method:'POST',headers:{...canonicalHeaders,
    origin,'content-type':'application/x-www-form-urlencoded',cookie:sessionCookie},body}))).status).toBe(303);
  expect((await owner.POST(new Request(internal,{method:'POST',headers:{...canonicalHeaders,
    origin:'https://deployment.example.invalid','content-type':'application/x-www-form-urlencoded',cookie:sessionCookie},body}))).status).toBe(403);
});
async function entrySession(){
  const response=await ingress.GET(request('/api/beta/coop-ingress'));
  const body=await response.text();
  return {cookie:response.headers.get('set-cookie')!.split(';')[0],
    csrf:body.match(/name="csrf" value="([a-f0-9]{64})"/)![1],body};
}
beforeEach(()=>{vi.clearAllMocks();calls.request.mockResolvedValue({id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',status:'pending'});
  calls.status.mockResolvedValue({status:'unavailable'});
  calls.claim.mockResolvedValue({agent:'Muse/TxAI',expiresAt:new Date(Date.now()+300_000).toISOString()});
  calls.renew.mockResolvedValue({agent:'Muse/TxAI',expiresAt:new Date(Date.now()+900_000).toISOString(),remembered:true});
  calls.rememberedStatus.mockResolvedValue(true);
  calls.list.mockResolvedValue({activityTitle:'Cooperação para desenvolver o DigItap',requests:[],sources:[],relations:[],continuations:[]});calls.decide.mockResolvedValue({status:'approved'});});

it('GET de ingresso não solicita nem concede autoridade',async()=>{
  const session=await entrySession();
  expect(session.body).toContain('Solicitar ingresso');
  expect(session.body).toContain('<option>GPT</option>');
  expect(session.cookie).toMatch(/^__Host-digitap-coop-pending=[a-f0-9]{64}$/);
  const response=await ingress.GET(request('/api/beta/coop-ingress'));
  expect(response.headers.get('set-cookie')).toContain('Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=7200');
  expect(session.body).not.toContain(session.cookie.split('=')[1]);
  expect(calls.request).not.toHaveBeenCalled();expect(calls.claim).not.toHaveBeenCalled();
});

it('GPT solicita pela própria sessão e o titular vê o escopo sem misturar fontes Muse',async()=>{
  const session=await entrySession();
  const pending=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:session.cookie},
    body:new URLSearchParams({action:'request',agent:'GPT',csrf:session.csrf})}));
  expect(pending.status).toBe(202);
  expect(calls.request).toHaveBeenCalledWith(expect.anything(),'GPT',session.cookie.split('=')[1]);
  calls.list.mockResolvedValue({activityTitle:'Desenvolvimento',requests:[{id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    agent:'GPT',status:'pending',claim_deadline:new Date(Date.now()+60_000)}],sources:[],relations:[],
    continuations:[{id:'77777777-7777-4777-8777-777777777777',text:'Par Muse antigo',requester:'Muse/TxAI'}]});
  const view=await owner.GET(request('/meu-espaco/beta/coop'));
  const html=await view.text();
  expect(html).toContain('GPT quer participar');
  expect(html).toContain('Criar solicitações próprias');
  expect(html).toContain('Permitir propor trabalho por 24 horas');
  expect(html).not.toContain('Par Muse antigo');
  expect(html).not.toContain('Permitir voltar a este trabalho');
});

it('POST de ingresso exige cookie e token de formulário, sem bearer no corpo',async()=>{
  const session=await entrySession();
  const response=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:session.cookie},
    body:new URLSearchParams({action:'request',agent:'Muse/TxAI',csrf:session.csrf})}));
  expect(response.status).toBe(202);
  expect(response.headers.get('set-cookie')).toContain(session.cookie+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=7200');
  expect(await response.text()).not.toContain(session.cookie.split('=')[1]);
  expect(calls.request).toHaveBeenCalledTimes(1);
  expect(calls.claim).not.toHaveBeenCalled();
});

it('POST repetido da mesma sessão não reserva outro pedido',async()=>{
  const session=await entrySession();
  calls.status.mockResolvedValue({id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',agent:'Muse/TxAI',status:'pending'});
  const response=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',
      cookie:session.cookie},
    body:new URLSearchParams({action:'request',agent:'Muse/TxAI',csrf:session.csrf})}));
  expect(response.status).toBe(202);expect(response.headers.get('set-cookie')).toContain(session.cookie+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=7200');
  expect(calls.request).not.toHaveBeenCalled();
});

it('outra sessão e origem cruzada sem token não reivindicam concessão',async()=>{
  const session=await entrySession();
  const noCookie=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({action:'claim',csrf:session.csrf})}));
  const otherOrigin=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin:'https://other.invalid','content-type':'application/x-www-form-urlencoded',
      cookie:session.cookie},body:new URLSearchParams({action:'claim',csrf:'0'.repeat(64)})}));
  expect(noCookie.status).toBe(401);expect(otherOrigin.status).toBe(403);
  expect(calls.claim).not.toHaveBeenCalled();
});

it('cliente que reescreve Origin só pode pedir ingresso com cookie e token do host canônico',async()=>{
  const session=await entrySession();
  const response=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin:'https://other.invalid','sec-fetch-site':'cross-site',
      'content-type':'application/x-www-form-urlencoded',cookie:session.cookie},
    body:new URLSearchParams({action:'request',agent:'Muse/TxAI',csrf:session.csrf})}));
  expect(response.status).toBe(202);
  expect(calls.request).toHaveBeenCalledTimes(1);
});

it('token de outra sessão e host diferente não criam pedido',async()=>{
  const first=await entrySession();
  const second=await entrySession();
  const otherSession=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{'content-type':'application/x-www-form-urlencoded',cookie:second.cookie},
    body:new URLSearchParams({action:'request',agent:'Muse/TxAI',csrf:first.csrf})}));
  const otherHost=new Request(origin+'/api/beta/coop-ingress',{method:'POST',
    headers:{host:'other.invalid','content-type':'application/x-www-form-urlencoded',cookie:first.cookie},
    body:new URLSearchParams({action:'request',agent:'Muse/TxAI',csrf:first.csrf})});
  const wrongTarget=await ingress.POST(otherHost);
  expect(otherSession.status).toBe(403);expect(wrongTarget.status).toBe(403);
  expect(calls.request).not.toHaveBeenCalled();
});

it('claim aprovado ainda exige que a sessão corresponda ao pedido persistido',async()=>{
  const session=await entrySession();
  calls.status.mockResolvedValue({id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',agent:'Muse/TxAI',status:'approved'});
  const response=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',
      cookie:session.cookie},body:new URLSearchParams({action:'claim',csrf:session.csrf})}));
  expect(response.status).toBe(200);
  expect(response.headers.get('set-cookie')).toContain('Path=/api/beta/codex; HttpOnly; Secure; SameSite=Strict');
  expect(calls.claim).toHaveBeenCalledTimes(1);
  expect(await response.text()).not.toContain(session.cookie.split('=')[1]);
});

it('resposta Codex tem um turno de trabalho, sem herdar o prazo da mensagem salva',async()=>{
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const source='77777777-7777-4777-8777-777777777777';
  calls.list.mockResolvedValue({activityTitle:'Desenvolvimento',requests:[{id,agent:'Codex',status:'pending',
    claim_deadline:new Date(Date.now()+60_000)}],sources:[{id:source,author:'GPT',text:'Proposta salva',
    created_at:new Date(Date.now()-86_400_000)}],relations:[],continuations:[]});
  const view=await owner.GET(request('/meu-espaco/beta/coop'));
  const html=await view.text();
  expect(html).toContain('Permitir respostas por 24 horas');
  expect(html).toContain('Você pode revogar a qualquer momento');
  expect(html).toContain('name="minutes" value="1440"');
  const csrf=view.headers.get('set-cookie')!.match(/csrf=([a-f0-9]{64})/)![1];
  const response=await owner.POST(request('/meu-espaco/beta/coop',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',
      cookie:view.headers.get('set-cookie')!.split(';')[0]},
    body:new URLSearchParams({action:'approve',id,source,minutes:'1440',remembered:'yes',csrf})}));
  expect(response.status).toBe(303);
  expect(calls.decide).toHaveBeenCalledWith(expect.anything(),id,'approve',source,1440,
    undefined,undefined,true);
});

it('cookie Codex acompanha o mandato de resposta sem ampliar o do participante',async()=>{
  const session=await entrySession();
  calls.status.mockResolvedValue({id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',agent:'Codex',status:'approved'});
  calls.claim.mockResolvedValue({agent:'Codex',expiresAt:new Date(Date.now()+28_800_000).toISOString()});
  const response=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:session.cookie},
    body:new URLSearchParams({action:'claim',csrf:session.csrf})}));
  expect(response.status).toBe(200);
  const age=Number(response.headers.get('set-cookie')!.match(/Max-Age=(\d+)/)![1]);
  expect(age).toBeGreaterThan(7*3600);
  expect(age).toBeLessThanOrEqual(28800);
});

it('sessão aprovada por 24 horas permanece restrita ao vencimento do servidor',async()=>{
  const session=await entrySession();
  calls.status.mockResolvedValue({id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',agent:'GPT',status:'approved'});
  calls.claim.mockResolvedValue({agent:'GPT',expiresAt:new Date(Date.now()+86_400_000).toISOString(),
    rememberedSecret:'b'.repeat(64),daily:true});
  const response=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:session.cookie},
    body:new URLSearchParams({action:'claim',csrf:session.csrf})}));
  expect(response.status).toBe(200);
  expect(response.headers.getSetCookie().some(value=>value.startsWith('__Secure-digitap-coop='))).toBe(false);
  const remembered=response.headers.getSetCookie().find(value=>value.startsWith('__Host-digitap-coop-remember='))!;
  expect(remembered).toContain('HttpOnly; Secure; SameSite=Strict');
  const age=Number(remembered.match(/Max-Age=(\d+)/)![1]);
  expect(age).toBeGreaterThan(86_390);expect(age).toBeLessThanOrEqual(86_400);
  expect(await response.text()).not.toContain('b'.repeat(64));
});

it('titular precisa de sessão e confirmação CSRF para decidir',async()=>{
  const view=await owner.GET(request('/meu-espaco/beta/coop'));
  expect(view.status).toBe(200);
  expect(view.headers.get('referrer-policy')).toBe('same-origin');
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

it('Codex exercita a renovação HTTP completa do mesmo cliente sem novo pedido ao titular',async()=>{
  const original=await entrySession();
  calls.status.mockResolvedValue({id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',agent:'Muse/TxAI',status:'approved'});
  calls.claim.mockResolvedValue({agent:'Muse/TxAI',expiresAt:new Date(Date.now()+300_000).toISOString(),rememberedSecret:'b'.repeat(64)});
  const claimed=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:original.cookie},
    body:new URLSearchParams({action:'claim',csrf:original.csrf})}));
  expect(claimed.status).toBe(200);
  const remembered=claimed.headers.getSetCookie().find(value=>value.startsWith('__Host-digitap-coop-remember='))!.split(';')[0];
  expect(remembered.split('=')[1]).not.toBe(original.cookie.split('=')[1]);
  calls.claim.mockResolvedValue({agent:'Muse/TxAI',expiresAt:new Date(Date.now()+300_000).toISOString(),rememberedSecret:undefined});
  const repeated=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:original.cookie},
    body:new URLSearchParams({action:'claim',csrf:original.csrf})}));
  expect(repeated.status).toBe(200);
  expect(repeated.headers.getSetCookie().some(value=>value.startsWith('__Host-digitap-coop-remember='))).toBe(false);
  const next=await ingress.GET(request('/api/beta/coop-ingress',{headers:{cookie:remembered}}));
  expect(await next.clone().text()).toContain('Continuar trabalho');
  const pending=next.headers.get('set-cookie')!.split(';')[0];
  const nextCsrf=(await next.text()).match(/name="csrf" value="([a-f0-9]{64})"/)![1];
  expect(pending).not.toBe(original.cookie);
  const renewed=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:`${remembered}; ${pending}`},
    body:new URLSearchParams({action:'renew',csrf:nextCsrf})}));
  expect(renewed.status).toBe(200);
  expect(calls.renew).toHaveBeenCalledWith(expect.anything(),remembered.split('=')[1],pending.split('=')[1]);
  expect(calls.request).not.toHaveBeenCalled();
  expect(calls.decide).not.toHaveBeenCalled();
});

it('a renovação recusa outra sessão, CSRF errado e relação revogada',async()=>{
  const original=await entrySession();
  const remembered=`__Host-digitap-coop-remember=${'a'.repeat(64)}`;
  const noClient=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:original.cookie},
    body:new URLSearchParams({action:'renew',csrf:original.csrf})}));
  expect(noClient.status).toBe(401);
  const wrongCsrf=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:`${original.cookie}; ${remembered}`},
    body:new URLSearchParams({action:'renew',csrf:'0'.repeat(64)})}));
  expect(wrongCsrf.status).toBe(403);
  calls.renew.mockRejectedValue(new ActivityError(404,'Admissão indisponível.'));
  const revoked=await ingress.POST(request('/api/beta/coop-ingress',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:`${original.cookie}; ${remembered}`},
    body:new URLSearchParams({action:'renew',csrf:original.csrf})}));
  expect(revoked.status).toBe(404);
  expect(calls.renew).toHaveBeenCalledTimes(1);
  calls.rememberedStatus.mockResolvedValue(false);
  const ended=await ingress.GET(request('/api/beta/coop-ingress',{headers:{cookie:remembered}}));
  expect(await ended.text()).toContain('A relação deste cliente terminou');
  expect(ended.headers.getSetCookie()).toContainEqual(expect.stringContaining('__Host-digitap-coop-remember=;'));
});

it('titular aprova em um ato com fonte vinculada e escolha explícita do par',async()=>{
  const answer='77777777-7777-4777-8777-777777777777';
  calls.list.mockResolvedValue({activityTitle:'Cooperação para desenvolver o DigItap',requests:[{id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',agent:'Muse/TxAI',status:'pending',
    created_at:new Date(),claim_deadline:new Date(Date.now()+60_000),continuation_id:null,remembered:false}],
    sources:[],relations:[],continuations:[{id:answer,text:'Resposta Codex autorizável',requester:'Muse/TxAI'}]});
  const view=await owner.GET(request('/meu-espaco/beta/coop'));
  const html=await view.text();
  expect(html).toContain('Sua aprovação fica registrada aqui automaticamente');
  expect(html).toContain('name="source" value="inline"');
  expect(html).toContain('Você não precisa escrever uma mensagem');
  expect(html).toContain('Permitir continuar por 24 horas');
  expect(html).not.toContain('name="continuation" required');
  expect(html).toContain(`value="${answer}"`);
  expect(html).toContain('name="remembered"');
  const csrf=view.headers.get('set-cookie')!.match(/csrf=([a-f0-9]{64})/)![1];
  const headers={origin,'content-type':'application/x-www-form-urlencoded',cookie:view.headers.get('set-cookie')!.split(';')[0]};
  const incomplete=await owner.POST(request('/meu-espaco/beta/coop',{method:'POST',headers,
    body:new URLSearchParams({action:'approve',id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',csrf,source:'inline',continuation:'',minutes:'15',remembered:'yes'})}));
  expect(incomplete.status).toBe(422);
  const omitted=await owner.POST(request('/meu-espaco/beta/coop',{method:'POST',headers,
    body:new URLSearchParams({action:'approve',id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',csrf,source:'inline',minutes:'5'})}));
  expect(omitted.status).toBe(422);
  expect(calls.decide).not.toHaveBeenCalled();
  const accepted=await owner.POST(request('/meu-espaco/beta/coop',{method:'POST',headers,
    body:new URLSearchParams({action:'approve',id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',csrf,source:'inline',continuation:answer,minutes:'15',remembered:'yes'})}));
  expect(accepted.status).toBe(303);
  expect(calls.decide).toHaveBeenCalledWith(expect.anything(),'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'approve','inline',15,undefined,answer,true);
});

it('relação ativa permanece revogável quando seu pedido não consta entre os recentes',async()=>{
  const requestId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  calls.list.mockResolvedValue({activityTitle:'Cooperação para desenvolver o DigItap',requests:[],sources:[],continuations:[],
    relations:[{id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',agent:'Muse/TxAI',subject:'cliente autorizado',request_id:requestId,remembered_eligible:false,active_mandate:false},
      {id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',agent:'Muse/TxAI',subject:'navegador lembrado',request_id:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',remembered_eligible:true,active_mandate:false}]});
  const response=await owner.GET(request('/meu-espaco/beta/coop'));
  const html=await response.text();
  expect(html).toContain('Vínculos que você pode cancelar');
  expect(html).toContain('Vínculo registrado, sem acesso vigente ou retorno automático confirmado');
  expect(html).toContain('usando a comprovação do mesmo cliente');
  expect(html).toContain(`name="id" value="${requestId}"`);
  expect(html).toContain('value="revokeRelation"');
});

it('painel distingue pedido pendente, mandato vigente e revogação em linguagem simples',async()=>{
  const now=Date.now();
  calls.list.mockResolvedValue({activityTitle:'Desenvolvimento',sources:[],relations:[],continuations:[],requests:[
    {id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',agent:'Muse/TxAI',status:'pending',claim_deadline:new Date(now+60_000)},
    {id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',agent:'Codex',status:'approved',claim_deadline:new Date(now-60_000),claimed_at:new Date(now-30_000),mandate_expires:new Date(now+300_000)},
    {id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',agent:'Muse/TxAI',status:'revoked',claim_deadline:new Date(now-60_000)},
  ]});
  const response=await owner.GET(request('/meu-espaco/beta/coop'));
  const html=await response.text();
  expect(html).toContain('Aguardando sua aprovação');
  expect(html).toContain('Acesso vigente até');
  expect(html).toContain('(Brasília)');
  expect(html).toContain('Revogada');
  expect(html).toContain('Dados para conferência');
  expect(html).toContain('/coop-owner.css');
  expect(html).not.toContain('name="source" required');
});

it('painel mostra o mandato diário e não afirma acesso sem mandato confirmado',async()=>{
  const now=Date.now();
  calls.list.mockResolvedValue({activityTitle:'Desenvolvimento',sources:[],relations:[],continuations:[],requests:[
    {id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',agent:'GPT',status:'approved',approved_minutes:1440,
      claim_deadline:new Date(now-60_000),claimed_at:new Date(now-50_000),
      decided_at:new Date(now-70_000),mandate_expires:new Date(now-10_000),daily_expires:new Date(now+86_000_000)},
    {id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',agent:'Codex',status:'approved',approved_minutes:1440,
      claim_deadline:new Date(now-60_000),claimed_at:new Date(now-50_000),
      decided_at:new Date(now-70_000),mandate_expires:new Date(now-10_000),daily_expires:null},
    {id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',agent:'Muse/TxAI',status:'approved',approved_minutes:1440,
      claim_deadline:new Date(now-60_000),claimed_at:new Date(now-50_000),
      decided_at:new Date(now-70_000),mandate_expires:new Date(now+600_000),
      daily_expires:new Date(now+86_000_000),daily_revoked:new Date(now-1000)},
  ]});
  const html=await (await owner.GET(request('/meu-espaco/beta/coop'))).text();
  expect(html).toContain('Cooperação autorizada por 24 horas; sem nova aprovação por tarefa');
  expect(html).toContain('Participação ainda não verificada');
  expect(html).toContain('Revogada');
  expect(html).not.toContain('Acesso vigente');
});

it('mostra texto completo antes do clique e reconcilia aprovação de retorno incerto',async()=>{
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',answer='77777777-7777-4777-8777-777777777777';
  const full='Resposta Codex '+ 'texto autorizado '.repeat(20);
  calls.list.mockResolvedValue({activityTitle:'Desenvolvimento',requests:[{id,agent:'Muse/TxAI',status:'pending',claim_deadline:new Date(Date.now()+60_000)}],
    sources:[],relations:[],continuations:[{id:answer,text:full,requester:'Muse/TxAI'}]});
  const view=await owner.GET(request('/meu-espaco/beta/coop'));
  const html=await view.text();
  expect(html).toContain('Ler a mensagem completa antes de decidir');
  expect(html).toContain(full);
  const csrf=view.headers.get('set-cookie')!.match(/csrf=([a-f0-9]{64})/)![1];
  const headers={origin,'content-type':'application/x-www-form-urlencoded',cookie:view.headers.get('set-cookie')!.split(';')[0]};
  calls.decide.mockRejectedValue(new Error('commit response lost'));
  calls.list.mockResolvedValue({activityTitle:'Desenvolvimento',requests:[{id,agent:'Muse/TxAI',status:'approved',claim_deadline:new Date(Date.now()+60_000),
    approved_minutes:15,purpose:'revisar',continuation_id:answer,source_id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',remembered:true}],sources:[],relations:[],continuations:[]});
  const committed=await owner.POST(request('/meu-espaco/beta/coop',{method:'POST',headers,
    body:new URLSearchParams({action:'approve',id,csrf,source:'inline',continuation:answer,minutes:'15',remembered:'yes'})}));
  expect(committed.status).toBe(303);
  expect(calls.decide).toHaveBeenCalledTimes(1);
  calls.list.mockRejectedValue(new Error('readback unavailable'));
  const uncertain=await owner.POST(request('/meu-espaco/beta/coop',{method:'POST',headers,
    body:new URLSearchParams({action:'approve',id,csrf,source:'inline',continuation:answer,minutes:'15',remembered:'yes'})}));
  expect(uncertain.status).toBe(503);
  expect(await uncertain.text()).toContain('Ela pode ter sido registrada');
  calls.list.mockResolvedValue({activityTitle:'Desenvolvimento',requests:[{id,agent:'Muse/TxAI',status:'revoked',binding_id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc'}],
    relations:[{id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',request_id:id}],sources:[],continuations:[]});
  const relationStillPresent=await owner.POST(request('/meu-espaco/beta/coop',{method:'POST',headers,
    body:new URLSearchParams({action:'revokeRelation',id,csrf})}));
  expect(relationStillPresent.status).toBe(409);
  expect(await relationStillPresent.text()).toContain('revogado');
});


it('sessão diária ativa informa continuidade sem botão de renovação manual',async()=>{
  calls.rememberedStatus.mockResolvedValue({daily:true,expiresAt:new Date(Date.now()+86_000_000).toISOString()});
  const response=await ingress.GET(request('/api/beta/coop-ingress',{headers:{
    cookie:'__Host-digitap-coop-remember='+ 'a'.repeat(64)}}));
  const html=await response.text();
  expect(html).not.toContain('value="renew"');
  expect(html).not.toContain('Solicitar ingresso');
  expect(calls.request).not.toHaveBeenCalled();
});


it('admissão Codex por atividade oferece aprovação sem contribuição anterior',async()=>{
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  calls.list.mockResolvedValue({activityTitle:'Desenvolvimento',requests:[{id,agent:'Codex',status:'pending',
    claim_deadline:new Date(Date.now()+60_000)}],sources:[],relations:[],continuations:[]});
  const view=await owner.GET(request('/meu-espaco/beta/coop'));
  const html=await view.text();
  expect(html).toContain('Permitir propor trabalho por 24 horas');
  expect(html).toContain('Permitir responder por 24 horas');
  expect(html).toContain('Não precisa existir uma tarefa agora');
  expect(html).not.toContain('Nenhuma ação necessária neste pedido');
  const csrf=view.headers.get('set-cookie')!.match(/csrf=([a-f0-9]{64})/)![1];
  const response=await owner.POST(request('/meu-espaco/beta/coop',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:view.headers.get('set-cookie')!.split(';')[0]},
    body:new URLSearchParams({action:'approve',id,source:'inline',continuation:'new',minutes:'1440',remembered:'yes',csrf})}));
  expect(response.status).toBe(303);
  expect(calls.decide).toHaveBeenCalledWith(expect.anything(),id,'approve','inline',1440,undefined,'new',true);
});


it('finalidade escolhida no painel não pode ser trocada numa aprovação incerta',async()=>{
  const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  calls.list.mockResolvedValue({activityTitle:'Desenvolvimento',requests:[{id,agent:'GPT',status:'approved',
    approved_minutes:1440,remembered:true,continuation_id:null,source_id:'77777777-7777-4777-8777-777777777777',
    purpose:'solicitar',claim_deadline:new Date(Date.now()+60_000)}],sources:[],relations:[],continuations:[]});
  const view=await owner.GET(request('/meu-espaco/beta/coop'));
  const html=await view.text();
  expect(html).toContain('Escopo registrado: propor trabalho e revisar respostas');
  const csrf=view.headers.get('set-cookie')!.match(/csrf=([a-f0-9]{64})/)![1];
  calls.decide.mockRejectedValue(new Error('resposta incerta'));
  const post=(continuation:string)=>owner.POST(request('/meu-espaco/beta/coop',{method:'POST',
    headers:{origin,'content-type':'application/x-www-form-urlencoded',cookie:view.headers.get('set-cookie')!.split(';')[0]},
    body:new URLSearchParams({action:'approve',id,source:'inline',continuation,minutes:'1440',remembered:'yes',csrf})}));
  expect((await post('new-response')).status).toBe(409);
  expect((await post('new-request')).status).toBe(303);
  calls.list.mockResolvedValue({activityTitle:'Desenvolvimento',requests:[{id,agent:'GPT',status:'revoked',purpose:'solicitar'}],sources:[],relations:[],continuations:[]});
  const revoked=await (await owner.GET(request('/meu-espaco/beta/coop'))).text();
  expect(revoked).toContain('Revogada');
  expect(revoked).not.toContain('Pode propor trabalho');
});
