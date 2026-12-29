// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';

const mocks = vi.hoisted(() => ({ viewer: vi.fn() }));
vi.mock('../../src/components/Viewer.server', () => ({ getViewer: mocks.viewer }));

import PersonAccess from '../../src/app/cadastro/pessoa-fisica/page';
import OrganizationAccess from '../../src/app/cadastro/organizacao/page';
import { AppHeader } from '../../src/components/AppHeader';

afterEach(() => { cleanup(); vi.unstubAllEnvs(); });
beforeEach(() => { vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://looaneeqzxikneophzlv.supabase.co'); vi.clearAllMocks(); mocks.viewer.mockResolvedValue({ kind: 'visitor' }); });

it('explica que o acesso é controlado e oferece exploração pública para pessoa física', async () => {
  render(await PersonAccess());
  expect(screen.getByRole('heading', { name: 'Acesso controlado para pessoa física' })).toBeTruthy();
  expect(screen.getByText(/Você pode explorar o território antes de entrar/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Explorar encontros e oportunidades' }).getAttribute('href')).toBe('/encontros');
  expect(screen.getByRole('link', { name: 'Entrar na minha conta' }).getAttribute('href')).toBe('/login');
  expect(document.querySelector('form')).toBeNull();
});

it('explica o acesso controlado institucional sem sugerir cadastro aberto', async () => {
  render(OrganizationAccess());
  expect(screen.getByRole('heading', { name: 'Acesso controlado para organizações' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Explorar perfis e atividades' }).getAttribute('href')).toBe('/encontros');
  expect(document.querySelector('form')).toBeNull();
});

it('usa linguagem de acesso controlado na navegação pública', async () => {
  render(await AppHeader());
  expect(screen.getByRole('link', { name: /Acesso controlado/ }).getAttribute('href')).toBe('/cadastro');
});

it('não apresenta falha global de autenticação a visitantes de páginas públicas', async () => {
  mocks.viewer.mockResolvedValue({ kind: 'unavailable' });
  render(await AppHeader());
  expect(screen.queryByText(/Não foi possível verificar seu acesso/)).toBeNull();
  fireEvent.click(screen.getByText('Menu'));
  expect(screen.getByRole('link', { name: 'Descobrir' }).getAttribute('href')).toBe('/encontros');
});

it('a origem oficial configurada para convite conserva exploração pública sem formulário',async()=>{
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://ntecccthdcdrpyuvljid.supabase.co');
 vi.stubEnv('VERCEL_PROJECT_ID','prj_r7gARRtVGlIFsdqr1TPaGkcLCL7v');
 vi.stubEnv('DIGITAP_ACCESS_MODE','invite-only');
 render(await PersonAccess());
 expect(screen.getByRole('heading',{name:'Acesso controlado para pessoa física'})).toBeTruthy();
 expect(screen.getByRole('link',{name:'Explorar encontros e oportunidades'}).getAttribute('href')).toBe('/encontros');
 expect(document.querySelector('form')).toBeNull();
});
