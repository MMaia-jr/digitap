// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement, type ReactNode } from 'react';
import { ExecutionPlanWorkspace, type ExecutionPlan } from '../../src/components/ExecutionPlanWorkspace';

const mocks = vi.hoisted(() => ({ get: vi.fn(), getRecord: vi.fn(), getPlan: vi.fn(), getIdeaDecisionSnapshot: vi.fn(), getIdeaOriginSnapshot: vi.fn(), managedProfile: vi.fn(), getViewer: vi.fn() }));
vi.mock('next/link', () => ({ default: ({ href, children, ...props }: { href: string; children: ReactNode }) => createElement('a', { href, ...props }, children) }));
vi.mock('next/navigation', () => ({ notFound: vi.fn(), redirect: vi.fn() }));
vi.mock('../../src/lib/activities/service.server', () => ({ activities: { get: mocks.get, getRecord: mocks.getRecord, getExecutionPlan: mocks.getPlan, getIdeaDecisionSnapshot: mocks.getIdeaDecisionSnapshot, getIdeaOriginSnapshot: mocks.getIdeaOriginSnapshot } }));
vi.mock('../../src/lib/queries/projects.server', () => ({ managedProfile: mocks.managedProfile }));
vi.mock('../../src/components/Viewer.server', () => ({ getViewer: mocks.getViewer }));
// Keep the existing activity editor independent: ECO-01 may be a distinct
// private interface or route linked from activity management.
vi.mock('../../src/components/ActivityForm', () => ({ ActivityForm: () => createElement('form', { 'aria-label': 'Edição da atividade existente' }) }));
vi.mock('../../src/components/SubmitActivityForm', () => ({ SubmitActivityForm: () => null }));
vi.mock('../../src/components/ReviewForm', () => ({ ReviewForm: () => null }));
vi.mock('../../src/components/EvidenceForm', () => ({ EvidenceForm: () => null }));
vi.mock('../../src/components/ContestRecordForm', () => ({ ContestRecordForm: () => null }));
vi.mock('../../src/components/RevokeAuthorizationForm', () => ({ RevokeAuthorizationForm: () => null }));
vi.mock('../../src/components/RecordWorkflowForm', () => ({ RecordWorkflowForm: () => null }));
vi.mock('../../src/components/RecordForm', () => ({ RecordForm: () => null }));
vi.mock('../../src/components/ScheduleForm', () => ({ ScheduleForm: () => null }));
vi.mock('../../src/components/WithdrawForm', () => ({ WithdrawForm: () => null }));
vi.mock('../../src/components/PublishForm', () => ({ PublishForm: () => null }));

import ActivityDetail from '../../src/app/dashboard/atividade/[id]/page';

const activity = {
  id: '30000000-0000-4000-8000-000000000071',
  criado_por_sujeito_id: '50000000-0000-4000-8000-000000000071',
  titulo: 'Oficina sintética de planejamento',
  descricao: 'Atividade fictícia para testar o plano privado.',
  inicio_previsto: '2035-04-12T18:30:00Z',
  orientacao_acesso: 'Acesso sujeito a confirmação.',
  referencia_oficial: null,
  estado_editorial: 'rascunho',
  versao_submetida: 1,
  pode_editar: true,
  acesso_editorial: false,
  tem_publicacao: false,
  projeto_aprovacao: null,
  projeto_parecer: null,
  motivo_editorial: null,
  motivo_retirada: null,
  numero_versao_publicada: null,
  pode_alterar_programacao: false,
  pode_retirar: false,
  pode_revisar: false,
  pode_publicar: false,
};

