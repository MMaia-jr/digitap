// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { CuidarActivityThread } from '../../src/components/CuidarActivityThread';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('exige a sessão local e não apresenta o registro histórico como estado recente', async () => {
  const fetcher = vi.fn().mockResolvedValue({ status: 401, ok: false });
  vi.stubGlobal('fetch', fetcher);
  render(<CuidarActivityThread />);
  expect(await screen.findByText(/A sessão da Beta não vale no LocalRuntime/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Entrar e voltar aqui' }).getAttribute('href'))
    .toBe('/login?continuar=%2Fcuidar-de-nos');
  expect(fetcher.mock.calls[0][0]).toBe('/api/atividades?retomada=1');
  expect(fetcher.mock.calls[0][1]).toMatchObject({ credentials: 'same-origin', cache: 'no-store' });
});

it('não infere o vínculo de Cuidar de Nós pelo título da atividade', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, ok: true, json: async () => ({
    atividades: [{ id: '0e59022b-bdd9-46d3-8b22-cec09cc1b75b', titulo: 'Cuidar de Nós',
      estado_editorial: 'publicada', versao_submetida: 2, criada_em: '2026-12-28T12:00:00Z' }],
  }) }));
  render(<CuidarActivityThread />);
  expect(await screen.findByText(/Ainda não existe nesta página uma associação por identificador/)).toBeTruthy();
  expect(screen.getByText(/a lista não afirma que alguma seja Cuidar de Nós/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Cuidar de Nós' }).getAttribute('href'))
    .toBe('/dashboard/atividade/0e59022b-bdd9-46d3-8b22-cec09cc1b75b');
});
