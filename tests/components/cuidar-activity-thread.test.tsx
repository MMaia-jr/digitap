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
  expect(await screen.findByText(/Não conseguimos confirmar qual atividade está ligada/)).toBeTruthy();
  expect(screen.queryByText(/Ainda não existe nesta página/)).toBeNull();
  expect(screen.getByText(/Consultar a lista não escolhe uma atividade e não aprova nada/)).toBeTruthy();
  expect(screen.queryByRole('link', { name: /Conferir a conversa/ })).toBeNull();
  expect(screen.getByText(/a lista não afirma que alguma seja Cuidar de Nós/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Cuidar de Nós' }).getAttribute('href'))
    .toBe('/dashboard/atividade/0e59022b-bdd9-46d3-8b22-cec09cc1b75b');
  expect(fetcher.mock.calls[1][0]).toBe('/api/atividades?retomada=1');
});

it('preserva a dúvida sobre vínculo e decisão com lista vazia', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce({ status: 404, ok: false })
    .mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({ atividades: [] }) }));
  render(<CuidarActivityThread />);
  expect(await screen.findByText(/Não conseguimos confirmar qual atividade está ligada/)).toBeTruthy();
  expect(screen.getByText(/Não conseguimos confirmar se há uma decisão sua pendente/)).toBeTruthy();
  expect(screen.queryByText(/Consultar a lista não escolhe/)).toBeNull();
  expect(screen.getByText(/Nenhuma atividade foi retornada/)).toBeTruthy();
  expect(screen.queryByRole('link', { name: /Conferir a conversa/ })).toBeNull();
});

it('mostra registros autorizados com origem sem inventar o intervalo da ausência', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, ok: true, json: async () => ({
    activity: { id: '0e59022b-bdd9-46d3-8b22-cec09cc1b75b', title: 'Desenvolvimento',
      state: 'publicada', version: 3, projectId: '058b9d38-4562-4351-b7ab-8d14816a1e9f' },
    entries: [{ id: '9a5f38bd-acbb-4f19-a194-95e593f659c2', order: '12', kind: 'comentario',
      text: 'Resultado verificável.', author: 'Participante', createdAt: '2026-12-29 12:00:00.000000+00' }],
    older: null, conversation: '/dashboard/projetos/058b9d38-4562-4351-b7ab-8d14816a1e9f/conversa?grupo=g&atividade=0e59022b-bdd9-46d3-8b22-cec09cc1b75b',
  }) }));
  render(<CuidarActivityThread />);
  expect(await screen.findByRole('heading', { name: 'Desenvolvimento' })).toBeTruthy();
  expect(screen.getByText(/A data do seu último acesso não está disponível/)).toBeTruthy();
  expect(screen.getAllByText(/Resultado verificável/)).toHaveLength(2);
  expect(screen.getByText(/Para retomar, você não precisa enviar nem autorizar nada/)).toBeTruthy();
  expect(screen.getByText(/Não conseguimos confirmar se a publicação depende de você/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Conferir a conversa (opcional)' })).toBeTruthy();
  const sources = screen.getByText('Ver fontes e detalhes').closest('details');
  expect(sources?.hasAttribute('open')).toBe(false);
  expect(sources?.textContent).toContain('Contribuição 9a5f38bd');
  expect(screen.getAllByText(/29\/12\/2026, 09:00:00 BRT/)).toHaveLength(2);
  expect(screen.getByRole('link', { name: 'Ler registro completo de Participante' }).getAttribute('href'))
    .toContain('&registro=9a5f38bd-acbb-4f19-a194-95e593f659c2#registro-');
});

it('não oferece conversa quando a referência aponta para outra atividade', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, ok: true, json: async () => ({
    activity: { id: 'a', projectId: 'p' }, entries: [],
    conversation: '/dashboard/projetos/p/conversa?grupo=g&atividade=b',
  }) }));
  render(<CuidarActivityThread />);
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(screen.queryByRole('link', { name: /Conferir a conversa/ })).toBeNull();
});

it('avisa antes de abrir a lista com nomes iguais', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce({ status: 404, ok: false })
    .mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({
      atividades: ['a', 'b'].map(id => ({ id, titulo: 'Mesmo nome', estado_editorial: 'publicada' })),
    }) }));
  render(<CuidarActivityThread />);
  const aviso = await screen.findByText(/Há atividades com o mesmo nome/);
  expect(aviso.closest('details')).toBeNull();
  expect(screen.getByText(/Consultar a lista não escolhe/).closest('details')).toBeNull();
  expect(screen.queryByRole('link', { name: /Conferir a conversa/ })).toBeNull();
});

it('mostra decisão própria vinculada sem tratá-la como nova pendência', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, ok: true, json: async () => ({
    activity: { id: '0e59022b-bdd9-46d3-8b22-cec09cc1b75b', title: 'Desenvolvimento',
      state: 'rascunho', version: 2, projectId: '058b9d38-4562-4351-b7ab-8d14816a1e9f' },
    entries: [], older: null,
    decision: { id: '9a5f38bd-acbb-4f19-a194-95e593f659c2', order: '9', kind: 'decisao',
      text: 'Continuar a realização.', author: 'Titular', createdAt: '2026-12-29 12:00:00+00' },
    conversation: '/dashboard/projetos/058b9d38-4562-4351-b7ab-8d14816a1e9f/conversa?grupo=5c985122-fdd0-4918-b25e-50112a46e574&atividade=0e59022b-bdd9-46d3-8b22-cec09cc1b75b',
  }) }));
  render(<CuidarActivityThread />);
  expect(await screen.findByText(/Última decisão registrada por sua conta nesta atividade/)).toBeTruthy();
  expect(screen.getByText(/Isto não confirma se há uma nova decisão pendente/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Ler decisão integral' }).getAttribute('href'))
    .toContain('registro=9a5f38bd-acbb-4f19-a194-95e593f659c2');
});
for (const [publication, state, message, action] of [
  ['published', 'publicada', 'Esta versão já foi publicada.', false],
  ['coordination', 'enviada', 'A aprovação da coordenação está pendente.', false],
  ['review', 'em_revisao', 'Você pode revisar esta versão.', true],
  ['publish', 'aprovada', 'Você pode avaliar se quer publicar esta versão.', true],
  ['unknown', 'rascunho', 'Não conseguimos confirmar se a publicação depende de você.', false],
] as const) {
  it('distingue a retomada da publicação: ' + publication, async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, ok: true, json: async () => ({
      publication, activity: { id: 'a', projectId: 'p', title: 'Exemplo', state, version: 3 },
      entries: [], conversation: '/dashboard/projetos/p/conversa?grupo=g&atividade=a',
    }) }));
    render(<CuidarActivityThread />);
    expect(await screen.findByText(message, { exact: false })).toBeTruthy();
    expect(screen.getByText(/Para retomar, você não precisa enviar nem autorizar nada/)).toBeTruthy();
    const link = screen.queryByRole('link', { name: 'Ver atividade' });
    if (action) expect(link?.getAttribute('href')).toBe('/dashboard/atividade/a');
    else expect(link).toBeNull();
  });
}
