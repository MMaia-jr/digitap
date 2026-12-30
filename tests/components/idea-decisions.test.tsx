// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IdeaDecisions } from '../../src/components/IdeaDecisions';
import type { IdeaView } from '../../src/lib/ideas/service.server';

const idea = {
  id: '11111111-1111-4111-8111-111111111111',
  version: 1,
  title: 'Encontro',
  decisions: [],
} as unknown as IdeaView;

function fetchStub(history: { decisions: unknown[]; history?: unknown[]; hasMore?: boolean }) {
  const calls: Array<{ url: string; body?: unknown }> = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ url, body });
    if (url.includes('decisions=1')) {
      return { ok: true, status: 200, json: async () => ({ decisions: history.decisions, history: history.history ?? [], hasMore: history.hasMore ?? false }) } as Response;
    }
    if (init?.method === 'POST') {
      const decision = (body as { decisions: Array<Record<string, string>> }).decisions[0];
      return {
        ok: true, status: 200,
        json: async () => ({ ideia: { ...idea, version: 2, decisions: [decision] } }),
      } as Response;
    }
    throw new Error(url);
  });
  vi.stubGlobal('fetch', fetchMock);
  return calls;
}

function submitForm() {
  fireEvent.submit(document.querySelector('form') as HTMLFormElement);
}

describe('IdeaDecisions', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('não pede a chave técnica e gera uma chave interna nova', async () => {
    const calls = fetchStub({ decisions: [] });
    render(<IdeaDecisions idea={idea} onConfirmed={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Consultar decisões' }));
    await screen.findByText('Nenhuma decisão confirmada.');

    fireEvent.change(screen.getByLabelText('O que você decidiu?'), {
      target: { value: 'Manter o encontro presencial, com horário provisório.' },
    });
    fireEvent.change(screen.getByLabelText('Como está?'), { target: { value: 'DEFINIDO' } });
    submitForm();

    await waitFor(() => expect(calls.some(call => call.body && (call.body as { action?: string }).action === 'confirm-decisions')).toBe(true));
    const confirm = calls.find(call => (call.body as { action?: string } | undefined)?.action === 'confirm-decisions');
    expect(confirm?.body).toMatchObject({
      action: 'confirm-decisions',
      id: idea.id,
      expectedVersion: 1,
    });
    const decision = (confirm?.body as { decisions: Array<{ chave: string; estado: string; descricao: string }> }).decisions[0];
    expect(decision.chave).toMatch(/^decisao-[a-f0-9]{12}$/);
    expect(decision.estado).toBe('DEFINIDO');
    expect(decision.descricao).toBe('Manter o encontro presencial, com horário provisório.');
    expect(screen.queryByLabelText('Chave da decisão')).toBeNull();
  });

  it('preserva a chave existente ao alterar uma decisão', async () => {
    const calls = fetchStub({ decisions: [
      { chave: 'formato', estado: 'PENDENTE', descricao: 'Ainda escolher formato.', versao_ideia: 1, confirmada_em: '2026-12-30T00:00:00Z' },
    ] });
    render(<IdeaDecisions idea={idea} onConfirmed={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Consultar decisões' }));
    await screen.findByText('Ainda escolher formato.');
    fireEvent.click(screen.getByRole('button', { name: 'Alterar decisão formato' }));
    fireEvent.change(screen.getByLabelText('O que você decidiu?'), {
      target: { value: 'Definido: presencial.' },
    });
    fireEvent.change(screen.getByLabelText('Como está?'), { target: { value: 'DEFINIDO' } });
    submitForm();

    await waitFor(() => expect(calls.some(call => call.body && (call.body as { action?: string }).action === 'confirm-decisions')).toBe(true));
    const confirm = calls.find(call => (call.body as { action?: string } | undefined)?.action === 'confirm-decisions');
    expect(confirm?.body).toMatchObject({
      action: 'confirm-decisions',
      id: idea.id,
      expectedVersion: 1,
    });
    expect((confirm?.body as { decisions: Array<{ chave: string }> }).decisions[0].chave).toBe('formato');
  });
});