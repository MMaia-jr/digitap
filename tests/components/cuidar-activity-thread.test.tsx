// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { CuidarActivityThread } from '../../src/components/CuidarActivityThread';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('exige a sessão local e não apresenta o registro histórico como estado recente', async () => {
  const fetcher = vi.fn().mockResolvedValue({ status: 401, ok: false });
  vi.stubGlobal('fetch', fetcher);
  render(<CuidarActivityThread />);
  expect(await screen.findByText(/Entre com sua conta para ver esta atividade privada/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Entrar e voltar aqui' }).getAttribute('href'))
    .toBe('/login?continuar=%2Fcuidar-de-nos');
  expect(fetcher.mock.calls[0][0]).toBe('/api/cuidar-de-nos/fio');
  expect(fetcher.mock.calls[0][1]).toMatchObject({ credentials: 'same-origin', cache: 'no-store' });
});

it('não infere o vínculo de Cuidar de Nós pelo título da atividade', async () => {
  const fetcher = vi.fn()
    .mockResolvedValueOnce({ status: 404, ok: false })
    .mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({
    atividades: [{ id: '0e59022b-bdd9-46d3-8b22-cec09cc1b75b', titulo: 'Cuidar de Nós',
      estado_editorial: 'publicada', versao_submetida: 2, criada_em: '2026-12-28T12:00:00Z' }],
  }) });
  vi.stubGlobal('fetch', fetcher);
  render(<CuidarActivityThread />);
  expect(await screen.findByText(/Não conseguimos confirmar a ligação desta atividade/)).toBeTruthy();
  expect(screen.getByText(/a lista não afirma que alguma seja Cuidar de Nós/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Cuidar de Nós' }).getAttribute('href'))
    .toBe('/dashboard/atividade/0e59022b-bdd9-46d3-8b22-cec09cc1b75b');
  expect(fetcher.mock.calls[1][0]).toBe('/api/atividades?retomada=1');
});

it('mostra registros autorizados com origem sem inventar o intervalo da ausência', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, ok: true, json: async () => ({
    activity: { id: '0e59022b-bdd9-46d3-8b22-cec09cc1b75b', title: 'Desenvolvimento',
      state: 'publicada', version: 3, projectId: '058b9d38-4562-4351-b7ab-8d14816a1e9f' },
    entries: [{ id: '9a5f38bd-acbb-4f19-a194-95e593f659c2', order: '12', kind: 'comentario',
      text: 'Resultado verificável.', author: 'Participante', createdAt: '2026-12-29 12:00:00.000000+00' }],
    older: null, conversation: '/dashboard/projetos/058b9d38-4562-4351-b7ab-8d14816a1e9f/conversa',
  }) }));
  render(<CuidarActivityThread />);
  expect(await screen.findByRole('heading', { name: 'Desenvolvimento' })).toBeTruthy();
  expect(screen.getByText(/A data do seu último acesso não está disponível/)).toBeTruthy();
  expect(screen.getAllByText(/Resultado verificável/)).toHaveLength(2);
  expect(screen.getByText(/Não foi possível confirmar se há uma decisão sua pendente/)).toBeTruthy();
  const sources = screen.getByText('Ver fontes e detalhes').closest('details');
  expect(sources?.hasAttribute('open')).toBe(false);
  expect(sources?.textContent).toContain('Contribuição 9a5f38bd');
  expect(screen.getAllByText(/29\/12\/2026, 09:00:00 BRT/)).toHaveLength(2);
  expect(screen.getByRole('link', { name: 'Ler registro completo de Participante' }).getAttribute('href'))
    .toContain('/conversa?registro=9a5f38bd-acbb-4f19-a194-95e593f659c2#registro-');
});

it('mostra decisão própria vinculada sem tratá-la como nova pendência', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, ok: true, json: async () => ({
    activity: { id: '0e59022b-bdd9-46d3-8b22-cec09cc1b75b', title: 'Desenvolvimento',
      state: 'rascunho', version: 2, projectId: '058b9d38-4562-4351-b7ab-8d14816a1e9f' },
    entries: [], older: null,
    decision: { id: '9a5f38bd-acbb-4f19-a194-95e593f659c2', order: '9', kind: 'decisao',
      text: 'Continuar a realização.', author: 'Titular', createdAt: '2026-12-29 12:00:00+00' },
    conversation: '/dashboard/projetos/058b9d38-4562-4351-b7ab-8d14816a1e9f/conversa',
  }) }));
  render(<CuidarActivityThread />);
  expect(await screen.findByText(/Última decisão registrada por sua conta nesta atividade/)).toBeTruthy();
  expect(screen.getByText(/Isto não confirma se há uma nova decisão pendente/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Ler decisão integral' }).getAttribute('href'))
    .toContain('registro=9a5f38bd-acbb-4f19-a194-95e593f659c2');
});
