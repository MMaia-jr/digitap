// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';

vi.mock('server-only', () => ({}));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => { throw new Error('redirect:' + path); },
}));
const deps = vi.hoisted(() => ({ viewer: vi.fn() }));
vi.mock('../../src/components/Viewer.server', () => ({ getViewer: deps.viewer }));
import Game01MissionsPage from '../../src/app/admin/missoes/page';

beforeEach(() => {
  vi.clearAllMocks();
  deps.viewer.mockResolvedValue({ kind: 'ready', editorial: true, name: 'Editor autorizado' });
});
afterEach(cleanup);

it('renders M01–M03 with independent operational, evidence and verification fields', async () => {
  render(await Game01MissionsPage());
  const region = screen.getByRole('region', { name: 'Missões GAME-01' });
  const items = within(region).getAllByRole('listitem');
  expect(items).toHaveLength(3);
  expect(within(items[0]).getByRole('heading', { name: /M01.*A11Y-01/ })).toBeTruthy();
  expect(within(items[1]).getByRole('heading', { name: /M02.*PONTE-01/ })).toBeTruthy();
  expect(within(items[2]).getByRole('heading', { name: /M03.*NET-01/ })).toBeTruthy();
  for (const item of items) {
    expect(within(item).getByText('Estado da missão')).toBeTruthy();
    expect(within(item).getByText('Evidência disponível')).toBeTruthy();
    expect(within(item).getByText('Verificação da realização')).toBeTruthy();
  }
  expect(screen.getByText(/somente leitura/)).toBeTruthy();
});

it('shows T01–T09 as not run and does not present fake interactive completion controls', async () => {
  render(await Game01MissionsPage());
  const region = screen.getByRole('region', { name: 'Critérios de aceite GAME-01' });
  expect(within(region).getAllByRole('listitem')).toHaveLength(9);
  expect(within(region).getAllByText('Não executado')).toHaveLength(9);
  expect(screen.queryByRole('checkbox')).toBeNull();
  expect(screen.queryByRole('button', { name: /concluir|marcar.*pass/i })).toBeNull();
});

it('does not leak the internal plan to unauthenticated visitors', async () => {
  deps.viewer.mockResolvedValue({ kind: 'visitor' });
  await expect(Game01MissionsPage()).rejects.toThrow('redirect:/login');
});

it('does not expose the internal campaign to an authenticated non-editorial account', async () => {
  deps.viewer.mockResolvedValue({ kind: 'ready', editorial: false, name: 'Pessoa autenticada' });
  render(await Game01MissionsPage());
  expect(screen.getByRole('heading', { name: 'Acesso restrito' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: /M01/ })).toBeNull();
});

it('does not confuse unavailable identity service with unauthenticated visitor', async () => {
  deps.viewer.mockResolvedValue({ kind: 'unavailable' });
  render(await Game01MissionsPage());
  expect(screen.getByRole('heading', { name: 'Acesso indisponível' })).toBeTruthy();
});
