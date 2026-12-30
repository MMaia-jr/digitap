import {expect,it} from 'vitest';
import {workspaceLoginReturn} from '../../src/lib/auth/workspace-login-return';

const project='10000000-0000-4000-8000-000000000001';
const group='10000000-0000-4000-8000-000000000002';
const conversation='/dashboard/projetos/'+project+'/conversa?grupo='+group;

it('volta à comunidade ou à conversa de grupo que motivou o login',()=>{
 expect(workspaceLoginReturn('/dashboard/comunidade')).toBe('/dashboard/comunidade');
 expect(workspaceLoginReturn('/cuidar-de-nos')).toBe('/cuidar-de-nos');
 expect(workspaceLoginReturn('/cuidar-de-nos?next=//example.org')).toBeNull();
 expect(workspaceLoginReturn(conversation+'#registro')).toBeNull();
 expect(workspaceLoginReturn(conversation)).toBe(conversation);
 expect(workspaceLoginReturn(conversation+'&registro='+group)).toBe(conversation+'&registro='+group);
});

it('recusa destinos externos, valores repetidos e filtros fora do contrato',()=>{
 for(const invalid of ['//example.org/dashboard/comunidade','https://example.org'+conversation,
  conversation+'&grupo='+group,conversation+'&registro=fora','/dashboard/admin',
  '/dashboard/comunidade?url=https://example.org',[conversation,conversation]]){
  expect(workspaceLoginReturn(invalid)).toBeNull();
 }
});

it('retoma a Memória Viva diretamente sem abrir endereços externos',()=>{
 expect(workspaceLoginReturn('/meu-espaco/memoria')).toBe('/meu-espaco/memoria');
 expect(workspaceLoginReturn('/meu-espaco/memoria/'+project)).toBe('/meu-espaco/memoria/'+project);
 expect(workspaceLoginReturn('/meu-espaco/memoria/'+project+'?next=//example.org')).toBeNull();
});
