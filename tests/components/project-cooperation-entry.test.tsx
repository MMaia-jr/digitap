// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
vi.mock('server-only',()=>({}));
const deps=vi.hoisted(()=>({needs:vi.fn(),interests:vi.fn(),published:vi.fn(),invite:vi.fn()}));
vi.mock('next/navigation',()=>({notFound:()=>{throw Error('NOT_FOUND');},redirect:()=>{throw Error('LOGIN');}}));
vi.mock('../../src/lib/capabilities/service.server',()=>({E4Error:class extends Error{},e4Service:{listProjectNeeds:deps.needs,projectInterests:deps.interests}}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{byPublisher:deps.published}}));
vi.mock('../../src/app/dashboard/collaboration-actions',()=>({inviteCollaborator:deps.invite}));
vi.mock('../../src/components/E4Workspaces',()=>({ProjectNeedsWorkspace:()=>null}));
import Page from '../../src/app/dashboard/projetos/[id]/necessidades/page';
const id=(n:number)=>'a1230000-0000-4000-8000-'+String(n).padStart(12,'0');
const project={id:id(1),sujeito_id:id(2),titulo:'Projeto sintético'};
const need={id:id(3),descricao:'Revisar fonte declarada',estado:'aberta',visibilidade:'visivel'};
const interest={id:id(4),necessidade_id:need.id,sujeito_id:id(5),nome_publico:'Pessoa sintética B',tipo:'pessoa_fisica',status:'ativo'};
const activity={id:id(6),titulo:'Oficina publicada sintética',estado_programacao:'programada'};
beforeEach(()=>{vi.resetAllMocks();deps.needs.mockResolvedValue({project,needs:[need]});deps.interests.mockResolvedValue([interest]);deps.published.mockResolvedValue([activity]);});
afterEach(cleanup);
it('liga necessidade e interesse explícitos à atividade publicada do mesmo projeto, sem iniciar negociação ao navegar',async()=>{
 render(await Page({params:Promise.resolve({id:project.id})}));
 const href=screen.getByRole('link',{name:'Revisar cooperação em '+activity.titulo}).getAttribute('href')!;
 const url=new URL(href,'http://local.invalid');
 expect(url.pathname).toBe('/atividade/'+activity.id+'/cooperacao');
 expect(Object.fromEntries(url.searchParams)).toEqual({need:need.id,interest:interest.id,provider:interest.sujeito_id,subject:project.sujeito_id});
 expect(deps.published).toHaveBeenCalledExactlyOnceWith(project.sujeito_id,project.id);
 expect(deps.invite).not.toHaveBeenCalled();
 expect(screen.getByText(/não inicia negociação nem registra aceite/i)).toBeTruthy();
});
it.each(['private','closed','withdrawn','self','cancelled','absent'] as const)('não oferece ligação sem contexto elegível: %s',async kind=>{
 deps.needs.mockResolvedValue({project,needs:[{...need,...(kind==='private'?{visibilidade:'privada'}:{}),...(kind==='closed'?{estado:'encerrada'}:{})}]});
 deps.interests.mockResolvedValue([{...interest,...(kind==='withdrawn'?{status:'retirado'}:{}),...(kind==='self'?{sujeito_id:project.sujeito_id}:{})}]);
 if(kind==='cancelled')deps.published.mockResolvedValue([{...activity,estado_programacao:'cancelada'}]);
 if(kind==='absent')deps.published.mockResolvedValue([]);
 render(await Page({params:Promise.resolve({id:project.id})}));
 expect(screen.queryByRole('link',{name:'Revisar cooperação em '+activity.titulo})).toBeNull();
 expect(deps.invite).not.toHaveBeenCalled();
});
it('falha da consulta opcional não libera contexto nem impede a gestão privada existente',async()=>{
 deps.published.mockRejectedValue(Error('DB details must not be rendered'));
 render(await Page({params:Promise.resolve({id:project.id})}));
 expect(screen.queryByRole('link',{name:'Revisar cooperação em '+activity.titulo})).toBeNull();
 expect(screen.getByText(/não foi possível verificar as atividades/i)).toBeTruthy();
 expect(document.body.textContent).not.toContain('DB details');
});