async function renderActivityManagement(plan: ExecutionPlan | null = null) {
  mocks.get.mockResolvedValue(activity);
  mocks.getRecord.mockResolvedValue(undefined);
  mocks.getPlan.mockResolvedValue(plan);
  mocks.managedProfile.mockResolvedValue({ subject: { tipo: 'pessoa_fisica' }, availableProjects: [] });
  return render(await ActivityDetail({ params: Promise.resolve({ id: activity.id }) }));
}

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('recupera o relato registrado pelo serviço em duas renderizações independentes da atividade',async()=>{
 const relato='Realizamos a oficina sintética e registramos os resultados para acompanhamento.';
 const record={id:'40000000-0000-4000-8000-000000000072',atividade_id:activity.id,data_realizacao:'2026-12-05',descricao_factual:relato,origem_informacao:JSON.stringify({tipo:'realizacao-pf.v1',participantes:12,registrado_em:'2026-12-05T12:00:00Z'}),estado_apuracao:'declarado',estado_editorial:'enviada',evidencias:[{id:'evidence-id',tipo_fonte:'Foto ou vídeo informado pelo titular',afirmacao_sustentada:relato}],contestacoes:[],conteudo_sha256:'a'.repeat(64)};
 mocks.get.mockResolvedValue({...activity,estado_editorial:'publicada'});
 mocks.getRecord.mockResolvedValue(record);mocks.getPlan.mockResolvedValue(null);
 mocks.managedProfile.mockResolvedValue({subject:{tipo:'pessoa_fisica'},availableProjects:[]});
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({files:[]})}));
 for(let session=0;session<2;session++){
  render(await ActivityDetail({params:Promise.resolve({id:activity.id})}));
  const section=screen.getByRole('region',{name:'Registro privado'});
  expect(section.id).toBe('realizacao-atividade');
  expect(within(section).getByText(relato,{exact:true})).toBeTruthy();
  expect(section.textContent).toContain('Foto ou vídeo informado pelo titular');
  expect(section.textContent).toContain('2026-12-05');
  expect(screen.getByRole('link',{name:'Voltar à área restrita'}).getAttribute('href')).toBe('/dashboard/pessoa-fisica');
  cleanup();
 }
 expect(mocks.getRecord.mock.calls).toEqual([[activity.id],[activity.id]]);
});

it('retoma contexto e resultado privados e não reexpõe a ideia excluída ao reabrir a atividade',async()=>{
 const ideaId='50000000-0000-4000-8000-000000000072';
 const sourceText='Trecho autorizado da memória, versão 2, revisto antes de criar esta atividade.';
 const resultText='Resultado privado: oficina concluída e próximos passos anotados pela pessoa.';
 mocks.get.mockResolvedValue({...activity,pode_ler_privado:true});
 mocks.getRecord.mockResolvedValue({id:'private-record-id',atividade_id:activity.id,data_realizacao:'2026-12-05',descricao_factual:resultText,origem_informacao:'Declaração própria.',estado_apuracao:'declarado',estado_editorial:'rascunho',evidencias:[],contestacoes:[],conteudo_sha256:'a'.repeat(64)});
 mocks.getPlan.mockResolvedValue({version:3,total_previsto_centavos:1250,recursos:[{descricao:'Material já planejado',valor_previsto_centavos:1250}]});
 mocks.getIdeaOriginSnapshot.mockResolvedValue({ideaId,version:4,title:'Escolha revisada',text:sourceText});
 mocks.getIdeaDecisionSnapshot.mockResolvedValue({versao_ideia:4,decisoes:[{chave:'proximo_passo',estado:'PENDENTE',descricao:'Confirmar o próximo encontro'}]});
 mocks.managedProfile.mockResolvedValue({subject:{tipo:'pessoa_fisica'},availableProjects:[]});
 const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>({files:[]})});vi.stubGlobal('fetch',fetcher);
 for(let visit=0;visit<3;visit++){
  if(visit===2){mocks.getIdeaOriginSnapshot.mockResolvedValue(null);mocks.getIdeaDecisionSnapshot.mockResolvedValue(null);}
  const {container}=render(await ActivityDetail({params:Promise.resolve({id:activity.id})}));
  expect(within(screen.getByRole('region',{name:'Registro privado'})).getByText(resultText)).toBeTruthy();
  expect(screen.getByLabelText('Descrição do recurso')).toHaveProperty('value','Material já planejado');
  expect(screen.getByRole('link',{name:'Voltar à área restrita'}).getAttribute('href')).toBe('/dashboard/pessoa-fisica');
  for(const link of within(screen.getByRole('navigation',{name:'Seções do acompanhamento'})).getAllByRole('link')){
   expect(container.querySelector(link.getAttribute('href')!)).toBeTruthy();
  }
  if(visit<2){
   expect(screen.getByText(sourceText).tagName).toBe('BLOCKQUOTE');
   expect(screen.getByRole('link',{name:'Consultar ideia de origem'}).getAttribute('href')).toBe(`/meu-espaco/ideia?ideia=${ideaId}&versao=4`);
   expect(screen.getByText('Confirmar o próximo encontro')).toBeTruthy();
  }else{
   expect(container.textContent).not.toContain(sourceText);
   expect(container.textContent).not.toContain('Confirmar o próximo encontro');
   expect(screen.queryByRole('link',{name:'Consultar ideia de origem'})).toBeNull();
  }
  expect(screen.queryByRole('button',{name:/Publicar/})).toBeNull();cleanup();
 }
 expect(mocks.getRecord.mock.calls).toEqual([[activity.id],[activity.id],[activity.id]]);
 expect(mocks.getIdeaOriginSnapshot).toHaveBeenCalledTimes(3);
 expect(mocks.getIdeaDecisionSnapshot).toHaveBeenCalledTimes(3);
 expect(fetcher.mock.calls.every(([,options])=>!options?.method||options.method==='GET')).toBe(true);
});

