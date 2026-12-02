// @vitest-environment jsdom
vi.mock('../../src/lib/portfolio-media/portraits.server',()=>({publicPortraits:async()=>({})}));
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { E4Error, e4Service } from '../../src/lib/capabilities/service.server';
import EncountersPage from '../../src/app/encontros/page';

vi.mock('../../src/lib/capabilities/service.server', () => ({
  E4Error: class extends Error { constructor(public status: number, message: string) { super(message); } },
  e4Service: { discover: vi.fn(), discoverActivityNeeds: vi.fn(), subjects: vi.fn(), myInterests: vi.fn() },
}));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

it('preserva os pedidos públicos após falha da sessão e mantém as ações privadas fechadas', async () => {
  vi.mocked(e4Service.discover).mockResolvedValue([]);
  vi.mocked(e4Service.discoverActivityNeeds).mockResolvedValue([{
    versao: 1, id: 'pedido', atividade_id: 'oficina', atividade_titulo: 'Oficina de desenho',
    publicador: 'Ateliê fictício', publicador_id:'20000000-0000-4000-8000-000000000001', descricao: 'Preparar materiais', categorias: ['cultura'],
    condicoes: 'Oficina demonstrativa', certainty: 'solicitacao_declarada_nao_verificada',
  }]);
  vi.mocked(e4Service.subjects).mockRejectedValue(new E4Error(503, 'Falha de sessão'));
  render(await EncountersPage({}));
  expect(screen.getByRole('link', { name: 'Oficina de desenho' }).getAttribute('href')).toBe('/atividade/oficina');
  expect(screen.queryByRole('button', { name: 'Manifestar interesse' })).toBeNull();
  expect(screen.getByText(/participação.*indisponíveis/i)).toBeTruthy();
});
