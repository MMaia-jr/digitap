import {beforeEach,expect,it,vi} from 'vitest';

const mocks=vi.hoisted(()=>({query:vi.fn(),byPublisher:vi.fn(),memories:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:async (operation:(sql:{query:typeof mocks.query})=>Promise<unknown>)=>operation({query:mocks.query})}));
vi.mock('../../src/lib/queries/public.server',()=>({createPublicQueries:()=>({byPublisher:mocks.byPublisher})}));
vi.mock('../../src/lib/memory/read.server',()=>({createPublicMemory:()=>({list:mocks.memories})}));
import {publicInitiative} from '../../src/lib/queries/initiatives.server';

const project='f0300000-0000-4000-8000-000000000001';
const subject='d0200000-0000-4000-8000-000000000002';
beforeEach(()=>{
 mocks.memories.mockResolvedValue([]);
 mocks.query.mockReset();
 mocks.byPublisher.mockReset();
 mocks.query.mockResolvedValueOnce({rows:[{id:project,sujeito_id:subject,nome_publico:'Anfitriã',titulo:'Iniciativa',descricao:'Descrição',ano:2026}]});
});

it('consulta as atividades publicadas da própria iniciativa sem carregar o portfólio e as evidências da presença',async()=>{
 mocks.byPublisher.mockResolvedValue([{id:'atividade-publicada'}]);
 mocks.query.mockResolvedValueOnce({rows:[{id:'necessidade-pública'}]});
 const result=await publicInitiative(project);
 expect(result.project.activities).toHaveLength(1);
 expect(result.needs).toEqual([{id:'necessidade-pública'}]);
 expect(mocks.byPublisher).toHaveBeenCalledWith(subject,project);
 expect(mocks.query).toHaveBeenCalledTimes(2);
});

it('responde 404 e preserva necessidades quando nenhuma atividade da iniciativa é pública',async()=>{
 mocks.byPublisher.mockResolvedValue([]);
 await expect(publicInitiative(project)).rejects.toMatchObject({status:404});
 expect(mocks.query).toHaveBeenCalledTimes(1);
});
