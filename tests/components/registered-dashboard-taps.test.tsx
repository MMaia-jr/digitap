// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';

const deps = vi.hoisted(() => ({
  personState: vi.fn(),
  institutionalState: vi.fn(),
  managedProfile: vi.fn(),
  getViewer: vi.fn(),
  activitiesList: vi.fn(),
  activityService: vi.fn(),
  publicPortfolio: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/navigation', () => ({ redirect: (path: string) => { throw new Error('redirect:' + path); } }));
vi.mock('../../src/lib/auth/person-access.server', () => ({ personState: deps.personState }));
vi.mock('../../src/lib/auth/dashboard.server', () => ({ institutionalState: deps.institutionalState }));
vi.mock('../../src/lib/queries/projects.server', () => ({ managedProfile: deps.managedProfile }));
vi.mock('../../src/components/Viewer.server', () => ({ getViewer: deps.getViewer }));
vi.mock('../../src/lib/activities/service.server', () => ({ activities: { list: deps.activitiesList }, createActivityService:deps.activityService }));
vi.mock('../../src/lib/queries/portfolio.server', () => ({ publicPortfolio: deps.publicPortfolio }));
vi.mock('../../src/components/ConfirmationCounts', () => ({ ConfirmationCounts: () => null }));
vi.mock('../../src/components/CollaborationInvitations', () => ({ CollaborationInvitations: () => null }));
vi.mock('../../src/components/PublisherPresentation', () => ({ PublisherPresentation: () => <div data-testid="publisher-presentation" /> }));
vi.mock('../../src/components/SubmitActivityForm', () => ({ SubmitActivityForm: () => null }));
vi.mock('../../src/components/WorkspaceOverview', () => ({ WorkspaceOverview: () => null }));
vi.mock('../../src/components/PortfolioEvidenceList', () => ({ PortfolioEvidenceList: () => null }));
vi.mock('../../src/components/AuthForm', () => ({ AuthForm: () => null }));

import PersonDashboard from '../../src/app/dashboard/pessoa-fisica/page';
import OrganizationDashboard from '../../src/app/dashboard/page';

beforeEach(() => {
  vi.clearAllMocks();
  deps.personState.mockResolvedValue({ kind: 'ready', person: { sujeito_id: 'person-id', nome_publico: 'Pessoa de teste', estado: 'ativo' } });
  deps.institutionalState.mockResolvedValue({ kind: 'ready', organization: { id: 'org-id', nome_publico: 'Organização de teste', estado_validacao: 'pendente' } });
  deps.managedProfile.mockResolvedValue({ subject: { id: 'subject-id', bio: null }, projects: [] });
  deps.getViewer.mockResolvedValue({ kind: 'ready', canInterpret: false });
  deps.activitiesList.mockResolvedValue([]);
  deps.activityService.mockReturnValue({list:deps.activitiesList});
  deps.publicPortfolio.mockResolvedValue({ subject: { id: 'subject-id' }, activities: [], evidence: { unavailable: false, items: [] } });
});
afterEach(cleanup);

it('pessoa física cadastrada encontra os Taps dentro do dashboard autorizado', async () => {
  render(await PersonDashboard({ searchParams: Promise.resolve({}) }));
  expect(screen.getByRole('navigation', { name: 'Taps para participar' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Preparar uma atividade' }).getAttribute('href')).toBe('/dashboard/pessoa-fisica/nova');
  expect(screen.getByRole('link', { name: 'Revisar meu perfil' }).getAttribute('href')).toBe('#profile-pessoa-fisica');
  expect(screen.getByRole('link', { name: 'Cadastrar uma organização' }).getAttribute('href')).toBe('/cadastro/organizacao');
  expect(screen.getByRole('link', { name: 'Apresentar minhas capacidades' }).getAttribute('href')).toBe('/meu-espaco/capacidades');
  expect(screen.getByRole('link', { name: 'Organizar uma ideia' }).getAttribute('href')).toBe('/meu-espaco/ideia');
  expect(screen.getByText(/navegação não concede escopos, representação ou autorização de publicação/i)).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Por onde começamos?', level: 1 })).toBeTruthy();
  expect(screen.queryByRole('region', { name: 'Ou conte sua ideia' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'Acompanhar compromissos e evidências' })).toBeNull();
});

it('organização cadastrada encontra os Taps no dashboard com seu destino de atividade', async () => {
  render(await OrganizationDashboard({ searchParams: Promise.resolve({}) }));
  expect(screen.getByRole('navigation', { name: 'Taps para participar' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Preparar uma atividade' }).getAttribute('href')).toBe('/dashboard/nova-atividade');
  expect(screen.getByRole('link', { name: 'Revisar perfil da organização' }).getAttribute('href')).toBe('#profile-organizacao');
  expect(screen.getByRole('link', { name: 'Acessar minha organização' }).getAttribute('href')).toBe('/dashboard/organizacao');
  expect(screen.getByRole('link', { name: 'Apresentar minhas capacidades' }).getAttribute('href')).toBe('/meu-espaco/capacidades');
  expect(screen.getByRole('link', { name: 'Organizar uma ideia' }).getAttribute('href')).toBe('/meu-espaco/ideia');
  expect(screen.getByText(/navegação não concede escopos, representação ou autorização de publicação/i)).toBeTruthy();
});

it('coletivo informal consulta seu vínculo no próprio painel sem entrar no cadastro organizacional', async () => {
  deps.institutionalState.mockResolvedValue({ kind: 'ready', organization: { id: 'collective-id', nome_publico: 'Coletivo de teste', estado_validacao: 'coletivo' } });
  const {container} = render(await OrganizationDashboard({ searchParams: Promise.resolve({}) }));
  const tap = screen.getByRole('link', { name: 'Consultar meu coletivo' });
  expect(tap.getAttribute('href')).toBe('#vinculo-coletivo');
  expect(container.querySelector('#vinculo-coletivo')?.textContent).toContain('Coletivo informal');
  expect(screen.queryByRole('link', { name: 'Acessar minha organização' })).toBeNull();
});

it('conta autorizada encontra a entrada aberta de IA e segue ao editor existente', async () => {
  deps.getViewer.mockResolvedValue({ kind: 'ready', canInterpret: true });
  render(await PersonDashboard({ searchParams: Promise.resolve({}) }));
  expect(screen.getByRole('region', { name: 'Ou conte sua ideia' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Começar' }).getAttribute('href')).toBe('/meu-espaco/ideia#editor-ideia');
});

it('dashboard PF mantém o redirecionamento de visitante ao login e não revela Taps', async () => {
  deps.personState.mockResolvedValue({ kind: 'login' });
  await expect(PersonDashboard({ searchParams: Promise.resolve({}) })).rejects.toThrow('redirect:/login');
});

it('dashboard organizacional mantém o redirecionamento de onboarding', async () => {
  deps.institutionalState.mockResolvedValue({ kind: 'onboarding' });
  await expect(OrganizationDashboard({ searchParams: Promise.resolve({}) })).rejects.toThrow('redirect:/dashboard/organizacao');
});

it.each([
  ['pessoa física', PersonDashboard],
  ['organização', OrganizationDashboard],
])('TAP 08 oferece o destino de acompanhamento de %s', async (name, Dashboard) => {
  deps.activitiesList.mockResolvedValue([{ id: 'activity-id', titulo: 'Oficina de cultura', estado_editorial: 'rascunho', inicio_previsto: '2030-01-01T12:00:00Z' }]);
  const { container } = render(await Dashboard({ searchParams: Promise.resolve({}) }));
  const tap = screen.getByRole('link', { name: name==='pessoa física'?'Acompanhar a atividade mais recentemente criada':'Acompanhar compromissos e evidências' });
  const target = tap.getAttribute('href');
  expect(target).toBe(name==='pessoa física'?'/dashboard/atividade/activity-id#acompanhamento':'#minhas-atividades');
  if(name!=='pessoa física')expect(container.querySelector(target!)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Acompanhar Oficina de cultura' }).getAttribute('href'))
    .toBe('/dashboard/atividade/activity-id#acompanhamento');
});

it('abre diretamente a primeira atividade da lista autorizada por criação, sem escolher pela edição ou título',async()=>{
 deps.activitiesList.mockResolvedValue([
  {id:'new-created',titulo:'Z: atividade mais recentemente criada',estado_editorial:'rascunho',inicio_previsto:'2030-01-01T12:00:00Z',criada_em:'2026-12-05T12:00:00Z',atualizada_em:'2026-12-05T12:00:00Z'},
  {id:'old-edited',titulo:'A: atividade antiga editada depois',estado_editorial:'rascunho',inicio_previsto:'2031-01-01T12:00:00Z',criada_em:'2026-01-01T12:00:00Z',atualizada_em:'2026-12-05T13:00:00Z'},
 ]);
 render(await PersonDashboard({searchParams:Promise.resolve({})}));
 const taps=within(screen.getByRole('navigation',{name:'Taps para participar'}));
 expect(taps.getByRole('link',{name:'Acompanhar a atividade mais recentemente criada'}).getAttribute('href')).toBe('/dashboard/atividade/new-created#acompanhamento');
 expect(taps.getAllByRole('link',{name:/Acompanhar/})).toHaveLength(1);
 expect(taps.queryByRole('link',{name:'Acompanhar compromissos e evidências'})).toBeNull();
 for(const name of ['Preparar uma atividade','Organizar uma ideia','Apresentar minhas capacidades','Explorar a Biblioteca de Ações'])expect(taps.getByRole('link',{name})).toBeTruthy();
 expect(deps.activityService).toHaveBeenCalledExactlyOnceWith({subjectId:'person-id'});
 expect(deps.activitiesList).toHaveBeenCalledOnce();
});

it('sem atividades mantém a entrada para começar sem inventar acompanhamento direto',async()=>{
 render(await PersonDashboard({searchParams:Promise.resolve({})}));
 expect(screen.getByRole('link',{name:'Preparar uma atividade'}).getAttribute('href')).toBe('/dashboard/pessoa-fisica/nova');
 expect(screen.queryByRole('link',{name:/Acompanhar/})).toBeNull();
 expect(screen.getByText(/Sua primeira atividade começa aqui/)).toBeTruthy();
});

it.each([403,503])('consulta de atividades recusada/falha %s não oferece destino privado ou declara lista vazia',async(status)=>{
 deps.activitiesList.mockRejectedValue({status});
 render(await PersonDashboard({searchParams:Promise.resolve({})}));
 expect(screen.queryByRole('link',{name:/Acompanhar/})).toBeNull();
 expect(screen.getByText('Não foi possível carregar suas atividades. Tente novamente em instantes.')).toBeTruthy();
 expect(screen.queryByText(/Sua primeira atividade começa aqui/)).toBeNull();
 expect(screen.getByRole('link',{name:'Preparar uma atividade'})).toBeTruthy();
});

it.each(['login','forbidden','unavailable'])('estado de acesso %s impede consulta e atalho privado',async(kind)=>{
 deps.personState.mockResolvedValue({kind});
 if(kind==='unavailable'){
  render(await PersonDashboard({searchParams:Promise.resolve({})}));
  expect(screen.queryByRole('navigation',{name:'Taps para participar'})).toBeNull();
 }else await expect(PersonDashboard({searchParams:Promise.resolve({})})).rejects.toThrow('redirect:'+ (kind==='login'?'/login':'/dashboard'));
 expect(deps.activitiesList).not.toHaveBeenCalled();expect(deps.activityService).not.toHaveBeenCalled();
});

it('coletivo mantém a seleção pela lista de atividades',async()=>{
 deps.institutionalState.mockResolvedValue({kind:'ready',organization:{id:'collective-id',nome_publico:'Coletivo de teste',estado_validacao:'coletivo'}});
 deps.activitiesList.mockResolvedValue([{id:'collective-activity',titulo:'Atividade coletiva',estado_editorial:'rascunho',inicio_previsto:'2030-01-01T12:00:00Z'}]);
 render(await OrganizationDashboard({searchParams:Promise.resolve({})}));
 expect(screen.getByRole('link',{name:'Acompanhar compromissos e evidências'}).getAttribute('href')).toBe('#minhas-atividades');
 expect(screen.queryByRole('link',{name:'Acompanhar a atividade mais recentemente criada'})).toBeNull();
});

it('contextualizes historical experience and knowledge management from personal trajectory',async()=>{
 render(await PersonDashboard({searchParams:Promise.resolve({})}));
 expect(screen.getByRole('link',{name:'Registrar experiência ou conhecimento'}).getAttribute('href')).toBe('/meu-espaco/presencas/person-id#memory-workspace');
});

it('personal dashboard scopes its list to the personal subject',async()=>{await PersonDashboard({searchParams:Promise.resolve({})});expect(deps.activityService).toHaveBeenCalledWith({subjectId:'person-id'});});

it.each(['rascunho','enviada','em_revisao','aprovada','publicada','devolvida','rejeitada'])('reencontra o registro %s pelo dashboard sem depender de query ou sessão do formulário',async(registro_estado)=>{
 deps.activitiesList.mockResolvedValue([{id:'activity-id',titulo:'Oficina registrada',estado_editorial:'publicada',registro_estado,inicio_previsto:'2026-01-01T12:00:00Z'}]);
 render(await PersonDashboard({searchParams:Promise.resolve({})}));
 expect(screen.getByRole('link',{name:'Consultar registro de Oficina registrada'}).getAttribute('href')).toBe('/dashboard/atividade/activity-id#realizacao-atividade');
 expect(screen.queryByRole('link',{name:'Registrar que aconteceu'})).toBeNull();
 expect(screen.getByRole('link',{name:'Acompanhar Oficina registrada'}).getAttribute('href')).toBe('/dashboard/atividade/activity-id#acompanhamento');
});

it('retoma o resultado de uma atividade privada sem apresentá-lo como enviado à revisão',async()=>{
 deps.activitiesList.mockResolvedValue([{id:'private-activity-id',titulo:'Próxima ação privada',estado_editorial:'rascunho',registro_estado:'rascunho',inicio_previsto:'2026-01-01T12:00:00Z'}]);
 render(await PersonDashboard({searchParams:Promise.resolve({})}));
 expect(screen.getByText('Declaração privada registrada')).toBeTruthy();
 expect(screen.getByText('Não enviada para revisão editorial')).toBeTruthy();
 expect(screen.queryByText('Aguardando revisão editorial')).toBeNull();
 expect(screen.getByRole('link',{name:'Consultar registro de Próxima ação privada'}).getAttribute('href')).toBe('/dashboard/atividade/private-activity-id#realizacao-atividade');
 expect(screen.queryByRole('link',{name:'Registrar que aconteceu'})).toBeNull();
 expect(screen.queryByRole('link',{name:'Ver versão pública'})).toBeNull();
});

it('não inventa registro por uma mensagem de sucesso na URL',async()=>{
 deps.activitiesList.mockResolvedValue([{id:'activity-id',titulo:'Oficina sem registro',estado_editorial:'publicada',registro_estado:null,inicio_previsto:'2026-01-01T12:00:00Z'}]);
 render(await PersonDashboard({searchParams:Promise.resolve({registro:'enviado'})}));
 expect(screen.queryByRole('link',{name:/Consultar registro/})).toBeNull();
 expect(screen.getByRole('link',{name:'Registrar que aconteceu'})).toBeTruthy();
});

const coop03Projects = [
  {id: '20000000-0000-4000-8000-000000000001', titulo: 'Projeto Alfa', descricao: 'Descrição privada Alfa'},
  {id: '20000000-0000-4000-8000-000000000002', titulo: 'Projeto Beta', descricao: 'Descrição privada Beta'},
];
const coop03Activity = {id: 'activity-coop03', titulo: 'Oficina própria', descricao: 'Descrição da atividade.', estado_editorial: 'rascunho', inicio_previsto: '2030-01-01T12:00:00Z', projeto_id: coop03Projects[0].id};
function coop03Profile(availableProjects = coop03Projects) {
  return {subject: {id: 'person-id', bio: null}, projects: [], availableProjects};
}

it('COOP-03 mostra somente o título autorizado no cartão, sem metadados ou links de projeto', async () => {
  deps.managedProfile.mockResolvedValue(coop03Profile());deps.activitiesList.mockResolvedValue([coop03Activity]);
  const {container} = render(await PersonDashboard({searchParams: Promise.resolve({})}));
  const card = screen.getByRole('heading', {name: coop03Activity.titulo}).closest('article')!;
  expect(within(card).getByText('Projeto: Projeto Alfa')).toBeTruthy();
  expect(card.textContent).not.toContain('Descrição privada');
  expect(container.innerHTML).not.toContain(coop03Projects[0].id);
  expect(within(card).getAllByRole('link').some(link => link.getAttribute('href')?.includes('/projetos/'))).toBe(false);
  expect(within(card).queryByText(/necessidade|manifestação|interesse/i)).toBeNull();
});

it('COOP-03 associa dois títulos por ID apesar da ordem invertida e de nomes coincidentes', async () => {
  deps.managedProfile.mockResolvedValue(coop03Profile([...coop03Projects].reverse()));
  deps.activitiesList.mockResolvedValue([
    {...coop03Activity, titulo: 'Projeto Beta'},
    {...coop03Activity, id: 'second-activity', titulo: 'Projeto Alfa', projeto_id: coop03Projects[1].id},
  ]);
  render(await PersonDashboard({searchParams: Promise.resolve({})}));
  const first = within(screen.getByRole('heading', {name: 'Projeto Beta'}).closest('article')!);
  const second = within(screen.getByRole('heading', {name: 'Projeto Alfa'}).closest('article')!);
  expect(first.getByText('Projeto: Projeto Alfa')).toBeTruthy();expect(first.queryByText('Projeto: Projeto Beta')).toBeNull();
  expect(second.getByText('Projeto: Projeto Beta')).toBeTruthy();expect(second.queryByText('Projeto: Projeto Alfa')).toBeNull();
});

it('COOP-03 atividade sem projeto não herda associação dos projetos disponíveis', async () => {
  deps.managedProfile.mockResolvedValue(coop03Profile());deps.activitiesList.mockResolvedValue([{...coop03Activity, projeto_id: null}]);
  render(await PersonDashboard({searchParams: Promise.resolve({})}));
  const card = within(screen.getByRole('heading', {name: coop03Activity.titulo}).closest('article')!);
  expect(card.queryByText(/^Projeto:/)).toBeNull();
});

it('COOP-03 reconfirma a consulta atual e deixa de mostrar projeto após revogação', async () => {
  deps.managedProfile.mockResolvedValue(coop03Profile());deps.activitiesList.mockResolvedValue([coop03Activity]);
  render(await PersonDashboard({searchParams: Promise.resolve({})}));
  expect(screen.getByText('Projeto: Projeto Alfa')).toBeTruthy();cleanup();
  deps.managedProfile.mockResolvedValue({...coop03Profile([]), projects: coop03Projects});
  deps.activitiesList.mockResolvedValue([{...coop03Activity, projeto_titulo: 'Título privado obsoleto', projeto_descricao: 'Conteúdo privado obsoleto', projeto_href: '/dashboard/projetos/privado'}]);
  const {container} = render(await PersonDashboard({searchParams: Promise.resolve({})}));
  for (const text of ['Projeto Alfa', 'Título privado obsoleto', 'Conteúdo privado obsoleto', coop03Activity.projeto_id, '/dashboard/projetos/privado']) expect(container.innerHTML).not.toContain(text);
  expect(screen.queryByText(/^Projeto:/)).toBeNull();
});

it('COOP-03 não substitui projeto indisponível por outro autorizado', async () => {
  deps.managedProfile.mockResolvedValue(coop03Profile([coop03Projects[1]]));deps.activitiesList.mockResolvedValue([coop03Activity]);
  const {container} = render(await PersonDashboard({searchParams: Promise.resolve({})}));
  expect(screen.queryByText(/^Projeto:/)).toBeNull();
  expect(container.innerHTML).not.toContain(coop03Projects[0].id);
  expect(container.textContent).not.toContain(coop03Projects[0].titulo);
});

it('COOP-03 ausência da lista autorizada não permite fallback para projetos do perfil', async () => {
  deps.managedProfile.mockResolvedValue({subject: {id: 'person-id', bio: null}, projects: coop03Projects});
  deps.activitiesList.mockResolvedValue([coop03Activity]);render(await PersonDashboard({searchParams: Promise.resolve({})}));
  expect(screen.queryByText(/^Projeto:/)).toBeNull();
});

it('COOP-03 preserva acompanhamento, edição, ajuda e entradas de realização no cartão correto', async () => {
  deps.managedProfile.mockResolvedValue(coop03Profile());
  deps.activitiesList.mockResolvedValue([
    coop03Activity,
    {...coop03Activity, id: 'published-activity', titulo: 'Oficina publicada', estado_editorial: 'publicada'},
    {...coop03Activity, id: 'recorded-activity', titulo: 'Oficina com registro', estado_editorial: 'publicada', registro_estado: 'enviada'},
  ]);
  render(await PersonDashboard({searchParams: Promise.resolve({})}));
  for (const [title, id] of [[coop03Activity.titulo, coop03Activity.id], ['Oficina publicada', 'published-activity'], ['Oficina com registro', 'recorded-activity']]) {
    const card = within(screen.getByRole('heading', {name: title}).closest('article')!);
    expect(card.getByText('Projeto: Projeto Alfa')).toBeTruthy();
    expect(card.getByRole('link', {name: `Acompanhar ${title}`}).getAttribute('href')).toBe(`/dashboard/atividade/${id}#acompanhamento`);
    expect(card.getByRole('link', {name: 'Pedir ou gerenciar ajuda'}).getAttribute('href')).toBe(`/dashboard/pessoa-fisica/atividade/${id}/ajuda`);
  }
  const draft = within(screen.getByRole('heading', {name: coop03Activity.titulo}).closest('article')!);
  expect(draft.getByRole('link', {name: 'Editar atividade'}).getAttribute('href')).toBe(`/dashboard/atividade/${coop03Activity.id}`);
  const published = within(screen.getByRole('heading', {name: 'Oficina publicada'}).closest('article')!);
  expect(published.getByRole('link', {name: 'Registrar que aconteceu'}).getAttribute('href')).toBe('/dashboard/pessoa-fisica/atividade/published-activity/evidencia');
  const recorded = within(screen.getByRole('heading', {name: 'Oficina com registro'}).closest('article')!);
  expect(recorded.getByRole('link', {name: 'Consultar registro de Oficina com registro'}).getAttribute('href')).toBe('/dashboard/atividade/recorded-activity#realizacao-atividade');
});
