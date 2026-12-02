// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,within} from '@testing-library/react';
vi.mock('server-only',()=>({}));
const m=vi.hoisted(()=>({activities:vi.fn(),memories:vi.fn(),viewer:vi.fn(),initiatives:vi.fn()}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{list:m.activities}}));
vi.mock('../../src/lib/memory/read.server',()=>({publicMemory:{list:m.memories}}));
vi.mock('../../src/lib/queries/initiatives.server',()=>({publicInitiativeLinks:m.initiatives}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:m.viewer}));
import Home from '../../src/app/page';
import {AppHeader} from '../../src/components/AppHeader';
import {ActivityCard} from '../../src/components/ActivityCard';
import type {PublicActivity} from '../../src/lib/activities/publication';
const demo:PublicActivity={tipo:'atividade-publica.v2',id:'30000000-0000-4000-8000-000000000001',versao:1,titulo:'Oficina fictícia',descricao:'[Demonstração fictícia] Compartilhar saberes.',inicio_previsto:'2030-04-12T18:30:00.000Z',orientacao_acesso:'Entrada fictícia.',referencia_oficial:null,sujeito:{id:'20000000-0000-4000-8000-000000000001',tipo:'pessoa_fisica',nome_publico:'Pessoa fictícia'},estado_programacao:'programada',publicada_em:'2026-11-06T03:00:00.000Z'};
beforeEach(()=>{vi.clearAllMocks();vi.stubEnv('DIGITAP_ACCESS_MODE','invite-only');m.activities.mockResolvedValue([]);m.memories.mockResolvedValue([]);m.initiatives.mockResolvedValue([]);m.viewer.mockResolvedValue({kind:'visitor'});});
afterEach(()=>{cleanup();vi.unstubAllEnvs();});
it('apresenta utilidade antes do slogan, entrada real e exploração nativa única',async()=>{
 render(await Home());
 const heading=screen.getByRole('heading',{level:1,name:'Registre o que você sabe fazer. Encontre o que precisa.'});
 expect(heading.compareDocumentPosition(screen.getByText('Feito de gente. Feito aqui.'))&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(screen.getByRole('link',{name:'Entrar'}).getAttribute('href')).toBe('/login');
 expect(screen.getByRole('link',{name:'Explorar'}).getAttribute('href')).toBe('#explorar');
 expect(document.querySelectorAll('#explorar')).toHaveLength(1);
 const exploration=screen.getByRole('region',{name:'Conheça as possibilidades'});
 for(const [name,href] of [['Encontros','/encontros'],['Atividades','/atividades'],['Biblioteca','/biblioteca-acoes']])expect(within(exploration).getByRole('link',{name:new RegExp(name)}).getAttribute('href')).toBe(href);
 expect(screen.getByText('Explore livremente. Nesta fase experimental, o cadastro é por convite.')).toBeTruthy();
 expect(screen.getByText('Você não precisa criar uma conta para explorar os conteúdos públicos do DigItap.')).toBeTruthy();
});
it('não anuncia convite quando a configuração não o determina',async()=>{
 vi.stubEnv('DIGITAP_ACCESS_MODE','');vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','http://localhost');vi.stubEnv('VERCEL_PROJECT_ID','');
 render(await Home());expect(screen.queryByText(/cadastro é por convite/)).toBeNull();
});
it('preserva marca, entrada do visitante e toda a navegação autenticada',async()=>{
 render(await AppHeader());expect(screen.getByRole('link',{name:'DigItap — início'})).toBeTruthy();
 expect(screen.getByRole('link',{name:'Entrar'}).className).toContain('nav-login');
 cleanup();m.viewer.mockResolvedValue({kind:'ready',name:'Pessoa fictícia',dashboard:'/dashboard/pessoa-fisica',editorial:true});
 render(await AppHeader());
 for(const [name,href] of [['Meu espaço','/meu-espaco'],['Descreva sua ideia','/meu-espaco/ideia'],['Capacidades','/meu-espaco/capacidades'],['Admin','/admin/atividades']])expect(screen.getByRole('link',{name}).getAttribute('href')).toBe(href);
 expect(screen.queryByRole('link',{name:'Entrar'})).toBeNull();
});
it('avisa uma vez somente no agrupamento exclusivamente demonstrativo',async()=>{
 m.activities.mockResolvedValue([demo,{...demo,id:'30000000-0000-4000-8000-000000000002'}]);render(await Home());
 const feed=screen.getByRole('region',{name:'Encontre seu próximo encontro.'});
 expect(within(feed).getAllByText('Cenário demonstrativo')).toHaveLength(1);
 expect(within(feed).getByText('Os exemplos desta seção são fictícios e foram criados para demonstrar como o DigItap funciona.')).toBeTruthy();
 expect(within(feed).queryByText('Demonstração fictícia')).toBeNull();
 expect(feed.textContent).not.toContain('[Demonstração fictícia]');
});
it('feed misto mantém marcação individual sem repetir prefixo nem classificar o real como fictício',async()=>{
 const real={...demo,id:'30000000-0000-4000-8000-000000000003',titulo:'Experiência documentada',descricao:'Descrição pública autorizada.',sujeito:{...demo.sujeito,nome_publico:'Pessoa real autorizada'}};
 m.activities.mockResolvedValue([demo,real]);m.initiatives.mockResolvedValue([{id:'real',titulo:'A Praça'}]);render(await Home());
 expect(screen.queryByText('Cenário demonstrativo')).toBeNull();
 const cards=document.querySelectorAll('.activity-grid .activity-card');
 expect(within(cards[0] as HTMLElement).getAllByText('Demonstração fictícia')).toHaveLength(1);
 expect(cards[0].textContent).not.toContain('[Demonstração fictícia]');
 expect(cards[1].textContent).not.toContain('fictícia');
 expect(screen.getByRole('link',{name:'A Praça'}).getAttribute('href')).toBe('/iniciativa/real');
 expect(demo.descricao).toBe('[Demonstração fictícia] Compartilhar saberes.');
});
it('componente reutilizado fora do agrupamento preserva identificação explícita',()=>{
 render(<ActivityCard activity={demo}/>);expect(screen.getByText('Demonstração fictícia')).toBeTruthy();
});
it('reconhece o marcador legado S09, preserva o cenário e evita chamar ficção de comunidade real',async()=>{
 m.activities.mockResolvedValue([{...demo,descricao:'[Demonstração fictícia · S09] Relato do exercício.'}]);
 render(await Home());expect(screen.getByText('Cenário demonstrativo')).toBeTruthy();
 expect(screen.getByText('S09 · Relato do exercício.')).toBeTruthy();
 expect(screen.queryByText('Da nossa comunidade')).toBeNull();
});
