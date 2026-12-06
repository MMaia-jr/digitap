// @vitest-environment jsdom
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {cleanup, render, screen, within} from '@testing-library/react';
import {createElement, type ReactNode} from 'react';
const deps = vi.hoisted(() => ({invitations: vi.fn(), respond: vi.fn(), profile: vi.fn(), person: vi.fn(), idea: vi.fn(), userClient: vi.fn()}));
vi.mock('server-only', () => ({}));
vi.mock('next/link', () => ({default: ({href, children}: {href: string; children: ReactNode}) => createElement('a', {href}, children)}));
vi.mock('next/navigation', () => ({redirect: (path: string) => {throw Error('redirect:' + path);}, notFound: () => {throw Error('not-found');}}));
vi.mock('../../src/lib/queries/collaboration.server', () => ({personalInvitations: deps.invitations, collaborationRoles: {colaborador: 'Colaborador'}}));
vi.mock('../../src/app/dashboard/collaboration-actions', () => ({respondInvitation: deps.respond}));
vi.mock('../../src/lib/queries/projects.server', () => ({managedProfile: deps.profile}));
vi.mock('../../src/lib/auth/person-access.server', () => ({personState: deps.person}));
vi.mock('../../src/lib/supabase/server', () => ({userClient: deps.userClient}));
vi.mock('../../src/lib/ideas/service.server', () => ({createIdeasService: () => ({get: deps.idea}), ideaView: (idea: unknown) => idea}));
import {CollaborationInvitations} from '../../src/components/CollaborationInvitations';
import NewPersonActivity from '../../src/app/dashboard/pessoa-fisica/nova/page';
import {actionTemplates} from '../../src/lib/actions/catalog';

const subject = '10000000-0000-4000-8000-000000000001';
const projects = [{id: '20000000-0000-4000-8000-000000000001', titulo: 'Projeto Alfa'}, {id: '20000000-0000-4000-8000-000000000002', titulo: 'Projeto Beta'}];
beforeEach(() => {
  vi.resetAllMocks();vi.stubGlobal('fetch', vi.fn());
  deps.person.mockResolvedValue({kind: 'ready', person: {sujeito_id: subject, nome_publico: 'Pessoa sintética'}});
  deps.profile.mockResolvedValue({availableProjects: projects});
  deps.userClient.mockResolvedValue({auth: {getUser: async () => ({data: {user: {id: 'user', email_confirmed_at: 'confirmed'}}, error: null})}});
});
afterEach(() => {cleanup();vi.unstubAllGlobals();});
async function open(query: {projeto?: string | string[]; ideia?: string; modelo?: string} = {}) {
  return render(await NewPersonActivity({searchParams: Promise.resolve(query)}));
}

it('COOP-02 cada colaboração ativa leva ao próprio projeto sem confundir múltiplos convites', async () => {
  deps.invitations.mockResolvedValue(projects.map((p, index) => ({id: `invitation-${index}`, projeto_id: p.id, titulo: p.titulo, nome_publico: 'Organização sintética', papel: 'colaborador', status: 'ativo'})));
  render(await CollaborationInvitations({subjectId: subject}));
  for (const p of projects) {
    const row = screen.getByRole('heading', {name: p.titulo}).closest('li')!;
    const link = within(row).getByRole('link', {name: 'Criar atividade para este projeto'});
    const url = new URL(link.getAttribute('href')!, 'http://example.invalid');
    expect(url.pathname).toBe('/dashboard/pessoa-fisica/nova');
    expect(url.searchParams.get('projeto')).toBe(p.id);
    expect([...url.searchParams.keys()]).toEqual(['projeto']);
  }
  expect(deps.respond).not.toHaveBeenCalled();expect(fetch).not.toHaveBeenCalled();
});

it.each(['pendente', 'recusado', 'removido'])('COOP-02 convite %s não habilita criação contextualizada', async status => {
  deps.invitations.mockResolvedValue([{id: 'invitation', projeto_id: projects[0].id, titulo: projects[0].titulo, papel: 'colaborador', status}]);
  render(await CollaborationInvitations({subjectId: subject}));
  expect(screen.queryByRole('link', {name: 'Criar atividade para este projeto'})).toBeNull();
  expect(deps.respond).not.toHaveBeenCalled();
});

it.each([0, 1])('COOP-02 servidor pré-seleciona somente projeto autorizado %s sem gravar ao abrir', async index => {
  await open({projeto: projects[index].id});
  expect(deps.profile).toHaveBeenCalledWith(subject);
  expect(screen.getByRole('combobox', {name: 'Projeto (opcional)'})).toHaveProperty('value', projects[index].id);
  expect(fetch).not.toHaveBeenCalled();expect(deps.respond).not.toHaveBeenCalled();
});

it.each(['not-a-project', '30000000-0000-4000-8000-000000000001', ['a', 'b']])('COOP-02 contexto inválido ou alheio %j não ganha seleção', async projeto => {
  await open({projeto});
  expect(screen.getByRole('combobox', {name: 'Projeto (opcional)'})).toHaveProperty('value', '');
  expect(fetch).not.toHaveBeenCalled();
});

it('COOP-02 vínculo removido entre convite e abertura é reconferido na lista atual do servidor', async () => {
  deps.profile.mockResolvedValue({availableProjects: [projects[1]]});
  await open({projeto: projects[0].id});
  expect(screen.getByRole('combobox', {name: 'Projeto (opcional)'})).toHaveProperty('value', '');
  expect(screen.queryByRole('option', {name: projects[0].titulo})).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});

it('COOP-02 sem projetos autorizados mantém atividade independente sem seleção privilegiada', async () => {
  deps.profile.mockResolvedValue({availableProjects: []});await open({projeto: projects[0].id});
  expect(screen.queryByRole('combobox', {name: 'Projeto (opcional)'})).toBeNull();
  expect(screen.getByRole('button', {name: 'Salvar rascunho'})).toBeTruthy();expect(fetch).not.toHaveBeenCalled();
});

it('COOP-02 ausência de contexto mantém Sem projeto mesmo com colaborações disponíveis', async () => {
  await open();expect(screen.getByRole('combobox', {name: 'Projeto (opcional)'})).toHaveProperty('value', '');
  expect(fetch).not.toHaveBeenCalled();
});

it('COOP-02 preserva a preparação por modelo sem projeto implícito', async () => {
  const template = actionTemplates[0];await open({modelo: template.id});
  expect(screen.getByLabelText('Título')).toHaveProperty('value', template.title);
  expect(screen.getByRole('combobox', {name: 'Projeto (opcional)'})).toHaveProperty('value', '');
  expect(fetch).not.toHaveBeenCalled();
});

it('COOP-02 preserva a origem de ideia sem fabricar associação com manifestação', async () => {
  const ideaId = '40000000-0000-4000-8000-000000000001';
  deps.idea.mockResolvedValue({id: ideaId, title: 'Ideia sintética', original_text: 'Fonte sintética.', revised_text: null, revised_interpretation: null, original_interpretation: {dados: {atividades: [{descricao: 'Ação sugerida', trecho: 'Fonte'}]}}, version: 2});
  await open({ideia: ideaId});
  expect(screen.getByLabelText('Título')).toHaveProperty('value', 'Ideia sintética');
  expect(screen.getByRole('combobox', {name: 'Projeto (opcional)'})).toHaveProperty('value', '');
  expect(fetch).not.toHaveBeenCalled();
});
