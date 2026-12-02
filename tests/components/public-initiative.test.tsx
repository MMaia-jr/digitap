// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
const read=vi.hoisted(()=>vi.fn());
vi.mock('../../src/lib/queries/initiatives.server',()=>({publicInitiative:read}));
vi.mock('../../src/components/ActivityCard',()=>({ActivityCard:({activity}:{activity:{titulo:string}})=><p>{activity.titulo}</p>}));
vi.mock('next/navigation',()=>({notFound:()=>{throw Error('404')}}));
import Initiative from '../../src/app/iniciativa/[id]/page';
afterEach(()=>{cleanup();vi.clearAllMocks()});
it('recupera a iniciativa comum com atividade única, necessidade e retorno ao aprendizado',async()=>{
 read.mockResolvedValue({project:{id:'p',titulo:'Fórum demonstrativo',descricao:'Construção coletiva fictícia',activities:[{id:'a',titulo:'Oficina compartilhada'}]},subject:{id:'o',nome_publico:'Anfitriã fictícia'},needs:[{id:'n',descricao:'Credenciamento sem responsável confirmado',condicoes:'Oferta ainda sem aceite'}]});
 render(await Initiative({params:Promise.resolve({id:'p'})}));
 expect(screen.getAllByText('Oficina compartilhada')).toHaveLength(1);
 expect(screen.getByText('Credenciamento sem responsável confirmado')).toBeTruthy();
 expect(screen.getByRole('link',{name:'Conhecer quem conduz'}).getAttribute('href')).toBe('/perfil/o');
 expect(screen.getByRole('link',{name:/roteiros de organização/i}).getAttribute('href')).toBe('/biblioteca-acoes#acao-v1-organizacao-coletiva');
});