it('apresenta o planejamento como área privada acessível pela gestão da atividade', async () => {
  await renderActivityManagement();
  expect(screen.getByRole('form', { name: 'Edição da atividade existente' })).toBeTruthy();
  const plan = screen.queryByRole('region', { name: 'Planejamento privado de recursos e custos previstos' });
  const entry = screen.queryByRole('link', { name: /planejamento privado de recursos e custos previstos/i });
  expect(plan || entry).toBeTruthy();
  if (plan) {
    expect(plan.textContent).toMatch(/previstos/i);
    expect(plan.textContent).toMatch(/não são despesas nem pagamentos/i);
  }
});

it('volta ao painel da pessoa física depois de acompanhar uma atividade própria', async () => {
  await renderActivityManagement();
  expect(screen.getByRole('link', { name: 'Voltar à área restrita' }).getAttribute('href')).toBe('/dashboard/pessoa-fisica');
});

it('volta ao painel da pessoa física quando a atividade própria está em modo de leitura', async () => {
  mocks.get.mockResolvedValue({...activity, pode_editar: false, estado_editorial: 'enviada'});
  mocks.getRecord.mockResolvedValue(undefined);
  mocks.getViewer.mockResolvedValueOnce({kind:'ready', dashboard:'/dashboard/pessoa-fisica'});
  render(await ActivityDetail({ params: Promise.resolve({ id: activity.id }) }));
  expect(screen.getByRole('link', { name: 'Voltar à área restrita' }).getAttribute('href')).toBe('/dashboard/pessoa-fisica');
});

it('só persiste depois da ação explícita de salvar', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  await renderActivityManagement();
  const description = screen.queryByLabelText('Descrição do recurso');
  expect(description).toBeTruthy();
  if (!description) return;
  fireEvent.change(description, { target: { value: 'Materiais sintéticos' } });
  expect(fetcher).not.toHaveBeenCalled();
  const save = screen.queryByRole('button', { name: 'Salvar planejamento' });
  expect(save).toBeTruthy();
  if (!save) return;
  fireEvent.click(save);
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
});

it('identifica quantidades opcionais e o custo como valor previsto', async () => {
  await renderActivityManagement();
  expect(screen.queryByLabelText('Quantidade (opcional)')).toBeTruthy();
  expect(screen.queryByLabelText('Unidade (opcional)')).toBeTruthy();
  expect(screen.queryByLabelText('Valor previsto (R$)')).toBeTruthy();
});

it('mantém o planejamento privado e não oferece publicação automática', async () => {
  await renderActivityManagement();
  const plan = screen.queryByRole('region', { name: 'Planejamento privado de recursos e custos previstos' });
  expect(plan).toBeTruthy();
  expect(plan?.textContent).toMatch(/privado/i);
  expect(plan?.querySelector('button')?.textContent ?? '').not.toMatch(/publicar/i);
});

