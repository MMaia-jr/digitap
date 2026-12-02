// @vitest-environment jsdom
import{expect,it,vi}from'vitest';
import{renderToStaticMarkup}from'react-dom/server';
vi.mock('../../src/components/AppHeader',()=>({AppHeader:()=> <header/>}));
vi.mock('../../src/lib/public-site',()=>({publicSiteOrigin:()=> 'https://www.digitap.com.br'}));
import Layout from '../../src/app/layout';
it('a experiência oficial mantém identificação explícita de beta experimental em todas as páginas',()=>{
 const html=renderToStaticMarkup(Layout({children:<p>Exercício sintético</p>}));
 expect(html).toContain('Plataforma em beta experimental.');
});
