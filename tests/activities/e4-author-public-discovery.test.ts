import {beforeEach,expect,it,vi} from 'vitest';
const deps=vi.hoisted(()=>({byIds:vi.fn(),query:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/queries/public.server',()=>({createPublicQueries:()=>({byIds:deps.byIds})}));
import {createE4Service} from '../../src/lib/capabilities/service.server';
import type {Transaction} from '../../src/lib/database.server';

const author='20000000-0000-4000-8000-000000000001',host='20000000-0000-4000-8000-000000000002';
const activity='40000000-0000-4000-8000-000000000002';
const date='2026-11-26T10:00:00Z';
const transaction:Transaction=operation=>operation({query:deps.query} as never);
const service=createE4Service({transaction});
beforeEach(()=>{
 vi.clearAllMocks();
 deps.query.mockImplementation(async(statement:string)=>{
  if(statement.includes('from public.capacidades c'))return {rows:[{
   id:'30000000-0000-4000-8000-000000000001',sujeito_id:author,nome_publico:'Pessoa administradora fictícia',tipo:'pessoa_fisica',
   descricao:'Organizar a documentação',categoria:'gestao',condicoes:'Disponibilidade parcial',visibilidade:'publica',estado:'ativa',versao:1,criada_em:date,atualizada_em:date,
  }]};
  if(statement.includes('from public.necessidades_projeto n'))return {rows:[{
   id:'40000000-0000-4000-8000-000000000001',projeto_id:'50000000-0000-4000-8000-000000000001',sujeito_id:host,nome_publico:'Anfitriã fictícia',
   titulo:'Fórum demonstrativo',descricao:'Precisamos organizar credenciamento',categorias:['gestao'],condicoes:'Ajuda voluntária',visibilidade:'visivel',estado:'aberta',versao:1,criada_em:date,atualizada_em:date,
  }]};
  return {rows:[{atividade_id:activity,sujeito_id:author},{atividade_id:activity,sujeito_id:host}]};
 });
 deps.byIds.mockResolvedValue([{id:activity}]);
});
it('inclui a presença autora e valida uma só vez a atividade compartilhada com a anfitriã',async()=>{
 const matches=await service.discover();
 expect(matches).toHaveLength(1);
 expect(matches[0]).toMatchObject({subjectId:author,needOwnerSubjectId:host,certainty:'sugestao_nao_confirmada'});
 expect(deps.byIds).toHaveBeenCalledExactlyOnceWith([activity]);
 const source=deps.query.mock.calls.find(([sql])=>sql.includes('registros_autorais'));
 expect(source?.[0]).toContain('and r.publica');
 expect(source?.[1]).toEqual([[author,host]]);
});
it('recusa a elegibilidade se o snapshot associado não for público',async()=>{
 deps.byIds.mockResolvedValue([]);
 expect(await service.discover()).toEqual([]);
});
it('propaga indisponibilidade da fonte em vez de declarar elegibilidade',async()=>{
 deps.byIds.mockRejectedValue(new Error('Fonte indisponível'));
 await expect(service.discover()).rejects.toThrow('Fonte indisponível');
});
