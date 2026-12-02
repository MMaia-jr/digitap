import {describe,expect,it} from 'vitest';
import {memoryFor, memoryPlanDraft} from '../../src/lib/cooperation/memory';
import {territoryId} from '../../src/lib/territory/demo';

describe('memória produtiva',()=>{
 it('distinguishes a declared environmental experience from a proposed plan',()=>{
  const sources=memoryFor(territoryId('40',11));
  expect(sources.map(source=>source.kind)).toEqual(['declaração','declaração','declaração','declaração','roteiro']);
  const visible=sources.filter(source=>source.href!==`/atividade/${territoryId('40',9)}`);
  expect(memoryPlanDraft(territoryId('40',11),'triagem',visible)).toBeUndefined();
  expect(memoryPlanDraft(territoryId('40',11),'triagem',sources)?.descricao).toContain(`/atividade/${territoryId('40',9)}`);
 });
 it('keeps drafts scoped to the target activity',()=>{
  expect(memoryPlanDraft(territoryId('40',10),'triagem',memoryFor(territoryId('40',11)))).toBeUndefined();
  expect(memoryPlanDraft(territoryId('40',11),'formacao',memoryFor(territoryId('40',11)))?.descricao).toContain('/biblioteca-acoes#acao-v1-organizacao-coletiva');
 });
});
