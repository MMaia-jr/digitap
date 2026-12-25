// @vitest-environment jsdom
import { afterEach,describe,it,expect,vi } from 'vitest';
import { render,screen,fireEvent,waitFor,cleanup } from '@testing-library/react';
import { AuthForm } from '../../src/components/AuthForm';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
describe('componentes simulados de autenticação',()=>{
 it('cadastro tem labels, autocomplete e botão acessíveis',()=>{
   render(<AuthForm mode="signup"/>);
   expect(screen.getByLabelText('E-mail').getAttribute('autocomplete')).toBe('email');
   expect(screen.getByLabelText('Senha').getAttribute('autocomplete')).toBe('new-password');
   expect(screen.getByRole('button',{name:'Criar acesso'})).toBeTruthy();
 });
 it('login usa autocomplete de senha atual',()=>{render(<AuthForm mode="signin"/>);expect(screen.getByLabelText('Senha').getAttribute('autocomplete')).toBe('current-password');});
 it('recuperação pede somente e-mail',()=>{render(<AuthForm mode="recover"/>);expect(screen.queryByLabelText('Senha')).toBeNull();expect(screen.getByLabelText('E-mail')).toBeTruthy();});
 it('erros do servidor são associados ao campo e recebem foco',async()=>{
   vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:false,json:async()=>({message:'Confira os campos.',fields:{email:'E-mail inválido.'}})}));
   render(<AuthForm mode="signup"/>);
   fireEvent.change(screen.getByLabelText('Senha'),{target:{value:'SenhaSintetica-123'}});
   fireEvent.submit(screen.getByRole('button',{name:'Criar acesso'}).closest('form')!);
   const alert=await screen.findByRole('alert');expect(alert.textContent).toContain('Confira os campos.');
   expect(screen.getByLabelText('E-mail').getAttribute('aria-invalid')).toBe('true');
   expect(screen.getByLabelText('E-mail').getAttribute('aria-describedby')).toContain('email-error');
   await waitFor(()=>expect(document.activeElement).toBe(alert));
 });
 it('falha de rede tem mensagem acessível sem sucesso falso',async()=>{
   vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('detalhe privado')));render(<AuthForm mode="recover"/>);
   fireEvent.submit(screen.getByRole('button',{name:'Enviar link de recuperação'}).closest('form')!);
   expect((await screen.findByRole('alert')).textContent).toContain('Não foi possível');expect(document.body.textContent).not.toContain('detalhe privado');
 });
 it('não segue redirect externo recebido na resposta',async()=>{
   const navigate=vi.fn();vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({message:'Ok',next:'https://externo.invalid'})}));
   render(<AuthForm mode="signin" onNavigate={navigate}/>);fireEvent.submit(screen.getByRole('button',{name:'Entrar'}).closest('form')!);
   await screen.findByRole('status');expect(navigate).not.toHaveBeenCalled();
 });
 it.each([
   ['d0400000-0000-4000-8000-000000000009','/atividade/d0400000-0000-4000-8000-000000000009#registros-autorais-titulo'],
   ['//externo.invalid','/'],
 ])('retoma somente um destino de relato construído com ID de atividade',async(activityId,destination)=>{
   const navigate=vi.fn();
   vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({message:'Acesso confirmado.',next:'/'})}));
   render(<AuthForm mode="signin" returnActivityId={activityId} onNavigate={navigate}/>);
   fireEvent.submit(screen.getByRole('button',{name:'Entrar'}).closest('form')!);
   await waitFor(()=>expect(navigate).toHaveBeenCalledWith(destination));
 });
 it('redefine senha sem expor token como campo visível',async()=>{
   const fetcher=vi.fn().mockResolvedValue({ok:false,json:async()=>({message:'Expirado.'})});vi.stubGlobal('fetch',fetcher);
   render(<AuthForm mode="reset" tokenHash={'a'.repeat(64)}/>);
   expect(screen.queryByLabelText(/token/i)).toBeNull();fireEvent.change(screen.getByLabelText('Nova senha'),{target:{value:'SenhaFicticia123!'}});
   fireEvent.submit(screen.getByRole('button',{name:'Atualizar senha'}).closest('form')!);
   await waitFor(()=>expect(fetcher).toHaveBeenCalled());
   expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({password:'SenhaFicticia123!',token_hash:'a'.repeat(64)});
 });
 it('organização não pede ID nem papel',async()=>{
   const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>({message:'Pendente.'})});vi.stubGlobal('fetch',fetcher);render(<AuthForm mode="organization"/>);
   fireEvent.change(screen.getByLabelText('Nome público da organização'),{target:{value:'Organização Fictícia'}});
   fireEvent.submit(screen.getByRole('button',{name:'Vincular organização'}).closest('form')!);
   await waitFor(()=>expect(fetcher).toHaveBeenCalled());expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({nome_publico:'Organização Fictícia'});
 });
});

