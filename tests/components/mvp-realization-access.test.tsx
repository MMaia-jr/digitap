// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
const deps=vi.hoisted(()=>({viewer:vi.fn(),renderView:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:deps.viewer}));
vi.mock('next/navigation',()=>({redirect:(path:string)=>{throw Error('redirect:'+path);}}));
vi.mock('../../src/components/MvpRealizationView',()=>({MvpRealizationView:deps.renderView}));
vi.mock('../../src/components/AuthForm',()=>({AuthForm:()=>null}));
import Page from '../../src/app/meu-espaco/mvp-01/page';
import {AppHeader} from '../../src/components/AppHeader';
afterEach(cleanup);
beforeEach(()=>{deps.renderView.mockReset().mockReturnValue(<p>Projeção interna</p>);});
it('visitante é redirecionado sem projeção',async()=>{
 deps.viewer.mockResolvedValue({kind:'visitor'});
 await expect(Page()).rejects.toThrow('redirect:/login');expect(deps.renderView).not.toHaveBeenCalled();
});
it.each([{kind:'unavailable'},{kind:'ready',editorial:false},{kind:'ready'}])('não revela projeção para sessão sem autoridade %j',async viewer=>{
 deps.viewer.mockResolvedValue(viewer);render(await Page());
 expect(screen.queryByText('Projeção interna')).toBeNull();expect(deps.renderView).not.toHaveBeenCalled();
 expect(document.body.textContent).not.toContain('DOG-E02');
});
it('sessão editorial autorizada recebe a projeção somente de leitura',async()=>{
 deps.viewer.mockResolvedValue({kind:'ready',editorial:true});render(await Page());
 expect(screen.getByText('Projeção interna')).toBeTruthy();
 expect(deps.renderView.mock.calls[0][0].snapshot.scope).toBe('MVP-01');
});
it.each([false,true])('menu editorial respeita autoridade %s e preserva navegação',async editorial=>{
 deps.viewer.mockResolvedValue({kind:'ready',editorial,name:'Sintético',dashboard:'/admin/atividades'});render(await AppHeader());
 expect(Boolean(screen.queryByRole('link',{name:'Realização do MVP-01'}))).toBe(editorial);
 expect(screen.getByRole('link',{name:'Meu espaço'}).getAttribute('href')).toBe('/meu-espaco');
 expect(screen.getByRole('link',{name:'Descobrir'}).getAttribute('href')).toBe('/encontros');
});
