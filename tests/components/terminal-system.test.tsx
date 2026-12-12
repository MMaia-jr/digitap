// @vitest-environment jsdom
import {expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync,readdirSync} from 'node:fs';
import postcss from 'postcss';
vi.mock('../../src/components/AppHeader',()=>({AppHeader:()=> <header>DigItap · cabeçalho isolado no teste</header>}));
import Layout from '../../src/app/layout';
import Login from '../../src/app/login/page';
import Privacy from '../../src/app/privacidade/page';
import {ProductPage} from '../../src/components/ProductPage';
import {TerritoryAscii} from '../../src/components/TerritoryAscii';
const scope='body[data-digitap-interface="terminal"]';
const sheet=()=>postcss.parse(readFileSync('src/app/product-system.css','utf8'));
function tokens(){const result=new Map<string,string>();sheet().walkRules(rule=>{if(rule.selector===scope&&!rule.parent?.toString().startsWith('@media'))rule.walkDecls(d=>{if(d.prop.startsWith('--'))result.set(d.prop,d.value);});});return result;}
function luminance(hex:string){const v=hex.replace('#','');const c=[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;}
function ratio(a:string,b:string){const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
it('login, documento e superfície privada herdam a mesma moldura nativa sem copiar a paisagem',async()=>{
 const pages=[await Login({searchParams:Promise.resolve({})}),<Privacy key="privacy"/>,<ProductPage key="workspace" eyebrow="Teste sintético" title="Atividade privada"><p>Contrato visual isolado, sem dados reais.</p></ProductPage>];
 for(const child of pages){
  const doc=new DOMParser().parseFromString(renderToStaticMarkup(<Layout>{child}</Layout>),'text/html');
  expect(doc.body.getAttribute('data-digitap-interface')).toBe('terminal');
  expect(doc.querySelector('[data-terminal-frame]')?.getAttribute('aria-hidden')).toBe('true');
  expect(doc.querySelector('[data-terminal-frame]')?.textContent).toContain('┌');
  expect(doc.querySelector('main h1')).not.toBeNull();
  expect(doc.querySelector('a.skip')?.getAttribute('href')).toBe('#conteudo');
  expect(doc.querySelector('[data-territory-art]')).toBeNull();
 }
});
it('todas as rotas de página compartilham o layout raiz, sem layout paralelo ou exclusão por página',()=>{
 const layouts:string[]=[];const pages:string[]=[];
 const walk=(path:string)=>{for(const entry of readdirSync(path,{withFileTypes:true})){const p=path+'/'+entry.name;if(entry.isDirectory())walk(p);else if(entry.name==='layout.tsx')layouts.push(p);else if(entry.name==='page.tsx')pages.push(p);}};walk('src/app');
 expect(layouts).toEqual(['src/app/layout.tsx']);expect(pages.length).toBeGreaterThan(30);
 expect(readFileSync(layouts[0],'utf8')).toContain('data-digitap-interface="terminal"');
});
it('paleta compartilhada preserva contraste de texto, controles e estados sem simular dados',()=>{
 const t=tokens();
 for(const [fg,bg] of [['--ink','--surface'],['--muted','--surface'],['--accent','--paper'],['--on-accent','--accent'],['--success','--success-surface'],['--warning','--warning-surface'],['--info','--info-surface'],['--subtle','--subtle-surface'],['--error','--danger-surface']]){
  expect(t.has(fg),fg).toBe(true);expect(t.has(bg),bg).toBe(true);expect(ratio(t.get(fg)!,t.get(bg)!),fg+'/'+bg).toBeGreaterThanOrEqual(4.5);
 }
});
it('módulos de áreas privadas não voltam a fixar uma identidade clara e tipografia independente',()=>{
 for(const file of ['ParticipationTaps','ActivityContinuity','PresenceMediaEditor','PresenceIdentity','PublicDiscovery']){
  const root=postcss.parse(readFileSync('src/components/'+file+'.module.css','utf8'));const issues:string[]=[];
  root.walkDecls(d=>{
   if(d.prop==='font-family'&&d.value!=='inherit'&&!d.value.includes('var(--font-ui'))issues.push(file+':'+d.prop);
   if(d.prop==='font'&&d.value.includes('system-ui'))issues.push(file+':font');
   if(['--surface','--ink','--muted','--accent'].includes(d.prop)&&d.value.startsWith('#'))issues.push(file+':'+d.prop);
   if(['color','background','background-color'].includes(d.prop)&&(/#(?:fff|f4f7f5|fffef8|183d32|284f3f)\b/i.test(d.value)||d.value==='var(--forest)'))issues.push(file+':'+d.value);
  });expect(issues).toEqual([]);
 }
});
it('impressão conserva uma alternativa legível e não imprime a moldura decorativa',()=>{
 const css=readFileSync('src/app/product-system.css','utf8');expect(css).toContain('@media print');expect(css).toContain('.terminal-frame { display:none; }');
 let ink='',paper='';sheet().walkAtRules('media',rule=>{if(rule.params==='print')rule.walkRules(r=>{if(r.selector===scope)r.walkDecls(d=>{if(d.prop==='--ink')ink=d.value;if(d.prop==='--paper')paper=d.value;});});});
 expect(ratio(ink,paper)).toBeGreaterThanOrEqual(4.5);
 const printed=new Map<string,string>();sheet().walkAtRules('media',rule=>{if(rule.params==='print')rule.walkRules(r=>{if(r.selector===scope)r.walkDecls(d=>{if(d.prop.startsWith('--'))printed.set(d.prop,d.value);});});});
 for(const name of ['success','warning','info','subtle','error']){expect(printed.has('--'+name),name+' print foreground').toBe(true);expect(ratio(printed.get('--'+name)!,paper),name+' on paper').toBeGreaterThanOrEqual(4.5);}
});

it('limites dos campos de formulário mantêm contraste não textual no tema compartilhado',()=>{
 let border='';sheet().walkRules(rule=>{if(rule.selector.includes('input:not(')&&rule.selector.includes('textarea')&&rule.selector.includes('select'))rule.walkDecls('border',d=>{border=d.value;});});
 const name=border.match(/var\((--[\w-]+)\)/)?.[1];expect(name).toBeTruthy();const t=tokens();expect(ratio(t.get(name!)!,t.get('--surface')!)).toBeGreaterThanOrEqual(3);
});

it('regra global de botão primário não recolore controles com paleta própria',()=>{
 const doc=new DOMParser().parseFromString(renderToStaticMarkup(<Layout><TerritoryAscii/></Layout>),'text/html');
 const button=doc.querySelector('button[aria-pressed="false"]')!;const conflicts:string[]=[];
 sheet().walkRules(rule=>{if(!rule.selector.startsWith(scope))return;try{if(button.matches(rule.selector))rule.walkDecls('color',d=>{if(d.value==='var(--on-accent)')conflicts.push(rule.selector);});}catch{ /* Non-element pseudo rules do not select this control. */ }});
 expect(conflicts).toEqual([]);
});