it('expõe validação por mensagem acessível associada ao custo previsto', async () => {
  await renderActivityManagement();
  const amount = screen.queryByLabelText('Valor previsto (R$)');
  expect(amount).toBeTruthy();
  if (!amount) return;
  fireEvent.change(amount, { target: { value: '-1' } });
  const save = screen.queryByRole('button', { name: 'Salvar planejamento' });
  expect(save).toBeTruthy();
  if (!save) return;
  fireEvent.click(save);
  expect(screen.queryByRole('alert')?.textContent).toMatch(/valor previsto/i);
  expect(amount.getAttribute('aria-describedby')).toBeTruthy();
});

it('informa conflito de versão quando a gravação retorna HTTP 409', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'version_conflict' }), {
    status: 409, headers: { 'Content-Type': 'application/json' },
  }));
  vi.stubGlobal('fetch', fetcher);
  await renderActivityManagement();
  const save = screen.queryByRole('button', { name: 'Salvar planejamento' });
  expect(save).toBeTruthy();
  if (!save) return;
  fireEvent.click(save);
  await waitFor(() => expect(screen.queryByRole('alert')?.textContent).toMatch(/alterado|conflito/i));
});

it('permite navegar por teclado do campo de descrição até salvar', async () => {
  await renderActivityManagement();
  const description = screen.queryByLabelText('Descrição do recurso');
  const save = screen.queryByRole('button', { name: 'Salvar planejamento' });
  expect(description).toBeTruthy();
  expect(save).toBeTruthy();
  if (!description || !save) return;
  const user = userEvent.setup();
  description.focus();
  expect(document.activeElement).toBe(description);
  for (let step = 0; step < 12 && document.activeElement !== save; step += 1) await user.tab();
  expect(document.activeElement).toBe(save);
});

it('abre o planejamento persistido sem preencher dados por suposição', async () => {
  await renderActivityManagement({
    version: 3,
    total_previsto_centavos: 1250,
    recursos: [{ categoria: 'material', descricao: 'Papel reciclado', quantidade: 2, unidade: 'pacotes', valor_previsto_centavos: 1250 }],
  });
  expect(screen.getByLabelText('Descrição do recurso')).toHaveProperty('value', 'Papel reciclado');
  expect(screen.getByLabelText('Valor previsto (R$)')).toHaveProperty('value', '12,50');
  expect(screen.getByText(/total previsto: R\$ 12,50/i)).toBeTruthy();
});

it('permite adicionar e remover linhas de planejamento sem persistência implícita', async () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  await renderActivityManagement();
  const add = screen.getByRole('button', { name: 'Adicionar recurso' });
  fireEvent.click(add);
  expect(screen.getAllByLabelText(/^Descrição do recurso/)).toHaveLength(2);
  expect(fetcher).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Remover recurso 2' }));
  expect(screen.getAllByLabelText(/^Descrição do recurso/)).toHaveLength(1);
  expect(fetcher).not.toHaveBeenCalled();
});

it('informa falha de rede sem perder os campos editados', async () => {
  const fetcher = vi.fn().mockRejectedValue(new Error('offline'));
  vi.stubGlobal('fetch', fetcher);
  await renderActivityManagement();
  const description = screen.getByLabelText('Descrição do recurso');
  fireEvent.change(description, { target: { value: 'Cadeiras emprestadas' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/conexão|rede/i));
  expect(description).toHaveProperty('value', 'Cadeiras emprestadas');
});

it('TAP 08 reúne o plano e o relato existentes na área de acompanhamento', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status: 200 })));
  mocks.get.mockResolvedValue(activity);
  mocks.getPlan.mockResolvedValue(null);
  mocks.getRecord.mockResolvedValue({
    id: 'record-id',
    descricao_factual: 'Oficina declarada pelo responsável.',
    evidencias: [],
    contestacoes: [],
  });
  mocks.managedProfile.mockResolvedValue({ subject: { tipo: 'pessoa_fisica' }, availableProjects: [] });
  render(await ActivityDetail({ params: Promise.resolve({ id: activity.id }) }));
  const followUp = screen.getByRole('region', { name: 'Acompanhamento da atividade' });
  expect(followUp.id).toBe('acompanhamento');
  expect(followUp.contains(screen.getByRole('region', { name: 'Planejamento privado de recursos e custos previstos' }))).toBe(true);
  expect(followUp.contains(screen.getByRole('region', { name: 'Registro privado' }))).toBe(true);
  expect(followUp.contains(screen.getByRole('region', { name: 'Anexos privados' }))).toBe(true);
  expect(followUp.textContent).toMatch(/prestação de contas.*Aldir Blanc/i);
  expect(screen.queryByRole('link', { name: 'Decisões da atividade' })).toBeNull();
  for (const name of ['Planejamento e recursos', 'Realização', 'Evidências privadas']) {
    const link = screen.getByRole('link', { name });
    expect(followUp.querySelector(link.getAttribute('href')!)).toBeTruthy();
  }
});

