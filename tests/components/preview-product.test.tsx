// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,within} from '@testing-library/react';
vi.mock('server-only',()=>({}));
const m=vi.hoisted(()=>({viewer:vi.fn()}));
vi.mock('../../src/components/Viewer.server',()=>({getViewer:m.viewer}));
vi.mock('../../src/components/AuthForm',()=>({AuthForm:({mode}:{mode:string})=><div data-testid="auth-contract">{mode}</div>}));
import {AppHeader} from '../../src/components/AppHeader';
import Login from '../../src/app/login/page';
import Signup from '../../src/app/cadastro/pessoa-fisica/page';
beforeEach(()=>{m.viewer.mockResolvedValue({kind:'ready',name:'Pessoa sintética',dashboard:'/dashboard/pessoa-fisica',editorial:false});vi.stubEnv('DIGITAP_ACCESS_MODE','invite-only');});
afterEach(()=>{cleanup();vi.unstubAllEnvs();});
it('agrupa navegação existente sem inventar conversas ou conceder administração',async()=>{
 render(await AppHeader());const nav=screen.getByRole('navigation',{name:'Navegação principal'});
 for(const [name,href] of [['Início','/#explorar'],['Descobrir','/encontros'],['Criar','/meu-espaco/ideia'],['Meu espaço','/meu-espaco']])expect(within(nav).getByRole('link',{name}).getAttribute('href')).toBe(href);
 expect(within(nav).queryByRole('link',{name:'Conversas'})).toBeNull();expect(within(nav).queryByRole('link',{name:'Admin'})).toBeNull();
 expect(within(nav).getByText('Menu').tagName).toBe('SUMMARY');expect(screen.getByTestId('auth-contract').textContent).toBe('signout');
});
it('mantém entrada visitante, espaço protegido e acesso controlado',async()=>{
 m.viewer.mockResolvedValue({kind:'visitor'});render(await AppHeader());
 expect(screen.getByRole('link',{name:'Meu espaço'}).getAttribute('href')).toBe('/meu-espaco');expect(screen.getByRole('link',{name:'Entrar'}).getAttribute('href')).toBe('/login');
 expect(screen.queryByRole('link',{name:'Criar'})).toBeNull();expect(screen.getByRole('link',{name:'Acesso controlado'})).toBeTruthy();
});
it('tela de acesso explica privacidade sem trocar o contrato de autenticação',async()=>{
 render(await Login({searchParams:Promise.resolve({})}));expect(screen.getByRole('heading',{name:'Entre na sua conta'})).toBeTruthy();
 expect(screen.getByRole('heading',{name:'O que é seu continua com você'})).toBeTruthy();expect(screen.getByTestId('auth-contract').textContent).toBe('signin');
 expect(screen.getByRole('link',{name:'Continuar explorando'}).getAttribute('href')).toBe('/#explorar');
});
it('não abre cadastro quando o ambiente exige convite',()=>{render(<Signup/>);expect(screen.queryByTestId('auth-contract')).toBeNull();});
