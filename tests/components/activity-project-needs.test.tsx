// @vitest-environment jsdom
import {cleanup, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import ActivityDetail from '../../src/app/dashboard/atividade/[id]/page';
import {ActivityError} from '../../src/lib/activities/domain';

const mocks = vi.hoisted(() => ({activity: vi.fn(), profile: vi.fn(), record: vi.fn(), viewer: vi.fn(), group: vi.fn(), scope: vi.fn()}));
vi.mock('../../src/lib/activities/service.server', () => ({
  activities: {get: mocks.activity, getRecord: mocks.record},
}));
vi.mock('../../src/lib/queries/projects.server', () => ({managedProfile: mocks.profile}));
vi.mock('../../src/components/Viewer.server', () => ({getViewer: mocks.viewer}));
vi.mock('../../src/lib/discussions/service.server', () => ({projectDiscussion: {availableGroup: mocks.group}}));
vi.mock('../../src/lib/discussions/coop-browser-admission.server', () => ({browserAdmissionScope: mocks.scope}));

const id = '10000000-0000-4000-8000-000000000001';
const project = {id: '10000000-0000-4000-8000-000000000002', titulo: 'Projeto fictício'};
const link = {name: 'Gerenciar necessidades do projeto'};
const activity = {
  id, titulo: 'Oficina fictícia', descricao: 'Relato de demonstração.',
  orientacao_acesso: 'Acesso local', inicio_previsto: '2030-01-10T12:00:00Z',
  estado_editorial: 'publicada', versao_submetida: 1, projeto_id: project.id,
  pode_editar: true,
};

beforeEach(() => {
  mocks.viewer.mockResolvedValue({kind:'unavailable'});
  mocks.group.mockResolvedValue(null);
  mocks.scope.mockReturnValue(undefined);
  mocks.activity.mockResolvedValue(activity);
  mocks.record.mockResolvedValue(null);
  mocks.profile.mockResolvedValue({
    subject: {tipo: 'organizacao'}, projects: [project], availableProjects: [project],
  });
});
afterEach(cleanup);

async function openActivity() {
  render(await ActivityDetail({params: Promise.resolve({id})}));
}

it('links the organization activity to its managed project needs', async () => {
  await openActivity();
  expect(screen.getByRole('link', link).getAttribute('href'))
    .toBe(`/dashboard/projetos/${project.id}/necessidades`);
});

it('withholds the management link when the project is only available via collaboration', async () => {
  mocks.profile.mockResolvedValue({
    subject: {tipo: 'pessoa_fisica'}, projects: [], availableProjects: [project],
  });
  await openActivity();
  expect(screen.queryByRole('link', link)).toBeNull();
});

it('withholds the management link when there is no associated project', async () => {
  mocks.activity.mockResolvedValue({...activity, projeto_id: null});
  await openActivity();
  expect(screen.queryByRole('link', link)).toBeNull();
});

it('opens the private record for an authorised reader without access to the organisation project editor', async () => {
  mocks.activity.mockResolvedValue({...activity,pode_ler_privado:true});
  mocks.profile.mockRejectedValue(new ActivityError(403,'Acesso indisponível.'));
  mocks.record.mockResolvedValue({id,descricao_factual:'Declaração restrita do exercício.',evidencias:[],contestacoes:[]});
  await openActivity();
  expect(screen.getByRole('heading',{name:'Registro privado'})).toBeTruthy();
  expect(screen.getByText('Declaração restrita do exercício.')).toBeTruthy();
  expect(screen.queryByRole('link',link)).toBeNull();
});

it('shows the activity conversation and owner admission links to the editorial owner without private-record flag', async () => {
  const groupId='10000000-0000-4000-8000-000000000003';
  mocks.activity.mockResolvedValue({...activity,pode_ler_privado:false,acesso_editorial:true,pode_editar:false});
  mocks.viewer.mockResolvedValue({kind:'ready',dashboard:'/dashboard/pessoa-fisica',betaOwner:true});
  mocks.group.mockResolvedValue({id:groupId,nome:'Grupo privado'});
  mocks.scope.mockReturnValue({activityId:id,projectId:project.id,groupId});
  await openActivity();
  expect(screen.getByRole('link',{name:'Ver conversa desta atividade'}).getAttribute('href'))
    .toBe(`/dashboard/projetos/${project.id}/conversa?grupo=${groupId}&atividade=${id}`);
  expect(screen.getByRole('link',{name:'Ver pedidos de participação'}).getAttribute('href'))
    .toBe('/meu-espaco/beta/coop');
});