it('TAP 08 não concede acompanhamento nem consulta registros a um representante com acesso restrito ao envio', async () => {
  mocks.get.mockResolvedValue({ ...activity, autorizacao_organizacional: 'representante' });
  render(await ActivityDetail({ params: Promise.resolve({ id: activity.id }) }));
  expect(screen.queryByRole('region', { name: 'Acompanhamento da atividade' })).toBeNull();
  expect(screen.getByText('Seu acesso a esta atividade é restrito ao envio.').id).toBe('acompanhamento');
  expect(mocks.getPlan).not.toHaveBeenCalled();
  expect(mocks.getRecord).not.toHaveBeenCalled();
});

it('distingue as alternativas excluídas das decisões vigentes da versão de origem', async () => {
  mocks.get.mockResolvedValue({ ...activity, pode_ler_privado: true });
  mocks.getRecord.mockResolvedValue(undefined);
  mocks.getPlan.mockResolvedValue(null);
  mocks.managedProfile.mockResolvedValue({ subject: { tipo: 'pessoa_fisica' }, availableProjects: [] });
  mocks.getIdeaDecisionSnapshot.mockResolvedValue({ versao_ideia: 3, decisoes: [
    { chave: 'custo', estado: 'DEFINIDO', descricao: 'Oferecer gratuitamente' },
    { chave: 'formato', estado: 'PROVISÓRIO', descricao: 'Preparar encontros presenciais' },
    { chave: 'local', estado: 'PENDENTE', descricao: 'Consultar espaços' },
    { chave: 'ingresso', estado: 'EXCLUÍDO', descricao: 'Cobrar inscrição' },
  ] });
  render(await ActivityDetail({ params: Promise.resolve({ id: activity.id }) }));

  const decisions = screen.getByRole('region', { name: 'Decisões na origem da atividade' });
  const current = within(decisions).getByRole('list', { name: 'Decisões e pendências de origem' });
  expect(within(current).getAllByRole('listitem')).toHaveLength(3);
  for (const state of ['Definido', 'Provisório', 'Pendente']) expect(within(current).getByText(state)).toBeTruthy();
  expect(within(current).queryByText('Cobrar inscrição')).toBeNull();
  const excluded = within(decisions).getByText('Alternativas excluídas').closest('details');
  expect(excluded?.hasAttribute('open')).toBe(false);
  expect(excluded?.textContent).toContain('Cobrar inscrição');
  expect(screen.getByRole('link', { name: 'Decisões da atividade' }).getAttribute('href')).toBe('#decisoes-atividade');
  expect(screen.getByRole('link', { name: 'Abrir o planejamento' }).getAttribute('href')).toBe('#planejamento-atividade');
});

 it('recupera a fotografia privada da ideia no acompanhamento autorizado', async()=>{
 mocks.get.mockResolvedValue({...activity,pode_ler_privado:true});
 mocks.getRecord.mockResolvedValue(undefined);
 mocks.getPlan.mockResolvedValue(null);
 mocks.managedProfile.mockResolvedValue({subject:{tipo:'pessoa_fisica'},availableProjects:[]});
 mocks.getIdeaOriginSnapshot.mockResolvedValueOnce({ideaId:'50000000-0000-4000-8000-000000000001',version:3,title:'Memória usada na escolha',text:'Fonte consultada e necessidade revisadas pela pessoa.'});
 render(await ActivityDetail({params:Promise.resolve({id:activity.id})}));
 expect(mocks.getIdeaOriginSnapshot).toHaveBeenCalledWith(activity.id);
 expect(screen.getByText('Fonte consultada e necessidade revisadas pela pessoa.').tagName).toBe('BLOCKQUOTE');
 });
 it('não busca fotografia de origem sem leitura privada da atividade', async()=>{
 mocks.getIdeaOriginSnapshot.mockClear();
 await renderActivityManagement();
 expect(mocks.getIdeaOriginSnapshot).not.toHaveBeenCalled();
 });

