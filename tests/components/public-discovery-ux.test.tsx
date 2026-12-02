// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,within,fireEvent} from '@testing-library/react';
vi.mock('server-only',()=>({}));
const m=vi.hoisted(()=>({activities:vi.fn(),memories:vi.fn()}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{list:m.activities}}));
vi.mock('../../src/lib/memory/read.server',()=>({publicMemory:{list:m.memories}}));
import Activities from '../../src/app/atividades/page';
import Library from '../../src/app/biblioteca-acoes/page';
import {EncountersWorkspace} from '../../src/components/E4Workspaces';
import {parseSnapshot} from '../../src/lib/activities/publication';
const demo=parseSnapshot({tipo:'atividade-publica.v2',id:'30000000-0000-4000-8000-000000000001',versao:1,titulo:'Oficina comunitária fictícia',descricao:'[Demonstração fictícia · S09] Encontro para compartilhar saberes.',inicio_previsto:'2030-04-12T18:30:00.000Z',orientacao_acesso:'Entrada gratuita fictícia.',referencia_oficial:null,sujeito:{id:'20000000-0000-4000-8000-000000000001',tipo:'pessoa_fisica',nome_publico:'Pessoa Fictícia'},estado_programacao:'cancelada',publicada_em:'2026-11-06T03:00:00.000Z'});
beforeEach(()=>{vi.clearAllMocks();m.activities.mockResolvedValue([demo]);m.memories.mockResolvedValue([]);});
afterEach(cleanup);
it('atividades oferece contexto, data, estado e dois destinos reais no card existente',async()=>{
 render(await Activities());
 expect(screen.getByRole('navigation',{name:'Caminho da página'})).toBeTruthy();
 const card=screen.getByRole('article');
 expect(within(card).getByRole('link',{name:'Ver Detalhes'}).getAttribute('href')).toBe('/atividade/'+demo.id);
 expect(within(card).getByRole('link',{name:'Pessoa Fictícia'}).getAttribute('href')).toBe('/perfil/20000000-0000-4000-8000-000000000001');
 expect(within(card).getByText('Demonstração fictícia')).toBeTruthy();
 expect(within(card).getByText('cancelada')).toBeTruthy();
 expect(card.querySelector('time')?.getAttribute('datetime')).toBe(demo.inicio_previsto);
});
it('atividades diferencia vazio e indisponibilidade sem fabricar cards ou expor erros',async()=>{
 m.activities.mockResolvedValue([]);render(await Activities());
 expect(screen.getByText('Nenhuma atividade publicada disponível.')).toBeTruthy();expect(screen.queryByRole('article')).toBeNull();
 cleanup();m.activities.mockRejectedValue(new Error('SEGREDO_INTERNO'));render(await Activities());
 expect(screen.getByRole('status').textContent).toContain('Consulta indisponível');
 expect(document.body.textContent).not.toContain('SEGREDO_INTERNO');expect(screen.queryByRole('article')).toBeNull();
});
it('encontros identifica a sugestão, preserva fundamento e acesso por identidade só na manifestação',()=>{
 render(<EncountersWorkspace subjects={[]} interests={[]} matches={[{synthetic:true,projectId:'projeto',needOwnerSubjectId:'titular',needId:'necessidade',capabilityId:'capacidade',subjectId:'pessoa',subjectName:'Pessoa Fictícia',projectTitle:'Projeto fictício',needDescription:'Apoio em oficinas',description:'Facilita oficinas',category:'cultura',conditions:'Combinar horários',needConditions:'Sem cobrança',reason:'Categoria declarada em comum: cultura.',certainty:'sugestao_nao_confirmada'}]}/>);
 const card=screen.getByRole('article',{name:'Sugestão para Projeto fictício'});
 expect(within(card).getByText('Exercício demonstrativo · participantes fictícios')).toBeTruthy();
 expect(within(card).getByText('Categoria declarada em comum: cultura.')).toBeTruthy();
 const action=within(card).getByRole('link',{name:'Entrar para manifestar interesse'});
 expect(action.getAttribute('href')).toBe('/login?necessidade=necessidade');
 expect(action.getAttribute('aria-describedby')).toBe('encontros-identificacao');
 expect(screen.getByText('Identificação é necessária para registrar sua manifestação.').id).toBe('encontros-identificacao');
 expect(screen.queryByRole('button',{name:'Manifestar interesse'})).toBeNull();
 expect(within(card).getByRole('link',{name:'Pessoa Fictícia'}).getAttribute('href')).toBe('/perfil/pessoa');
});
it('biblioteca tem um H1, pesquisa GET e modelos com divulgação progressiva sem perder conteúdo ou destino',async()=>{
 render(await Library({searchParams:Promise.resolve({busca:'agroecologia'})}));
 expect(screen.getAllByRole('heading',{level:1})).toHaveLength(1);
 expect(screen.getByRole('heading',{name:'Biblioteca de Ações',level:2})).toBeTruthy();
 const search=screen.getByRole('search');expect(search.getAttribute('action')).toBe('/biblioteca-acoes');expect(screen.getByLabelText('O que você quer compreender?')).toHaveProperty('value','agroecologia');
 const detail=screen.getAllByText('Ver etapas e cuidados')[0].closest('details')!;
 expect(detail.open).toBe(false);fireEvent.click(detail.querySelector('summary')!);
 expect(detail.textContent).toContain('Etapas sugeridas');expect(detail.textContent).toContain('Cuidados');
 expect(screen.getAllByRole('link',{name:/^Adaptar /})[0].getAttribute('href')).toMatch(/^\/dashboard\/pessoa-fisica\/nova\?modelo=/);
 expect(m.memories).toHaveBeenCalledWith({search:'agroecologia'});
});
