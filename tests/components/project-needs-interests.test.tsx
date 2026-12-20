// @vitest-environment jsdom
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import {createElement, type ReactNode} from 'react';
const mocks = vi.hoisted(() => ({needs: vi.fn(), interests: vi.fn(), invite: vi.fn(), activities: vi.fn(), resolve: vi.fn(), act: vi.fn()}));
vi.mock('next/link', () => ({default: ({href, children}: {href: string; children: ReactNode}) => createElement('a', {href}, children)}));
vi.mock('next/navigation', () => ({notFound: () => {throw Error('NOT_FOUND');}, redirect: (path: string) => {throw Error(path);}}));
vi.mock('../../src/lib/capabilities/service.server', () => ({
  e4Service: {listProjectNeeds: mocks.needs, projectInterests: mocks.interests},
  E4Error: class extends Error {constructor(readonly status: number, message: string) {super(message);}},
}));
vi.mock('../../src/app/dashboard/collaboration-actions', () => ({inviteCollaborator: mocks.invite}));
vi.mock('../../src/lib/queries/public.server', () => ({publicActivities: {byPublisher: mocks.activities}}));
vi.mock('../../src/lib/cooperation/service.server', () => ({cooperation: {resolveContext: mocks.resolve, act: mocks.act}}));
import NeedsPage from '../../src/app/dashboard/projetos/[id]/necessidades/page';
import {E4Error} from '../../src/lib/capabilities/service.server';
import {ActivityError} from '../../src/lib/activities/domain';

const project = {id: '10000000-0000-4000-8000-000000000001', sujeito_id: '10000000-0000-4000-8000-000000000002', titulo: 'Projeto sintético'};
const needs = [
  {id: 'need-a', projeto_id: project.id, descricao: 'Organizar materiais', estado: 'aberta', visibilidade: 'privada', categorias: ['gestao']},
  {id: 'need-b', projeto_id: project.id, descricao: 'Apoio na comunicação', estado: 'aberta', visibilidade: 'visivel', categorias: ['comunicacao']},
];
const interests = [
  {id: 'interest-b', projeto_id: project.id, necessidade_id: 'need-b', necessidade_descricao: needs[1].descricao, sujeito_id: 'person-b', nome_publico: 'Bento sintético', tipo: 'pessoa_fisica', status: 'ativo'},
  {id: 'interest-a', projeto_id: project.id, necessidade_id: 'need-a', necessidade_descricao: needs[0].descricao, sujeito_id: 'person-a', nome_publico: 'Ana sintética', tipo: 'pessoa_fisica', status: 'ativo'},
];
beforeEach(() => {
  vi.resetAllMocks();mocks.needs.mockResolvedValue({project, needs});mocks.interests.mockResolvedValue(interests);mocks.invite.mockResolvedValue(undefined);
  mocks.activities.mockResolvedValue([]);
});
afterEach(cleanup);
async function openPage(query: Record<string, string | string[] | undefined> = {}) {return render(await NeedsPage({params: Promise.resolve({id: project.id}), searchParams: Promise.resolve(query)}));}
function invitation(name: string) {return screen.getByRole('button', {name: `Convidar ${name} pelo fluxo existente`}).closest('form')!;}

it('COOP-01 apresenta a necessidade certa por manifestação, sem associação por posição', async () => {
  await openPage();
  for (const item of interests) {
    const row = screen.getByText(`${item.nome_publico} manifestou interesse · ${item.tipo}`).closest('li')!;
    expect(within(row).getByText(`Necessidade: ${item.necessidade_descricao}`)).toBeTruthy();
    expect(within(invitation(item.nome_publico)).getByText(`Necessidade: ${item.necessidade_descricao}`)).toBeTruthy();
    expect(new FormData(invitation(item.nome_publico)).get('pessoa_id')).toBe(item.sujeito_id);
    expect(new FormData(invitation(item.nome_publico)).get('projeto_id')).toBe(project.id);
  }
  expect(mocks.needs).toHaveBeenCalledWith(project.id);expect(mocks.interests).toHaveBeenCalledWith(project.id);
  expect(mocks.invite).not.toHaveBeenCalled();
});