function renderCostPlan(recursos: ExecutionPlan['recursos'], total = 0) {
  const plan = { version: 7, total_previsto_centavos: total, recursos };
  return render(createElement(ExecutionPlanWorkspace, { activityId: activity.id, initialPlan: plan }));
}

it('UX-02 apresenta total previsto somente quando todos os recursos têm valor informado', () => {
  renderCostPlan([{ descricao: 'Papel', valor_previsto_centavos: 1250 }, { descricao: 'Tinta', valor_previsto_centavos: 500 }], 1750);
  expect(screen.getByText('Total previsto: R$ 17,50')).toBeTruthy();
  expect(screen.queryByText(/Subtotal conhecido/)).toBeNull();
  expect(screen.queryByText(/valor pendente|Valor ainda não informado/)).toBeNull();
});

it('UX-02 identifica subtotal conhecido e exatamente quais recursos têm valores pendentes', () => {
  renderCostPlan([{ descricao: 'Papel', valor_previsto_centavos: 1250 }, { descricao: 'Transporte' }, { descricao: 'Espaço', valor_previsto_centavos: null }], 1250);
  expect(screen.getByText(/^Subtotal conhecido: R\$ 12,50/).textContent).toContain('2 recursos com valor pendente');
  expect(screen.queryByText(/^Total previsto:/)).toBeNull();
  const rows = screen.getAllByRole('group');
  expect(within(rows[0]).queryByText('Valor ainda não informado.')).toBeNull();
  for (const row of rows.slice(1)) expect(within(row).getByText('Valor ainda não informado.')).toBeTruthy();
});

it('UX-02 não transforma orçamento sem valores em total zero', () => {
  renderCostPlan([{ descricao: 'Transporte' }, { descricao: 'Espaço', valor_previsto_centavos: null }]);
  expect(screen.getByText('Nenhum valor previsto informado.')).toBeTruthy();
  expect(screen.queryByText(/R\$ 0,00/)).toBeNull();
  expect(screen.getAllByText('Valor ainda não informado.')).toHaveLength(2);
});

it('UX-02 distingue zero informado de valor ausente e acompanha o preenchimento sem salvar', () => {
  const fetcher = vi.fn();vi.stubGlobal('fetch', fetcher);
  renderCostPlan([{ descricao: 'Empréstimo', valor_previsto_centavos: 0 }, { descricao: 'Transporte' }]);
  expect(screen.getByText(/^Subtotal conhecido: R\$ 0,00/).textContent).toContain('1 recurso com valor pendente');
  expect(within(screen.getAllByRole('group')[0]).queryByText('Valor ainda não informado.')).toBeNull();
  const amount = screen.getByLabelText('Valor previsto (R$), recurso 2');
  fireEvent.change(amount, { target: { value: '0' } });
  expect(screen.getByText('Total previsto: R$ 0,00')).toBeTruthy();
  expect(screen.queryByText('Valor ainda não informado.')).toBeNull();
  fireEvent.change(amount, { target: { value: '   ' } });
  expect(screen.getByText(/^Subtotal conhecido:/)).toBeTruthy();
  expect(fetcher).not.toHaveBeenCalled();
});

it('UX-02 esclarece valor total do recurso, preservando quantidade, centavos e versão no salvamento explícito', async () => {
  const recursos = [{ descricao: 'Cadeiras', quantidade: 3, unidade: 'unidades', valor_previsto_centavos: 1250 }];
  const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ plano: { version: 8, total_previsto_centavos: 1250, recursos } }) });
  vi.stubGlobal('fetch', fetcher);
  renderCostPlan(recursos, 1250);
  const help = screen.getByText(/valor previsto total de cada recurso/i);
  expect(help.textContent).toMatch(/não.*multiplicação.*quantidade/i);
  expect(screen.getByLabelText('Valor previsto (R$)').getAttribute('aria-describedby')?.split(' ')).toContain(help.id);
  expect(screen.getByText('Total previsto: R$ 12,50')).toBeTruthy();
  expect(fetcher).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await waitFor(() => expect(screen.getByText('Planejamento privado salvo.')).toBeTruthy());
  expect(fetcher).toHaveBeenCalledTimes(1);
  const [url, options] = fetcher.mock.calls[0];
  expect(url).toBe(`/api/atividades/${activity.id}/planejamento`);
  expect(options.method).toBe('PATCH');
  expect(JSON.parse(options.body)).toEqual({ versao_esperada: 7, recursos });
});

