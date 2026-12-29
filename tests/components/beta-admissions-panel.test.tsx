// @vitest-environment jsdom
import { cleanup,fireEvent,render,screen,waitFor } from '@testing-library/react';
import { afterEach,describe,expect,it,vi } from 'vitest';
import { BetaAdmissionsPanel } from '../../src/app/meu-espaco/beta/participantes/panel';
const refresh=vi.hoisted(()=>vi.fn());
vi.mock('next/navigation',()=>({useRouter:()=>({refresh})}));

const invitation={
 id:'30000000-0000-4000-8000-000000000021',email:'participante@example.invalid',
 status:'provider_accepted' as const,inviteAccepted:false,updatedAt:'2026-12-19T22:00:00Z',
};
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.clearAllMocks();});
describe('gestão sintética de participantes da Beta',()=>{
 it('mostra limite incluindo proprietário e distingue encaminhamento de acesso ativo',()=>{
  render(<BetaAdmissionsPanel invitations={[invitation]} canSend={true}/>);
  expect(screen.getByText(/2 de 5 vagas/)).toBeTruthy();
  expect(screen.getByText('Envio aceito, entrega não confirmada')).toBeTruthy();
  expect(screen.queryByText('Acesso ativo')).toBeNull();
 });
 it('solicita confirmação antes de revogar uma única admissão',async()=>{
  const request=vi.fn().mockResolvedValue({ok:true,json:async()=>({message:'Acesso revogado.'})});
  vi.stubGlobal('fetch',request);
  render(<BetaAdmissionsPanel invitations={[invitation]} canSend={true}/>);
  fireEvent.click(screen.getByRole('button',{name:'Revogar acesso'}));
  expect(screen.getByText(/Uma mensagem já enviada ainda pode chegar/)).toBeTruthy();
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Confirmar revogação'}));
  await screen.findByText('Acesso revogado.');
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({action:'revoke',id:invitation.id});
 });
 it('reapresenta a mesma operação se a resposta do envio se perder',async()=>{
  const request=vi.fn().mockRejectedValueOnce(new Error('connection lost')).mockResolvedValueOnce({
   ok:true,json:async()=>({message:'Consulte o estado registrado.'}),
  });
  vi.stubGlobal('fetch',request);
  render(<BetaAdmissionsPanel invitations={[]} canSend={true}/>);
  fireEvent.change(screen.getByLabelText('E-mail da pessoa'),{target:{value:invitation.email}});
  fireEvent.submit(screen.getByLabelText('E-mail da pessoa').closest('form')!);
  await screen.findByRole('alert');
  fireEvent.submit(screen.getByLabelText('E-mail da pessoa').closest('form')!);
  await waitFor(()=>expect(request).toHaveBeenCalledTimes(2));
  expect(request.mock.calls[0][1].body).toBe(request.mock.calls[1][1].body);
 });
});

it('mantém a lista visível enquanto o envio de convites estiver fechado no Preview',()=>{
 render(<BetaAdmissionsPanel invitations={[]} canSend={false}/>);
 expect(screen.getByRole('heading',{name:'Convites e acessos'})).toBeTruthy();
 expect(screen.getByText('Nenhum convite registrado.')).toBeTruthy();
 expect(screen.queryByRole('button',{name:'Enviar convite oficial'})).toBeNull();
});
