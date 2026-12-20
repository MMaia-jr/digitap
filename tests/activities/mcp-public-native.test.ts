import {expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import {createPublicMemory,memoryView,type MemoryRow} from '../../src/lib/memory/read.server';
import type {Sql,Transaction} from '../../src/lib/database.server';
import {nativeRow,publicView,memoryId} from '../fixtures/mcp-public-memory.synthetic';
function service(rows:MemoryRow[]){
 const query=vi.fn(async(sql:string)=>{
  if(sql.startsWith('with latest')){
   expect(sql).toContain('where m.publica');expect(sql).toContain("s.estado in ('pendente','ativo')");
   return {rows:rows.filter(r=>r.publica)};
  }
  expect(sql).toContain('contextos_memoria');return {rows:[]};
 });
 const transaction:Transaction=async fn=>fn({query} as unknown as Sql);
 return {query,memory:createPublicMemory(transaction)};
}
it('T2 native public service preserves version, declared source, authorship and limits',async()=>{
 const {memory}=service([nativeRow()]);expect(await memory.get(memoryId)).toEqual(publicView);
});
it('T3 private/missing/invalid IDs are unavailable; invalid ID is rejected before SQL',async()=>{
 for(const rows of [[],[nativeRow({publica:false})]])await expect(service(rows).memory.get(memoryId)).rejects.toThrow('Memória não encontrada');
 const s=service([nativeRow()]);await expect(s.memory.get('invalid')).rejects.toThrow();expect(s.query).not.toHaveBeenCalled();
});
it('T4 native integrity prevents inconsistent content or sources from becoming a public result',async()=>{
 for(const override of [{texto:'PRIVATE_CANARY altered content'},{conteudo_sha256:'0'.repeat(64)},{fontes:[{...publicView.sources[0],author:'Changed'}]}]){
  await expect(service([nativeRow(override)]).memory.get(memoryId)).rejects.toThrow('Memória não encontrada');
 }
});
it('T4 direct memoryView checks the stored SHA instead of trusting a declared verified label',async()=>{
 const sql={query:vi.fn().mockResolvedValue({rows:[]})} as unknown as Sql;
 await expect(memoryView(sql,nativeRow({qualificacao:'verificada por IA'}),[])).rejects.toThrow('Memória inconsistente');
});