it('COOP-01 só aciona o convite existente após escolha explícita e mantém seu payload', async () => {
  await openPage();expect(mocks.invite).not.toHaveBeenCalled();
  fireEvent.submit(invitation('Ana sintética'));
  await waitFor(() => expect(mocks.invite).toHaveBeenCalledTimes(1));
  expect(Object.fromEntries((mocks.invite.mock.calls[0][0] as FormData).entries())).toEqual({projeto_id: project.id, pessoa_id: 'person-a', papel: 'colaborador'});
  expect(screen.getAllByText(/A manifestação não cria colaboração/)).toHaveLength(2);
});

it('COOP-01 não apresenta manifestações retiradas nem de outro projeto', async () => {
  mocks.interests.mockResolvedValue([
    ...interests,
    {...interests[0], id: 'withdrawn', nome_publico: 'Pessoa retirada', status: 'retirado'},
    {...interests[1], id: 'foreign', nome_publico: 'Pessoa de outro projeto', projeto_id: 'foreign-project'},
  ]);
  const {container} = await openPage();
  expect(container.textContent).not.toContain('Pessoa retirada');expect(container.textContent).not.toContain('Pessoa de outro projeto');
});

it.each(['organizacao', 'coletivo'])('COOP-01 mantém contexto mas não oferece convite para %s', async tipo => {
  mocks.interests.mockResolvedValue([{...interests[0], tipo}]);await openPage();
  expect(screen.getByText(`Bento sintético manifestou interesse · ${tipo}`)).toBeTruthy();
  expect(screen.queryByRole('button', {name: /Convidar/})).toBeNull();
  expect(screen.getByText(/Este fluxo de convite admite apenas pessoas físicas/)).toBeTruthy();
});

it.each([403, 404])('COOP-01 não renderiza a área do gestor quando o serviço rejeita acesso %s', async status => {
  mocks.needs.mockRejectedValue(new E4Error(status, 'Acesso negado.'));
  await expect(openPage()).rejects.toThrow('NOT_FOUND');
  expect(mocks.interests).not.toHaveBeenCalled();expect(mocks.invite).not.toHaveBeenCalled();
  expect(screen.queryByText('Ana sintética')).toBeNull();
});

