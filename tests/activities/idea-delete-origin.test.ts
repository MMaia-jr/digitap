import { expect, it, vi } from 'vitest';
import { createIdeasService } from '../../src/lib/ideas/service.server';
import type { Sql, Transaction } from '../../src/lib/database.server';
vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({ withTransaction: vi.fn() }));
const owner='10000000-0000-4000-8000-000000000001',other='20000000-0000-4000-8000-000000000001',ideaId='3abc0000-0000-4000-8000-000000000001';
const metadata={tipo:'conversao-ideia.v1',idea_id:ideaId,idea_version:3,pedido_id:'pedido-existente',payload_sha256:'hash-existente',origin_snapshot:{title:'Privado',text:'Trecho a excluir'}};
function setup(fail=false){
 let state={ideaOwner:owner,events:[
  {id:'own',owner,text:JSON.stringify(metadata)},
  {id:'other-idea',owner,text:JSON.stringify({...metadata,idea_id:'40000000-0000-4000-8000-000000000001'})},
  {id:'other-actor',owner:other,text:JSON.stringify(metadata)},
  {id:'legacy',owner,text:JSON.stringify({tipo:'conversao-ideia.v1',idea_id:ideaId,pedido_id:'legacy'})},
  {id:'invalid-json',owner,text:'Evento legado sem JSON válido'},
  {id:'null-json',owner,text:'null'},
 ]};
 const initial=structuredClone(state);
 const query=vi.fn(async(sql:string,args:unknown[]=[])=>{
  if(sql.startsWith('delete from public.ideias_privadas')){if(state.ideaOwner!==args[0])return {rows:[]};state.ideaOwner='';return {rows:[{id:ideaId}]};}
  if(sql.includes('select e.id,e.justificativa_restrita'))return {rows:state.events.filter(e=>e.owner===args[0]).map(e=>({id:e.id,justificativa_restrita:e.text}))};
  if(sql.startsWith('update public.eventos_editoriais')){
   if(fail)throw Error('falha sintética no scrub');
   const event=state.events.find(e=>e.id===args[0]&&e.owner===args[2]);if(event)event.text=String(args[1]);return {rows:[],rowCount:event?1:0};
  }
  throw Error('Consulta inesperada: '+sql);
 });
 const transaction=(async(operation:(sql:Sql)=>Promise<unknown>)=>{const before=structuredClone(state);try{return await operation({query} as unknown as Sql);}catch(e){state=before;throw e;}}) as Transaction;
 return {service:createIdeasService(transaction),query,initial,state:()=>state};
}
it('excluir ideia própria remove somente fotografia dos eventos correspondentes, preservando retry e auditoria',async()=>{
 const {service,query,state,initial}=setup();
 expect(await service.delete(owner,ideaId)).toBe(true);
 const {origin_snapshot:removed,...audit}=metadata;void removed;
 expect(JSON.parse(state().events[0].text)).toEqual(audit);
 expect(state().events.slice(1)).toEqual(initial.events.slice(1));
 expect(state().ideaOwner).toBe('');
 const read=query.mock.calls.find(([sql])=>sql.includes('select e.id,e.justificativa_restrita'));
 expect(read?.[0]).toMatch(/c.auth_user_id=\$1/);
 expect(read?.[0]).toMatch(/e.acao='atividade_criada_de_ideia'/);
 expect(read?.[0]).toMatch(/e.objeto_tipo='atividade'/);
 expect(read?.[0]).toMatch(/for update of e/);
 const update=query.mock.calls.find(([sql])=>sql.startsWith('update public.eventos_editoriais'));
 expect(update?.[0]).toMatch(/auth_user_id=\$3/);
 expect(update?.[1]?.[2]).toBe(owner);
 expect(query.mock.calls.filter(([sql])=>sql.startsWith('update public.eventos_editoriais'))).toHaveLength(1);
});
it('falha na remoção da fotografia reverte exclusão e snapshot na mesma transação',async()=>{
 const {service,state,initial}=setup(true);
 await expect(service.delete(owner,ideaId)).rejects.toThrow('falha sintética no scrub');
 expect(state()).toEqual(initial);
});
it('outra conta não exclui ideia nem lê ou altera eventos',async()=>{
 const {service,state,initial,query}=setup();
 await expect(service.delete(other,ideaId)).rejects.toMatchObject({status:404});
 expect(state()).toEqual(initial);
 expect(query).toHaveBeenCalledTimes(1);
});

it('exclusão com UUID maiúsculo remove fotografia persistida com UUID canônico',async()=>{
 const {service,state}=setup();
 expect(await service.delete(owner,ideaId.toUpperCase())).toBe(true);
 expect(JSON.parse(state().events[0].text)).not.toHaveProperty('origin_snapshot');
});
it('metadado legado com UUID maiúsculo também é normalizado sem cast SQL',async()=>{
 const {service,state}=setup();
 state().events[0].text=JSON.stringify({...metadata,idea_id:ideaId.toUpperCase()});
 expect(await service.delete(owner,ideaId)).toBe(true);
 expect(JSON.parse(state().events[0].text)).not.toHaveProperty('origin_snapshot');
});
