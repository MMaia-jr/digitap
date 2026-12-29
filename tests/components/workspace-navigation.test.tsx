// @vitest-environment jsdom
import {cleanup,fireEvent,render,within} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {WorkspaceNavigation} from '../../src/components/WorkspaceNavigation';

vi.mock('next/navigation',()=>({usePathname:()=>'/dashboard/projetos/a/conversa'}));

const groups=[
 {communityId:'digitap',communityName:'DigItap',groupId:'g-a',groupName:'Desenvolvimento',projectId:'a',projectName:'Projeto A',canManage:true},
 {communityId:'digitap',communityName:'DigItap',groupId:'g-b',groupName:'Pesquisa',projectId:'b',projectName:'Projeto B',canManage:false},
];

afterEach(cleanup);

it('mantém o grupo atual identificado e abre o outro grupo na conversa certa',()=>{
 const {container}=render(<WorkspaceNavigation entries={groups} community discussions unavailable={false} dashboard="/dashboard/pessoa-fisica"/>);
 const desktop=within(container.querySelector<HTMLElement>('.dt-desktop-nav')!);
 const active=desktop.getByRole('link',{name:'Desenvolvimento'});
 expect(active.getAttribute('aria-current')).toBe('location');
 expect(desktop.getByRole('link',{name:'Pesquisa'}).getAttribute('href')).toBe('/dashboard/projetos/b/conversa?grupo=g-b');
 expect(desktop.getByRole('link',{name:'Projetos e atividades'}).getAttribute('href')).toBe('/dashboard/pessoa-fisica#meus-projetos');
 const mobile=container.querySelector<HTMLDetailsElement>('details')!;
 mobile.open=true;
 fireEvent.click(within(mobile).getByRole('link',{name:'Pesquisa'}));
 expect(mobile.open).toBe(false);
});

it('não apresenta destinos que a experiência disponível não pode atender',()=>{
 const {container}=render(<WorkspaceNavigation entries={groups} community discussions={false} unavailable={false} dashboard="/dashboard/pessoa-fisica"/>);
 const desktop=within(container.querySelector<HTMLElement>('.dt-desktop-nav')!);
 expect(desktop.getByRole('link',{name:'Desenvolvimento'}).getAttribute('href')).toBe('/dashboard/projetos/a/comunidade');
 expect(desktop.queryByRole('link',{name:'Pesquisa'})).toBeNull();
});