const cid = (n: number) => `d1050000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const contextNeeds = [
 {id: cid(1), projeto_id: project.id, descricao: 'Preparar instrumentos', estado: 'aberta', visibilidade: 'visivel', categorias: ['cultura']},
 {id: cid(2), projeto_id: project.id, descricao: 'Divulgar a oficina', estado: 'aberta', visibilidade: 'visivel', categorias: ['comunicacao']},
];
const contextInterests = [
 {id: cid(3), projeto_id: project.id, necessidade_id: cid(2), necessidade_descricao: contextNeeds[1].descricao, sujeito_id: cid(5), nome_publico: 'Bento sintético', tipo: 'pessoa_fisica', status: 'ativo'},
 {id: cid(4), projeto_id: project.id, necessidade_id: cid(1), necessidade_descricao: contextNeeds[0].descricao, sujeito_id: cid(6), nome_publico: 'Ana sintética', tipo: 'pessoa_fisica', status: 'ativo'},
];
const contextActivities = [{id: cid(7), titulo: 'Oficina sintética'}, {id: cid(8), titulo: 'Encontro sintético'}];
const queryA = {necessidade: cid(1), manifestacao: cid(4), atividade: cid(7)};
const queryB = {necessidade: cid(2), manifestacao: cid(3), atividade: cid(8)};
function contextSetup() {
 mocks.needs.mockResolvedValue({project, needs: contextNeeds});mocks.interests.mockResolvedValue(contextInterests);mocks.activities.mockResolvedValue(contextActivities);
 mocks.resolve.mockImplementation(async ({activityId, needId, interestId, providerId, subjectId}) => ({
  projectId: project.id, subjectId, selection: 'explicit', agreement: false,
  activity: {id: activityId, title: contextActivities.find(a => a.id === activityId)!.titulo, state: 'publicada', schedule: 'programada', version: 2},
  need: {id: needId, description: contextNeeds.find(n => n.id === needId)!.descricao, state: 'aberta', visibility: 'visivel', version: 1},
  requester: {id: project.sujeito_id, name: 'Solicitante sintético', state: 'ativo'},
  interested: {id: providerId, name: contextInterests.find(i => i.id === interestId)!.nome_publico, state: 'ativo'},
  interest: {id: interestId, state: 'ativo', version: 1}, collaboration: {id: cid(9), state: 'ativo', role: 'colaborador'},
  email: 'PRIVATE_EMAIL', owner_auth_user_id: 'PRIVATE_ACCOUNT', history: 'PRIVATE_HISTORY',
 }));
}
const contextRegion = () => screen.getByRole('region', {name: 'Contexto consultado'});
const contextForm = () => screen.getByRole('button', {name: 'Consultar contexto'}).closest('form')!;

it('COOP-05 oferece três escolhas explícitas e acessíveis, sem consultar ou escrever ao abrir', async () => {
 contextSetup();await openPage();
 const form = contextForm();expect(form.getAttribute('method')).toBe('get');
 expect(form.getAttribute('action')).toBe(`/dashboard/projetos/${project.id}/necessidades`);
 for (const name of ['Necessidade para consultar', 'Manifestação interessada', 'Atividade do projeto']) {
  const select = within(form).getByRole('combobox', {name}) as HTMLSelectElement;
  expect(select.value).toBe('');expect(select.required).toBe(true);expect(select.disabled).toBe(false);
 }
 expect(mocks.activities).toHaveBeenCalledWith(project.sujeito_id, project.id);
 expect(mocks.resolve).not.toHaveBeenCalled();expect(mocks.invite).not.toHaveBeenCalled();expect(mocks.act).not.toHaveBeenCalled();
 expect(screen.queryByRole('region', {name: 'Contexto consultado'})).toBeNull();
});

it.each([[queryA, contextInterests[1]], [queryB, contextInterests[0]]] as const)('COOP-05 consulta a seleção completa %j com presença obtida no servidor', async (query, person) => {
 contextSetup();await openPage(query);
 expect(mocks.resolve).toHaveBeenCalledExactlyOnceWith({activityId: query.atividade, needId: query.necessidade, interestId: query.manifestacao, providerId: person.sujeito_id, subjectId: project.sujeito_id});
 const region = within(contextRegion());
 expect(region.getByText('Contexto consultado — nenhum acordo registrado por esta ação.')).toBeTruthy();
 for (const text of [project.titulo, person.nome_publico, 'Solicitante sintético', contextNeeds.find(n => n.id === query.necessidade)!.descricao, contextActivities.find(a => a.id === query.atividade)!.titulo]) expect(region.getByText(text)).toBeTruthy();
 expect(contextRegion().textContent).toContain('Publicada');expect(contextRegion().textContent).toContain('Aberta');expect(contextRegion().textContent).toContain('Colaboração ativa');
 expect(contextRegion().textContent).not.toMatch(/PRIVATE|aceite registrado|pagamento|realização registrada/);
 expect(contextRegion().querySelector('a, form, button, input')).toBeNull();
 expect(mocks.invite).not.toHaveBeenCalled();expect(mocks.act).not.toHaveBeenCalled();
});

it('COOP-05 o formulário transporta somente as três escolhas, sem presença ou vínculo presumido', async () => {
 contextSetup();await openPage();const form = contextForm();
 fireEvent.change(within(form).getByLabelText('Necessidade para consultar'), {target: {value: queryA.necessidade}});
 fireEvent.change(within(form).getByLabelText('Manifestação interessada'), {target: {value: queryA.manifestacao}});
 fireEvent.change(within(form).getByLabelText('Atividade do projeto'), {target: {value: queryA.atividade}});
 expect(Object.fromEntries(new FormData(form).entries())).toEqual(queryA);
 expect(mocks.resolve).not.toHaveBeenCalled();expect(mocks.invite).not.toHaveBeenCalled();expect(mocks.act).not.toHaveBeenCalled();
});

it.each([
 {...queryA, necessidade: cid(99)}, {...queryA, manifestacao: cid(99)}, {...queryA, atividade: cid(99)},
 {...queryA, manifestacao: queryB.manifestacao}, {necessidade: queryA.necessidade}, {...queryA, necessidade: [cid(1), cid(2)]},
 {...queryA, subjectId: cid(99), providerId: cid(99)},
])('COOP-05 seleção incompleta/manipulada/de outro projeto não revela contexto %j', async query => {
 contextSetup();await expect(openPage(query)).rejects.toThrow('NOT_FOUND');
 expect(mocks.resolve).not.toHaveBeenCalled();expect(screen.queryByRole('region', {name: 'Contexto consultado'})).toBeNull();
 expect(mocks.invite).not.toHaveBeenCalled();expect(mocks.act).not.toHaveBeenCalled();
});

it.each(['retirado', 'foreign', 'organizacao', 'closed', 'private'])('COOP-05 filtra seleção indisponível %s antes do resolver', async state => {
 contextSetup();
 if (state === 'closed' || state === 'private') mocks.needs.mockResolvedValue({project, needs: contextNeeds.map(n => n.id === cid(1) ? {...n, estado: state === 'closed' ? 'encerrada' : n.estado, visibilidade: state === 'private' ? 'privada' : n.visibilidade} : n)});
 else mocks.interests.mockResolvedValue(contextInterests.map(i => i.id === cid(4) ? {...i, status: state === 'retirado' ? 'retirado' : 'ativo', projeto_id: state === 'foreign' ? cid(99) : project.id, tipo: state === 'organizacao' ? 'organizacao' : 'pessoa_fisica'} : i));
 await expect(openPage(queryA)).rejects.toThrow('NOT_FOUND');expect(mocks.resolve).not.toHaveBeenCalled();
});

it.each([403, 404])('COOP-05 titularidade revogada/terceiro não recebe listas ou contexto (%s)', async status => {
 contextSetup();mocks.needs.mockRejectedValue(new E4Error(status, 'PRIVATE_REASON'));
 await expect(openPage(queryA)).rejects.toThrow('NOT_FOUND');
 expect(mocks.activities).not.toHaveBeenCalled();expect(mocks.resolve).not.toHaveBeenCalled();expect(document.body.textContent).not.toContain('PRIVATE');
});

it.each([403, 404])('COOP-05 revalidação final bloqueia revogação, retirada ou indisponibilidade sem mensagem privada (%s)', async status => {
 contextSetup();mocks.resolve.mockRejectedValue(new ActivityError(status, 'PRIVATE_REASON'));
 await expect(openPage(queryA)).rejects.toThrow('NOT_FOUND');expect(mocks.resolve).toHaveBeenCalledTimes(1);
 expect(document.body.textContent).not.toMatch(/PRIVATE|Preparar instrumentos|Ana sintética/);
 expect(mocks.invite).not.toHaveBeenCalled();expect(mocks.act).not.toHaveBeenCalled();
});

it('COOP-05 reconfirma ao recarregar: resultado anterior não permanece após revogação', async () => {
 contextSetup();const rendered = await openPage(queryA);expect(contextRegion()).toBeTruthy();rendered.unmount();
 mocks.resolve.mockRejectedValue(new ActivityError(404, 'PRIVATE_REASON'));
 await expect(openPage(queryA)).rejects.toThrow('NOT_FOUND');expect(mocks.resolve).toHaveBeenCalledTimes(2);
 expect(screen.queryByRole('region', {name: 'Contexto consultado'})).toBeNull();
});

it('COOP-05 não aceita contexto de outro projeto mesmo autorizado separadamente', async () => {
 contextSetup();const resolve = mocks.resolve.getMockImplementation()!;
 mocks.resolve.mockImplementation(async input => ({...await resolve(input), projectId: cid(99)}));
 await expect(openPage(queryA)).rejects.toThrow('NOT_FOUND');
});

it('COOP-05 indisponibilidade técnica é feedback genérico, sem sucesso falso ou dados antigos', async () => {
 contextSetup();mocks.resolve.mockRejectedValue(Error('PRIVATE_CONNECTION'));
 const {container} = await openPage(queryA);
 expect(screen.getByRole('alert').textContent).toContain('Não foi possível consultar o contexto agora.');
 expect(container.textContent).not.toMatch(/PRIVATE|Ana sintética|Preparar instrumentos|nenhum acordo registrado por esta ação/);
});
