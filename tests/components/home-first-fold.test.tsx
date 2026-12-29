// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
import {cleanup,render,screen,within,fireEvent} from '@testing-library/react';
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
 const heading=screen.getByRole('heading',{level:1,name:'Conhecimento em ação. Memória para continuar.'});
 expect(heading.compareDocumentPosition(screen.getByText('Feito de gente. Feito aqui.'))&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(screen.getByRole('link',{name:'Continuar meu trabalho'}).getAttribute('href')).toBe('/meu-espaco');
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
 render(await AppHeader());fireEvent.click(screen.getByText('Menu'));
 for(const [name,href] of [['Meu espaço','/meu-espaco'],['Criar','/meu-espaco/ideia'],['Capacidades','/meu-espaco/capacidades'],['Admin','/admin/atividades']])expect(screen.getByRole('link',{name}).getAttribute('href')).toBe(href);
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

it('integra uma única paisagem à abertura e ativa a linguagem de terminal apenas na home',async()=>{
 render(await Home());
 const hero=document.querySelector('[data-vis-hero]')!;
 expect(document.querySelector('[data-home-terminal]')).not.toBeNull();
 expect(hero.querySelectorAll('[data-territory-art]')).toHaveLength(1);
 expect(document.querySelectorAll('[data-territory-art]')).toHaveLength(1);
 expect(document.body.matches('body:has(.home-feed[data-home-terminal])')).toBe(true);
 expect(within(screen.getByRole('group',{name:'Ações principais'})).getAllByRole('link')).toHaveLength(3);
 expect(hero.textContent).not.toMatch(/\[OK\]|rede.*online|inteligência.*sincronizada|modelos.*carregados/i);
 cleanup();expect(document.body.matches('body:has(.home-feed[data-home-terminal])')).toBe(false);
});
it('onboarding é opcional e nativo, com três orientações sem pedidos de dados ou gravações',async()=>{
 render(await Home());const details=document.querySelector('details[data-home-onboarding]') as HTMLDetailsElement;
 expect(details).not.toBeNull();expect(details.open).toBe(false);
 const fetch=vi.fn(),write=vi.spyOn(Storage.prototype,'setItem');vi.stubGlobal('fetch',fetch);
 try{
  fireEvent.click(within(details).getByText('Como começar'));expect(details.open).toBe(true);
  expect(within(details).getAllByRole('listitem')).toHaveLength(3);
  expect(details.querySelector('form,input,textarea,iframe,img')).toBeNull();
  expect(within(details).getByText(/Você decide o que preservar e compartilhar/)).toBeTruthy();
  fireEvent.click(within(details).getByText('Como começar'));expect(details.open).toBe(false);
  expect(fetch).not.toHaveBeenCalled();expect(write).not.toHaveBeenCalled();
 }finally{vi.unstubAllGlobals();write.mockRestore();}
});
it('continuação autenticada usa Meu espaço existente, sem nova rota ou autorização',async()=>{
 m.viewer.mockResolvedValue({kind:'ready',dashboard:'/dashboard/pessoa-fisica',name:'Titular sintético'});
 render(await Home());const hero=document.querySelector('[data-vis-hero]') as HTMLElement;
 expect(within(hero).getByRole('link',{name:'Continuar meu trabalho'}).getAttribute('href')).toBe('/meu-espaco');
 expect(within(hero).queryByRole('link',{name:'Entrar'})).toBeNull();
 expect(within(hero).getByRole('link',{name:'Explorar'}).getAttribute('href')).toBe('#explorar');
});
it('a identidade compartilhada não depende mais da presença da home',()=>{
 const css=readFileSync('src/app/product-system.css','utf8');
 const block=css.split('/* digitap-terminal:start */')[1]?.split('/* digitap-terminal:end */')[0];
 expect(block).toBeTruthy();expect(block).toContain('body[data-digitap-interface="terminal"]');
 expect(block).not.toContain('body:has(.home-feed[data-home-terminal])');
 expect(block).toContain('prefers-reduced-motion');
});

it('contraste noturno preserva títulos, datas, pular conteúdo e Criar autenticado',()=>{
 // Deterministic source-CSS contract; this does not claim browser-computed styles.
 const product=postcss.parse(readFileSync('src/app/product-system.css','utf8'));
 const global=postcss.parse(readFileSync('src/app/globals.css','utf8'));
 const home=postcss.parse(readFileSync('src/components/HomeMultimedia.module.css','utf8'));
 const scope='body[data-digitap-interface="terminal"]';
 const value=(root:ReturnType<typeof postcss.parse>,selector:string,property:string)=>{
  let found:string|undefined;root.walkRules(rule=>{if(rule.selector===selector)rule.walkDecls(property,d=>{found=d.value;});});return found;
 };
 const tokens=new Map<string,string>();product.walkRules(rule=>{if(rule.selector===scope&&!rule.parent?.toString().startsWith('@media print'))rule.walkDecls(d=>{if(d.prop.startsWith('--'))tokens.set(d.prop,d.value);});});
 const resolve=(input:string):string=>{const variable=input.match(/^var\((--[\w-]+)\)$/);return variable?resolve(tokens.get(variable[1])!):input;};
 const luminance=(input:string)=>{
  const v=resolve(input);const hex=v==='#fff'||v==='white'?'ffffff':v.replace('#','');
  const channels=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4));
  return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
 };
 const ratio=(a:string,b:string)=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 const surface=value(home,'.activityGrid','background')!;
 const cases=[
  ['título',value(product,scope+' .activity-card h3 a','color')??value(global,'.activity-card h3 a','color')!,surface],
  ['data',value(product,scope+' .activity-card .card-date','color')??value(global,'.card-date','color')!,surface],
  ['pular conteúdo',value(product,scope+' .skip','color')??'var(--accent)',value(product,scope+' .skip','background')??value(global,'.skip','background')!],
  ['Criar',value(product,scope+' .app-header nav>.nav-create','color')??value(product,scope+' .app-header nav>a','color')!,value(product,scope+' .app-header nav>.nav-create','background')??value(product,'.app-header nav .nav-create','background')!],
 ];
 for(const [name,foreground,background] of cases)expect.soft(ratio(foreground,background),name).toBeGreaterThanOrEqual(4.5);
});