it('UX-02 mantém valores ausentes e zero distintos no payload e após resposta de salvamento', async () => {
  const recursos = [{ descricao: 'Papel', valor_previsto_centavos: 1250 }, { descricao: 'Empréstimo', valor_previsto_centavos: 0 }, { descricao: 'Transporte' }];
  const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ plano: { version: 8, total_previsto_centavos: 1250, recursos } }) });
  vi.stubGlobal('fetch', fetcher);renderCostPlan(recursos, 1250);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await waitFor(() => expect(screen.getByText('Planejamento privado salvo.')).toBeTruthy());
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ versao_esperada: 7, recursos });
  expect(screen.getByText(/^Subtotal conhecido: R\$ 12,50/)).toBeTruthy();
  expect(screen.getByLabelText('Valor previsto (R$), recurso 2')).toHaveProperty('value', '0,00');
  expect(screen.getByLabelText('Valor previsto (R$), recurso 3')).toHaveProperty('value', '');
});

it.each(['-1', '1,234', 'NaN', '90071992547409,92'])('UX-02 mantém validação monetária e oculta totais com valor inválido %s', raw => {
  const fetcher = vi.fn();vi.stubGlobal('fetch', fetcher);
  renderCostPlan([{ descricao: 'Papel', valor_previsto_centavos: 1250 }], 1250);
  const amount = screen.getByLabelText('Valor previsto (R$)');
  fireEvent.change(amount, { target: { value: raw } });
  expect(screen.getByText('Total previsto indisponível até corrigir os valores.')).toBeTruthy();
  expect(screen.queryByText(/^(Total previsto:|Subtotal conhecido:)/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  const alert = screen.getByRole('alert');
  expect(alert.textContent).toMatch(/valor previsto/i);
  expect(amount.getAttribute('aria-describedby')?.split(' ')).toContain(alert.id);
  expect(fetcher).not.toHaveBeenCalled();
});

it('UX-02 mantém a soma indisponível quando os centavos excedem o limite seguro', () => {
  renderCostPlan([{ descricao: 'Primeiro', valor_previsto_centavos: Number.MAX_SAFE_INTEGER }, { descricao: 'Segundo', valor_previsto_centavos: 1 }]);
  expect(screen.getByText('Total previsto indisponível até corrigir os valores.')).toBeTruthy();
  expect(screen.queryByText(/^(Total previsto:|Subtotal conhecido:)/)).toBeNull();
});

it('UX-02 não exibe total zero em rascunho vazio nem após remover todos os recursos', () => {
  render(createElement(ExecutionPlanWorkspace, { activityId: activity.id, initialPlan: null }));
  expect(screen.getByText('Nenhum valor previsto informado.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Remover recurso 1' }));
  expect(screen.getByText('Nenhum valor previsto informado.')).toBeTruthy();
  expect(screen.queryByText(/R\$ 0,00/)).toBeNull();
});

const ux03Plan: ExecutionPlan = { version: 8, total_previsto_centavos: 1250, recursos: [{ descricao: 'Papel', quantidade: 2, valor_previsto_centavos: 1250 }] };
const continueLink = () => screen.queryByRole('link', { name: 'Continuar para a realização' });

it('UX-03 só oferece continuidade após confirmação do servidor, com destino real e acesso por teclado', async () => {
  let confirm!: (response: Response) => void;
  const fetcher = vi.fn(() => new Promise<Response>(resolve => { confirm = resolve; }));vi.stubGlobal('fetch', fetcher);
  const { container } = await renderActivityManagement(ux03Plan);
  expect(continueLink()).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(continueLink()).toBeNull();
  await act(async () => confirm(Response.json({ plano: ux03Plan })));
  expect(screen.getByText('Planejamento privado salvo.')).toBeTruthy();
  const link = screen.getByRole('link', { name: 'Continuar para a realização' });
  expect(link.getAttribute('href')).toBe('#realizacao-atividade');
  expect(container.querySelector(link.getAttribute('href')!)).toBeTruthy();
  screen.getByRole('button', { name: 'Salvar planejamento' }).focus();
  await userEvent.setup().tab();
  expect(document.activeElement).toBe(link);
});

it.each(['edit', 'add', 'remove'])('UX-03 retira a continuidade se houver alteração pendente: %s', async kind => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ plano: ux03Plan })));
  await renderActivityManagement(ux03Plan);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await screen.findByRole('link', { name: 'Continuar para a realização' });
  if (kind === 'edit') fireEvent.change(screen.getByLabelText('Descrição do recurso'), { target: { value: 'Papel revisado' } });
  if (kind === 'add') fireEvent.click(screen.getByRole('button', { name: 'Adicionar recurso' }));
  if (kind === 'remove') fireEvent.click(screen.getByRole('button', { name: 'Remover recurso 1' }));
  expect(screen.getByText('Alterações ainda não salvas.')).toBeTruthy();
  expect(continueLink()).toBeNull();
});

