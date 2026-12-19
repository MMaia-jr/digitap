// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import PersonDashboard from '../../src/app/dashboard/pessoa-fisica/page';
import ProjectConversation from '../../src/app/dashboard/projetos/[id]/conversa/page';

const {list,read}=vi.hoisted(()=>({list:vi.fn(),read:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock('../../src/lib/discussions/service.server',()=>({discussionEnabled:()=>true,projectDiscussion:{read}}));
vi.mock('../../src/lib/activities/service.server',()=>({createActivityService:()=>({list})}));
vi.mock('../../src/lib/auth/person-access.server',()=>({personState:async()=>({kind:'ready',person:{sujeito_id:'p',nome_publico:'Pessoa A',estado:'ativo'}})}));
vi.mock('../../src/lib/queries/projects.server',()=>({managedProfile:async()=>({subject:{},projects:[],availableProjects:[]})}));
vi.mock('../../src/lib/queries/portfolio.server',()=>({publicPortfolio:async()=>undefined}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:async()=>undefined}));
vi.mock('../../src/components/PublisherPresentation',()=>({PublisherPresentation:()=>null}));
vi.mock('../../src/components/ConfirmationCounts',()=>({ConfirmationCounts:()=>null}));
vi.mock('../../src/components/CollaborationInvitations',()=>({CollaborationInvitations:()=>null}));

const first={id:'10000000-0000-4000-8000-000000000001',titulo:'Mutirão',projeto_id:'projeto',inicio_previsto:'2026-12-30T12:00:00Z',criada_em:'2026-12-19T15:00:00Z',estado_editorial:'rascunho'};
const second={...first,id:'10000000-0000-4000-8000-000000000002',criada_em:'2026-12-19T16:00:00Z',estado_editorial:'devolvida'};

afterEach(()=>{cleanup();vi.clearAllMocks();});

it('distingue homônimos no painel pela criação e pelo estado real',async()=>{
 list.mockResolvedValue([first,second]);
 render(await PersonDashboard({searchParams:Promise.resolve({})}));
 const cards=screen.getAllByRole('heading',{name:'Mutirão'}).map(heading=>heading.closest('article')!);
 expect(list).toHaveBeenCalledWith({includeCreatedAt:true});
 expect(within(cards[0]).getByText('Rascunho privado')).toBeTruthy();
 expect(within(cards[1]).getByText('Devolvida')).toBeTruthy();
 expect(cards[0].querySelector('time[datetime="'+first.criada_em+'"]')).toBeTruthy();
 expect(cards[1].querySelector('time[datetime="'+second.criada_em+'"]')).toBeTruthy();
});

it('identifica autoria e estado da decisão, separando-a do aval, e distingue opções de atividade',async()=>{
 list.mockResolvedValue([first,second]);
 read.mockResolvedValue({title:'Projeto',subjectId:'p',viewerScope:'a:p',canWrite:true,older:null,entries:[
  {id:'decisao',autor:'Pessoa A',texto:'A próxima ação é reunir as fontes.',tipo:'decisao'},
 ]});
 render(await ProjectConversation({params:Promise.resolve({id:'projeto'}),searchParams:Promise.resolve({})}));
 const article=screen.getByText('A próxima ação é reunir as fontes.').closest('article')!;
 expect(within(article).getByText('Decisão registrada por Pessoa A')).toBeTruthy();
 expect(within(article).getByText(/Registro de participante/)).toBeTruthy();
 expect(within(article).getByText(/A aprovação institucional segue o fluxo de governança/)).toBeTruthy();
 fireEvent.change(screen.getByLabelText('Tipo de registro'),{target:{value:'decisao'}});
 const options=within(screen.getByLabelText('Vincular atividade deste projeto'));
 expect(options.getByRole('option',{name:/Mutirão.*Rascunho privado.*12:00/})).toBeTruthy();
 expect(options.getByRole('option',{name:/Mutirão.*Devolvida.*13:00/})).toBeTruthy();
});

it('mostra referências distintas quando título, data e estado coincidem',async()=>{
 const twin={...first,id:second.id};
 list.mockResolvedValue([first,twin]);
 render(await PersonDashboard({searchParams:Promise.resolve({})}));
 const cards=screen.getAllByRole('heading',{name:'Mutirão'}).map(heading=>heading.closest('article')!);
 expect(cards[0].textContent).toContain('Referência '+first.id);
 expect(cards[1].textContent).toContain('Referência '+twin.id);
});