describe('envio antes da hidratação',()=>{
 it('formulário nunca envia credenciais por GET',()=>{
   render(<AuthForm mode="signin"/>);const form=screen.getByRole('button',{name:'Entrar'}).closest('form')!;
   expect(form.getAttribute('method')).toBe('post');expect(form.getAttribute('action')).toBe('/api/auth/login');
 });
});

describe('navegação por teclado simulada',()=>{
 it('ordem de Tab percorre email, senha e botão',async()=>{
   const {default:userEvent}=await import('@testing-library/user-event');const user=userEvent.setup();render(<AuthForm mode="signin"/>);
   await user.tab();expect(document.activeElement).toBe(screen.getByLabelText('E-mail'));
   await user.tab();expect(document.activeElement).toBe(screen.getByLabelText('Senha'));
   await user.tab();expect(document.activeElement).toBe(screen.getByRole('button',{name:'Entrar'}));
 });
});

it('MVP: login pode navegar à conclusão PF e não a destinos arbitrários',async()=>{
 const navigate=vi.fn();vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({message:'Acesso confirmado.',next:'/cadastro/pessoa-fisica/completar'})}));
 render(<AuthForm mode="signin" onNavigate={navigate}/>);fireEvent.submit(screen.getByRole('button',{name:'Entrar'}).closest('form')!);
 await waitFor(()=>expect(navigate).toHaveBeenCalledWith('/cadastro/pessoa-fisica/completar'));
});

it('pede correção em bytes antes de enviar o convite e preserva o link para nova tentativa', async () => {
  const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ message: 'Aceito.' }) });
  vi.stubGlobal('fetch', fetcher);
  const tokenHash = 'a'.repeat(64);
  render(<AuthForm mode="invite" tokenHash={tokenHash} />);
  const field = screen.getByLabelText('Nova senha') as HTMLInputElement;
  const form = screen.getByRole('form', { name: 'Aceitar convite' });
  const tooLong = 'é'.repeat(36) + 'a';
  fireEvent.change(field, { target: { value: tooLong } });
  fireEvent.submit(form);
  expect(fetcher).not.toHaveBeenCalled();
  expect(field.value).toBe(tooLong);
  expect(field.getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByRole('alert').textContent).toContain('Esta tentativa não usou o convite');
  expect(screen.getByText(/até 72 bytes/)).toBeTruthy();
  expect(field.hasAttribute('maxlength')).toBe(false);

  const password = 'é'.repeat(36);
  fireEvent.change(field, { target: { value: password } });
  fireEvent.submit(form);
  await screen.findByRole('status');
  expect(fetcher).toHaveBeenCalledOnce();
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ password, token_hash: tokenHash });
});

it('volta à conversa indicada depois de entrar, sem enviar o destino junto com as credenciais',async()=>{
 const navigate=vi.fn();
 const request=vi.fn().mockResolvedValue({ok:true,json:async()=>({message:'Acesso confirmado.',next:'/'})});
 vi.stubGlobal('fetch',request);
 const conversation='/dashboard/projetos/10000000-0000-4000-8000-000000000001/conversa?grupo=10000000-0000-4000-8000-000000000002';
 render(<AuthForm mode="signin" returnWorkspace={conversation} onNavigate={navigate}/>);
 fireEvent.submit(screen.getByRole('button',{name:'Entrar'}).closest('form')!);
 await waitFor(()=>expect(navigate).toHaveBeenCalledWith(conversation));
 expect(Object.keys(JSON.parse(request.mock.calls[0][1].body)).sort()).toEqual(['email','password']);
});
