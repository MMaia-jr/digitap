// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
vi.mock('server-only',()=>({}));
vi.mock('../../src/components/ManagedPortfolioMedia',()=>({ManagedPortfolioMedia:()=>null}));
vi.mock('../../src/app/dashboard/actions',()=>({saveBio:vi.fn(),createProject:vi.fn(),savePublicChannel:vi.fn()}));
import {WorkspaceOverview} from '../../src/components/WorkspaceOverview';
import {PublisherPresentation} from '../../src/components/PublisherPresentation';
afterEach(cleanup);
it('does not falsely condition all portfolio publication on a first activity',()=>{
 render(<WorkspaceOverview profileId="owner" personal activityCount={0} evidenceCount={0} hasPublicActivity={false}/>);
 expect(screen.queryByText(/fica pública com a primeira atividade publicada/i)).toBeNull();
 expect(screen.getByText(/cada conteúdo tem sua própria autorização de publicação/i)).toBeTruthy();
});
it.each(['pessoa_fisica','organizacao','coletivo_informal'])('exposes existing private project needs management for authorized %s',tipo=>{
 render(<PublisherPresentation subject={{id:'owner',bio:null,tipo}} projects={[{id:'project',sujeito_id:'owner',titulo:'Projeto próprio',descricao:'',ano:2026}]} personal={tipo==='pessoa_fisica'}/>);
 expect(screen.getByRole('link',{name:'Gerenciar necessidades de Projeto próprio'}).getAttribute('href')).toBe('/dashboard/projetos/project/necessidades');
 expect(screen.getByRole('link',{name:'Gerenciar Colaboradores'}).getAttribute('href')).toBe('/dashboard/projetos/project/colaboradores');
});
