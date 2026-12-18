// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,within} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
import {createHash} from 'node:crypto';
vi.mock('server-only',()=>({}));
const m=vi.hoisted(()=>({viewer:vi.fn()}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:m.viewer}));
vi.mock('../../src/components/AuthForm',()=>({AuthForm:()=>null}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{list:async()=>[]}}));
vi.mock('../../src/lib/memory/read.server',()=>({publicMemory:{list:async()=>[]}}));
vi.mock('../../src/lib/queries/initiatives.server',()=>({publicInitiativeLinks:async()=>[]}));
vi.mock('../../src/lib/portfolio-media/identity-publication.server',()=>({publicIdentityPresences:async()=>[]}));
vi.mock('../../src/lib/portfolio-media/portraits.server',()=>({publicPortfolioMedia:async()=>({}),publicMediaSubjectIds:async()=>({})}));
import Home from '../../src/app/page';
import {AppHeader} from '../../src/components/AppHeader';
beforeEach(()=>m.viewer.mockResolvedValue({kind:'visitor'}));afterEach(cleanup);
it('marca existente, território e três entradas compõem um hero único com orientação opcional',async()=>{
 const {container}=render(await Home());const hero=container.querySelector('[data-brand-territory]')!;
 expect(hero).not.toBeNull();expect(within(hero as HTMLElement).getByText('Do território para o mundo')).toBeTruthy();
 expect(hero.querySelectorAll('[data-territory-art]')).toHaveLength(1);
 const paths=within(hero as HTMLElement).getByRole('group',{name:'Ações principais'});
 expect(paths.parentElement).toBe(hero);expect(paths.getAttribute('data-home-intents')).not.toBeNull();
 expect(within(paths).getAllByRole('link').map(a=>a.textContent)).toEqual(['Explorar','Continuar meu trabalho','Contribuir']);
 expect(hero.querySelector('details[data-home-onboarding]')?.closest('[data-home-guidance]')).not.toBeNull();
 expect(container.querySelector('iframe,canvas')).toBeNull();
});
it('header usa a mesma gramática e conserva acesso editorial, sessão e destinos',async()=>{
 m.viewer.mockResolvedValue({kind:'ready',name:'Pessoa sintética',dashboard:'/admin/atividades',editorial:true});
 const {container}=render(await AppHeader());
 expect(container.querySelector('[data-territorial-header]')).not.toBeNull();
 for(const [name,path] of [['DigItap — início','/'],['Meu espaço','/meu-espaco'],['Realização do MVP-01','/meu-espaco/mvp-01'],['Criar','/meu-espaco/ideia']])expect(screen.getByRole('link',{name}).getAttribute('href')).toBe(path);
});
it('desktop e mobile possuem áreas de composição diferentes; cabeçalho deixa de usar dock inferior',()=>{
 const css=readFileSync('src/components/HomeMultimedia.module.css','utf8');const shared=readFileSync('src/app/product-system.css','utf8');
 expect(css).toContain('grid-template-areas: "intro intro" "intentions intentions" "territory territory" "guidance guidance"');
 expect(css).toContain('grid-template-areas: "intro" "intentions" "territory" "guidance"');
 expect(css).toContain('repeat(3,minmax(0,1fr))');
 expect(shared).toContain('/* territorial-shell:start */');
 const shell=shared.split('/* territorial-shell:start */')[1];expect(shell).toContain('position:static');expect(shell).toContain('1440px');
 expect(css).not.toMatch(/url\(https?:|@import/);
});
it('glifos e A são preservados; evolução da marca tem autorização própria na PR20',()=>{
 const baseline=JSON.parse(readFileSync('tests/fixtures/branding-preservation.json','utf8')).territorial;
 for(const file of ['src/lib/territory/ascii-public-scene.json','src/app/meu-espaco/mvp-01/page.tsx','src/components/MvpRealizationView.tsx','src/lib/mvp-01.snapshot.json'])expect(createHash('sha256').update(readFileSync(file)).digest('hex')).toBe(baseline[file]);
});

it('CTA editorial sobre ciano conserva contraste mesmo fora dos cartões de intenção',()=>{
 const css=postcss.parse(readFileSync('src/components/HomeMultimedia.module.css','utf8'));const theme=postcss.parse(readFileSync('src/app/product-system.css','utf8'));const tokens=new Map<string,string>();
 theme.walkRules(r=>{const print=r.parent?.type==='atrule'&&r.parent.name==='media'&&r.parent.params==='print';if(r.selector==='body[data-digitap-interface="terminal"]'&&!print)r.walkDecls(d=>{if(d.prop.startsWith('--'))tokens.set(d.prop,d.value);});});
 const value=(prop:string)=>{let result='';css.walkRules(r=>{if(r.selector==='.button')r.walkDecls(prop,d=>{result=d.value;});});return result;};
 const resolve=(v:string):string=>v.startsWith('var(')?resolve(tokens.get(v.slice(4,-1))!):v==='white'?'#ffffff':v;
 const luminance=(v:string)=>{const s=resolve(v).slice(1);const c=[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;};
 const a=luminance(value('color')),b=luminance(value('background'));expect((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toBeGreaterThanOrEqual(4.5);
});
