// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AuthForm } from '../../src/components/AuthForm';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('RED — formulário permite somente o destino público / retornado pelo servidor', async () => {
  const navigate = vi.fn();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ message: 'Acesso confirmado.', next: '/' }),
  }));
  render(<AuthForm mode="signin" onNavigate={navigate} />);
  fireEvent.submit(screen.getByRole('button', { name: 'Entrar' }).closest('form')!);
  await waitFor(() => expect(navigate).toHaveBeenCalledExactlyOnceWith('/'));
});

it('mantém bloqueado um destino absoluto enviado indevidamente pelo servidor', async () => {
  const navigate = vi.fn();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ message: 'Acesso confirmado.', next: 'https://externo.invalid' }),
  }));
  render(<AuthForm mode="signin" onNavigate={navigate} />);
  fireEvent.submit(screen.getByRole('button', { name: 'Entrar' }).closest('form')!);
  await screen.findByRole('status');
  expect(navigate).not.toHaveBeenCalled();
});

it('retoma modelo depois de login sem criar atividade', async () => {
  const navigate = vi.fn();
  const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>({message:'Acesso confirmado.',next:'/'})});
  vi.stubGlobal('fetch',fetcher);
  render(<AuthForm mode="signin" onNavigate={navigate} returnTemplateId="acao-v1-organizacao-coletiva"/>);
  fireEvent.submit(screen.getByRole('button',{name:'Entrar'}).closest('form')!);
  await waitFor(()=>expect(navigate).toHaveBeenCalledExactlyOnceWith('/dashboard/pessoa-fisica/nova?modelo=acao-v1-organizacao-coletiva'));
  expect(fetcher).toHaveBeenCalledOnce();
  expect(fetcher.mock.calls[0][0]).toBe('/api/auth/login');
});

it('retoma necessidade sem manifestar interesse automaticamente', async () => {
  const navigate = vi.fn();
  const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>({message:'Acesso confirmado.',next:'/'})});
  vi.stubGlobal('fetch',fetcher);
  render(<AuthForm mode="signin" onNavigate={navigate} returnNeedId="10000000-0000-4000-8000-000000000001"/>);
  fireEvent.submit(screen.getByRole('button',{name:'Entrar'}).closest('form')!);
  await waitFor(()=>expect(navigate).toHaveBeenCalledExactlyOnceWith('/encontros#necessidade-10000000-0000-4000-8000-000000000001'));
  expect(fetcher).toHaveBeenCalledOnce();
});
