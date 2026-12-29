import { describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { createCooperationWeb } from '../../src/lib/discussions/coop-web.server';
const origin='https://example.invalid';
const token='a'.repeat(64);
const request=(url:string|URL, init:RequestInit={})=>{
 const headers=new Headers(init.headers);headers.set('host',new URL(url).host);
 return new Request(url,{...init,headers});
};
describe('cooperative HTML transport',()=>{
 it('GET never consumes or authenticates a grant',async()=>{
  const run=vi.fn();const response=await createCooperationWeb(run,origin)(request(origin));
  expect(response.status).toBe(200);expect(run).not.toHaveBeenCalled();
 });
 it('rejects cross origin before invoking service',async()=>{
  const run=vi.fn();const response=await createCooperationWeb(run,origin)(request(origin,{method:'POST',headers:{origin:'https://other.invalid'}}));
  expect(response.status).toBe(403);expect(run).not.toHaveBeenCalled();
 });
 it('resolves authorship in service and never echoes credential',async()=>{
  const run=vi.fn().mockResolvedValueOnce({agent:'Muse/TxAI',issuer:'issuer',subject:'subject',requestId:'source'}).mockResolvedValueOnce({request:{text:'<script>private</script>'}});
  const response=await createCooperationWeb(run,origin)(request(origin,{method:'POST',headers:{origin},body:new URLSearchParams({credential:token,action:'read'})}));
  const body=await response.text();expect(body).not.toContain(token);expect(body).toContain('&lt;script&gt;');expect(run).toHaveBeenCalledWith('Bearer '+token,null,'authorize');
 });
 it('refuses a grant without verified external binding',async()=>{
  const run=vi.fn().mockResolvedValue({agent:'Muse/TxAI',requestId:'source'});
  const response=await createCooperationWeb(run,origin)(request(origin,{method:'POST',headers:{origin},body:new URLSearchParams({credential:token,action:'read'})}));
  expect(response.status).toBe(503);expect(run).toHaveBeenCalledTimes(1);
 });
});

it('mantém concessão individual em cookie HttpOnly limitado à vigência e exige CSRF',async()=>{
 const grant={agent:'Muse/TxAI',issuer:'issuer',subject:'subject',requestId:'source',expiresAt:new Date(Date.now()+300_000).toISOString()};
 const run=vi.fn().mockResolvedValueOnce(grant).mockResolvedValueOnce({request:{text:'fonte'}}).mockResolvedValueOnce(grant).mockResolvedValueOnce({entries:[]});
 const web=createCooperationWeb(run,origin);
 const first=await web(request(origin,{method:'POST',headers:{origin},body:new URLSearchParams({credential:token,action:'read'})}));
 const cookie=first.headers.get('set-cookie')!;
 expect(cookie).toContain('HttpOnly; Secure; SameSite=Strict');expect(cookie).toContain('Path=/api/beta/codex');
 const html=await first.text();const nonce=html.match(/name="csrf" value="([a-f0-9]+)"/)![1];
 expect(html).not.toContain(token);
 const response=await web(request(origin,{method:'POST',headers:{origin,cookie:cookie.split(';')[0]},body:new URLSearchParams({action:'recover',csrf:nonce})}));
 expect(response.status).toBe(200);expect(run).toHaveBeenLastCalledWith('Bearer '+token,{action:'recover'});
 const blocked=await web(request(origin,{method:'POST',headers:{origin,cookie:cookie.split(';')[0]},body:new URLSearchParams({action:'recover'})}));
 expect(blocked.status).toBe(403);expect(run).toHaveBeenCalledTimes(4);
});
it('não encurta o cookie Codex após a primeira operação do turno autorizado',async()=>{
 const grant={agent:'Codex',issuer:'issuer',subject:'subject',requestId:'source',
   expiresAt:new Date(Date.now()+28_800_000).toISOString()};
 const run=vi.fn().mockResolvedValueOnce(grant).mockResolvedValueOnce({request:{text:'fonte'}});
 const response=await createCooperationWeb(run,origin)(request(origin,{method:'POST',headers:{origin},
   body:new URLSearchParams({credential:token,action:'read'})}));
 const age=Number(response.headers.get('set-cookie')!.match(/Max-Age=(\d+)/)![1]);
 expect(age).toBeGreaterThan(7*3600);expect(age).toBeLessThanOrEqual(28800);
});
it('aceita Origin reescrita somente com sessão Strict e token do formulário',async()=>{
 const grant={agent:'Muse/TxAI',issuer:'issuer',subject:'subject',requestId:'source',expiresAt:new Date(Date.now()+300_000).toISOString()};
 const run=vi.fn().mockResolvedValueOnce(grant).mockResolvedValueOnce({request:{text:'fonte'}}).mockResolvedValueOnce(grant).mockResolvedValueOnce({entries:[]});
 const web=createCooperationWeb(run,origin);
 const first=await web(request(origin,{method:'POST',headers:{origin},body:new URLSearchParams({credential:token,action:'read'})}));
 const cookie=first.headers.get('set-cookie')!.split(';')[0];
 const nonce=(await first.text()).match(/name="csrf" value="([a-f0-9]+)"/)![1];
 const resumed=await web(request(origin,{method:'POST',headers:{origin:'https://rewritten.invalid','sec-fetch-site':'cross-site',cookie},body:new URLSearchParams({action:'recover',csrf:nonce})}));
 expect(resumed.status).toBe(200);expect(run).toHaveBeenLastCalledWith('Bearer '+token,{action:'recover'});
 const denied=await web(request(origin,{method:'POST',headers:{origin:'https://rewritten.invalid',cookie},body:new URLSearchParams({action:'recover',csrf:'0'.repeat(64)})}));
 expect(denied.status).toBe(403);expect(run).toHaveBeenCalledTimes(4);
});
it('nega cookie revogado por revalidação no serviço, sem executar contribuição',async()=>{
 const run=vi.fn().mockRejectedValue(new Error('revoked'));
 const response=await createCooperationWeb(run,origin)(request(origin,{method:'POST',headers:{origin},body:new URLSearchParams({credential:token,action:'read'})}));
 expect(response.status).toBe(503);expect(run).toHaveBeenCalledTimes(1);expect(response.headers.get('set-cookie')).toBeNull();
});
it('recarga oferece retomada por POST sem autenticar ou consumir concessão',async()=>{
 const run=vi.fn();const response=await createCooperationWeb(run,origin)(request(origin,{headers:{cookie:'__Secure-digitap-coop='+token}}));
 const html=await response.text();expect(html).toContain('Retomar solicitação');expect(html).not.toContain(token);expect(run).not.toHaveBeenCalled();
});
it('CSRF Unicode é negado sem exceção nem consulta ao banco',async()=>{
 const run=vi.fn();const response=await createCooperationWeb(run,origin)(request(origin,{method:'POST',headers:{origin,cookie:'__Secure-digitap-coop='+token},body:new URLSearchParams({action:'recover',csrf:'á'.repeat(64)})}));
 expect(response.status).toBe(403);expect(run).not.toHaveBeenCalled();
});
it('conflito preserva rascunho e oferece recuperação sem reenvio automático',async()=>{
 const run=vi.fn().mockResolvedValueOnce({agent:'Muse/TxAI',issuer:'i',subject:'s',requestId:'r'}).mockRejectedValueOnce({status:409});
 const response=await createCooperationWeb(run,origin)(request(origin,{method:'POST',headers:{origin},body:new URLSearchParams({credential:token,action:'contribute',text:'rascunho <seguro>',commit:'a'.repeat(40)})}));
 const html=await response.text();expect(response.status).toBe(409);expect(html).toContain('rascunho &lt;seguro&gt;');expect(html).toContain('Conferir gravação sem reenviar');expect(html).not.toContain(token);expect(run).toHaveBeenCalledTimes(2);
});

it('confirma a contribuição exata no formulário atual com recibo legível e sem chamar contribute',async()=>{
 const grant={agent:'Muse/TxAI',issuer:'issuer',subject:'subject',requestId:'11111111-1111-4111-8111-111111111111'};
 const entryId='22222222-2222-4222-8222-222222222222';
 const run=vi.fn().mockResolvedValueOnce(grant).mockResolvedValueOnce({status:'CONFIRMADA',entryId});
 const response=await createCooperationWeb(run,origin)(request(origin,{method:'POST',headers:{origin},body:new URLSearchParams({credential:token,action:'confirm',text:'Texto salvo',commit:'a'.repeat(40)})}));
 const html=await response.text();
 expect(response.status).toBe(200);expect(html).toContain('Contribuição confirmada');expect(html).toContain(entryId);expect(html).not.toContain(token);
 expect(run).toHaveBeenLastCalledWith('Bearer '+token,{action:'confirm',request:{id:grant.requestId,version:1},text:'Texto salvo',commit:'a'.repeat(40)});
 expect(run).toHaveBeenCalledTimes(2);
});

it('nega confirmação fora de escopo e mostra incerteza sem sugerir que salvou',async()=>{
 const grant={agent:'Muse/TxAI',issuer:'issuer',subject:'subject',requestId:'11111111-1111-4111-8111-111111111111'};
 const form=new URLSearchParams({credential:token,action:'confirm',text:'Texto',commit:'a'.repeat(40)});
 const denied=vi.fn().mockResolvedValueOnce(grant).mockRejectedValueOnce({status:404});
 const blocked=await createCooperationWeb(denied,origin)(request(origin,{method:'POST',headers:{origin},body:form}));
 expect(blocked.status).toBe(404);expect(await blocked.text()).toContain('Concessão ou escopo indisponível');
 const uncertain=vi.fn().mockResolvedValueOnce(grant).mockResolvedValueOnce({status:'INDETERMINADA'});
 const response=await createCooperationWeb(uncertain,origin)(request(origin,{method:'POST',headers:{origin},body:form}));
 expect(response.status).toBe(503);expect(await response.text()).toContain('Não foi possível determinar');
});

it('só seleciona readmissão Muse individual explicitamente autorizada',async()=>{
 const {createWebCooperationOperation}=await import('../../src/lib/discussions/coop-web.server');
 const standard=vi.fn().mockRejectedValue(new Error('historically revoked'));
 const regrant=vi.fn().mockResolvedValue({agent:'Muse/TxAI',mandateId:'mandate',requestId:'source',requestOperationId:'operation'});
 const denied=createWebCooperationOperation(standard,regrant,()=>false);
 await expect(denied('Bearer '+token,{action:'read'})).rejects.toThrow('REGRANT_NOT_AUTHORIZED');
 expect(regrant).toHaveBeenCalledTimes(1);
 regrant.mockClear();
 const admitted=createWebCooperationOperation(standard,regrant,(m,s,operationId)=>m==='mandate'&&s==='source'&&operationId==='operation');
 await admitted('Bearer '+token,{action:'read'});
 expect(regrant).toHaveBeenLastCalledWith('Bearer '+token,{action:'read'});
});

it('nega host e forwarded host não canônicos antes de consultar a concessão',async()=>{
 const run=vi.fn();
 const host=await createCooperationWeb(run,origin)(new Request(origin,{headers:{host:'other.invalid'}}));
 const forwarded=await createCooperationWeb(run,origin)(new Request(origin,{headers:{host:'example.invalid','x-forwarded-host':'other.invalid'}}));
 expect(host.status).toBe(404);expect(forwarded.status).toBe(404);expect(run).not.toHaveBeenCalled();
});
