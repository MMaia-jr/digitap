// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
vi.mock('server-only',()=>({}));
const m=vi.hoisted(()=>({viewer:vi.fn(),activities:vi.fn(),memories:vi.fn()}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:m.viewer}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{list:m.activities}}));
vi.mock('../../src/lib/memory/read.server',()=>({publicMemory:{list:m.memories}}));
vi.mock('../../src/lib/queries/initiatives.server',()=>({publicInitiativeLinks:async()=>[]}));
vi.mock('../../src/lib/portfolio-media/identity-publication.server',()=>({publicIdentityPresences:async()=>[]}));
vi.mock('../../src/lib/portfolio-media/portraits.server',()=>({publicPortfolioMedia:async()=>({}),publicMediaSubjectIds:async()=>({})}));
vi.mock('next/navigation',()=>({redirect:(path:string)=>{throw Error('redirect:'+path);}}));
import Home from '../../src/app/page';
import Workspace from '../../src/app/meu-espaco/page';
beforeEach(()=>{vi.clearAllMocks();m.viewer.mockResolvedValue({kind:'visitor'});m.activities.mockResolvedValue([]);m.memories.mockResolvedValue([]);});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
function choices(){const section=screen.getByRole('region',{name:'Como você quer contribuir?'});fireEvent.click(within(section).getByText('Escolher uma contribuição'));return section;}
it('visitante reconhece exatamente três caminhos, seus destinos e consequências sem IA',async()=>{
 render(await Home());const paths=screen.getByRole('group',{name:'Ações principais'});
 expect(within(paths).getAllByRole('link').map(a=>[a.textContent,a.getAttribute('href')])).toEqual([['Explorar','#explorar'],['Continuar meu trabalho','/meu-espaco'],['Contribuir','#contribuir']]);
 for(const link of within(paths).getAllByRole('link')){const id=link.getAttribute('aria-describedby');expect(id).toBeTruthy();expect(document.getElementById(id!)?.textContent?.trim()).toBeTruthy();}
 expect(document.querySelector('#contribuir')).toBeTruthy();expect(document.querySelector('#explorar')).toBeTruthy();
 const section=choices();
 expect(within(section).getByRole('link',{name:'Entrar para contribuir'}).getAttribute('href')).toBe('/login');
 expect(within(section).getByText(/login comum retorna à página inicial/i)).toBeTruthy();
 expect(section.querySelector('a[href="/meu-espaco/ideia"],a[href="/meu-espaco/capacidades"]')).toBeNull();
 expect(within(section).getByRole('link',{name:'Conhecer necessidades públicas'}).getAttribute('href')).toBe('/encontros');
 expect(section.querySelector('form,input,textarea')).toBeNull();
});
it.each([
 ['/dashboard/pessoa-fisica','/dashboard/pessoa-fisica/nova'],
 ['/dashboard','/dashboard/nova-atividade'],
 ['/meu-espaco','/meu-espaco'],
 ['/admin/atividades','/meu-espaco'],
])('contribuição respeita o destino já existente do perfil %s',async(dashboard,activity)=>{
 m.viewer.mockResolvedValue({kind:'ready',dashboard,name:'Pessoa sintética',canInterpret:false});render(await Home());const section=choices();
 for(const [name,path] of [['Apresentar capacidades','/meu-espaco/capacidades'],['Organizar uma ideia','/meu-espaco/ideia'],['Preparar uma atividade',activity]])expect(within(section).getByRole('link',{name}).getAttribute('href')).toBe(path);
 expect(within(section).queryByRole('link',{name:'Entrar para contribuir'})).toBeNull();
 expect(within(section).getByText(/perfil e autorizações/i)).toBeTruthy();
});
it('sessão indisponível não promete retomada ou oferece gravação privada, mas mantém descoberta pública',async()=>{
 m.viewer.mockResolvedValue({kind:'unavailable'});render(await Home());const section=choices();
 expect(screen.getByRole('status').textContent).toMatch(/não foi possível verificar sua sessão/i);
 expect(section.querySelector('a[href="/meu-espaco/ideia"],a[href="/meu-espaco/capacidades"]')).toBeNull();
 expect(within(section).getByRole('link',{name:'Conhecer necessidades públicas'})).toBeTruthy();
});
it('retomada usa o guard e o redirecionamento por perfil existentes, sem inventar retorno pós-login',async()=>{
 await expect(Workspace()).rejects.toThrow('redirect:/login');
 m.viewer.mockResolvedValue({kind:'ready',dashboard:'/dashboard/pessoa-fisica'});
 await expect(Workspace()).rejects.toThrow('redirect:/dashboard/pessoa-fisica');
 m.viewer.mockResolvedValue({kind:'unavailable'});render(await Workspace());
 expect(screen.getByRole('heading',{name:'Serviço indisponível'})).toBeTruthy();
});
it('escolha contextual e onboarding são opcionais e não disparam rede, inferência ou gravação',async()=>{
 const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);const storage=vi.spyOn(Storage.prototype,'setItem');
 try{render(await Home());const section=screen.getByRole('region',{name:'Como você quer contribuir?'});const details=section.querySelector('details')!;expect(details.open).toBe(false);
 fireEvent.click(within(section).getByText('Escolher uma contribuição'));expect(details.open).toBe(true);
 fireEvent.click(within(section).getByText('Escolher uma contribuição'));expect(details.open).toBe(false);
 expect(fetcher).not.toHaveBeenCalled();expect(storage).not.toHaveBeenCalled();
 expect(document.querySelectorAll('[data-territory-art]')).toHaveLength(1);expect(document.querySelector('details[data-home-onboarding]')).toBeTruthy();
 }finally{storage.mockRestore();}
});
it('CSS mantém leitura flexível e foco explícito sem movimento novo',()=>{
 const text=readFileSync('src/components/HomeMultimedia.module.css','utf8');const css=postcss.parse(text);
 let responsive=false,focus=false;css.walkRules(rule=>{if(rule.selector.includes('.intentions'))rule.walkDecls(d=>{if(d.prop==='grid-template-columns'&&d.value.includes('minmax(0,1fr)'))responsive=true;});if(rule.selector.includes(':focus-visible'))focus=true;});
 expect(responsive).toBe(true);expect(focus).toBe(true);
 expect(text).toContain('.contribution');
});