it.each(['network', 'conflict', 'http', 'json'])('UX-03 não mantém continuidade após falha %s e conserva o conteúdo editado', async kind => {
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ plano: ux03Plan }));
  if (kind === 'network') fetcher.mockRejectedValueOnce(new Error('offline'));
  else if (kind === 'json') fetcher.mockResolvedValueOnce(new Response('invalid JSON'));
  else fetcher.mockResolvedValueOnce(Response.json({ message: 'Não foi possível salvar.' }, { status: kind === 'conflict' ? 409 : 403 }));
  vi.stubGlobal('fetch', fetcher);await renderActivityManagement(ux03Plan);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await screen.findByRole('link', { name: 'Continuar para a realização' });
  fireEvent.change(screen.getByLabelText('Descrição do recurso'), { target: { value: 'Papel revisado' } });
  fireEvent.change(screen.getByLabelText('Valor previsto (R$)'), { target: { value: '15,25' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await screen.findByRole('alert');
  expect(continueLink()).toBeNull();
  expect(screen.getByLabelText('Descrição do recurso')).toHaveProperty('value', 'Papel revisado');
  expect(screen.getByLabelText('Valor previsto (R$)')).toHaveProperty('value', '15,25');
  expect(screen.getByText('Alterações ainda não salvas.')).toBeTruthy();
});

it.each(['unavailable', 'editorialWithoutRecord'])('UX-03 não oferece destino indisponível ou não autorizado: %s', async kind => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ plano: ux03Plan })));
  if (kind === 'unavailable') mocks.getRecord.mockRejectedValueOnce(new Error('unavailable'));
  else mocks.get.mockResolvedValueOnce({ ...activity, acesso_editorial: true });
  const { container } = await renderActivityManagement(ux03Plan);
  expect(container.querySelector('#realizacao-atividade')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await screen.findByText('Planejamento privado salvo.');
  expect(continueLink()).toBeNull();
});

it('UX-03 omite continuidade por padrão quando o consumidor não confirma a seção disponível', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ plano: ux03Plan })));
  renderCostPlan(ux03Plan.recursos, 1250);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await screen.findByText('Planejamento privado salvo.');
  expect(continueLink()).toBeNull();
});

it('UX-03 oculta continuidade e bloqueia edição enquanto aguarda nova confirmação', async () => {
  let confirm!: (response: Response) => void;
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ plano: ux03Plan })).mockImplementationOnce(() => new Promise<Response>(resolve => { confirm = resolve; }));
  vi.stubGlobal('fetch', fetcher);await renderActivityManagement(ux03Plan);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  await screen.findByRole('link', { name: 'Continuar para a realização' });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar planejamento' }));
  expect(continueLink()).toBeNull();
  expect(screen.getByRole('group')).toHaveProperty('disabled', true);
  expect(screen.getByRole('button', { name: 'Adicionar recurso' })).toHaveProperty('disabled', true);
  await act(async () => confirm(Response.json({ plano: ux03Plan })));
  expect(continueLink()).toBeTruthy();
  expect(screen.getByRole('group')).toHaveProperty('disabled', false);
});
