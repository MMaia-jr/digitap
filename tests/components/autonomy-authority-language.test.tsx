// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
vi.mock('server-only',()=>({}));
vi.mock('next/navigation',()=>({notFound:()=>{throw Error('404');},redirect:(url:string)=>{throw Error(url);}}));
vi.mock('../../src/lib/queries/collaboration.server',()=>({collaborationRoles:{coordenador:'Coordenador',colaborador:'Colaborador',apoiador:'Apoiador'},projectCollaboration:async()=>({project:{id:'p',titulo:'Projeto próprio',ano:2026},owner:{nome_publico:'Titular'},members:[],people:[],submissions:[],query:''})}));
vi.mock('../../src/app/dashboard/collaboration-actions',()=>({inviteCollaborator:vi.fn(),removeCollaborator:vi.fn(),decideProjectActivity:vi.fn()}));
import ManageCollaborators from '../../src/app/dashboard/projetos/[id]/colaboradores/page';
afterEach(cleanup);
it('describes the verified titular authority without inventing a formal coordination mandate',async()=>{
 render(await ManageCollaborators({params:Promise.resolve({id:'p'}),searchParams:Promise.resolve({})}));
 expect(screen.queryByText('Coordenação responsável pelo projeto')).toBeNull();
 expect(screen.getByText('Presença titular do projeto')).toBeTruthy();
 expect(screen.getByText(/titularidade técnica não comprova mandato institucional/i)).toBeTruthy();
 expect(screen.getByText(/papel de colaboração não transfere titularidade/i)).toBeTruthy();
});
