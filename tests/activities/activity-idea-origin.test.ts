import { expect, it, vi } from 'vitest';
import { createActivityService } from '../../src/lib/activities/service.server';
import type { Sql, Transaction } from '../../src/lib/database.server';
vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({ withTransaction: vi.fn() }));
vi.mock('../../src/lib/supabase/server', () => ({ userClient: vi.fn() }));
const authId='10000000-0000-4000-8000-000000000001', accountId='20000000-0000-4000-8000-000000000001', subjectId='30000000-0000-4000-8000-000000000001', activityId='40000000-0000-4000-8000-000000000001', ideaId='50000000-0000-4000-8000-000000000001';
const original={title:'Aprendizado consultado',text:'Fonte: memória privada versão 2. Minha escolha humana.'};
function setup({owned=true,accessible=true,snapshot=original,role='publicador'}:{owned?:boolean;accessible?:boolean;snapshot?:typeof original|null;role?:string}={}){
 let event=JSON.stringify({tipo:'conversao-ideia.v1',idea_id:ideaId,idea_version:3,...(snapshot?{origin_snapshot:snapshot}:{})});
 let converted=false;
 const idea={version:3,title:original.title,original_text:'Texto antigo.',revised_text:original.text,id:ideaId};
 const activity={id:activityId,criado_por_sujeito_id:subjectId,inicio_previsto:'2035-04-12T18:30:00.000Z',estado_editorial:'rascunho'};
 const query=vi.fn(async(sql:string,values?:unknown[])=>{
  if(sql.includes('from public.contas_acesso'))return {rows:[{id:accountId,auth_user_id:authId,organizacao_id:null,papel:role,situacao:'ativa'}]};
  if(sql.includes('from public.pessoas_fisicas'))return {rows:[{id:subjectId}]};
  if(sql.includes('from public.sujeitos_publicadores'))return {rows:[]};
  if(sql.includes('select objeto_id,justificativa_restrita'))return {rows:converted?[{objeto_id:activityId,justificativa_restrita:event}]:[]};
  if(sql.includes('from public.atividades'))return {rows:accessible?[activity]:[]};
  if(sql.includes('from public.eventos_editoriais'))return {rows:[{justificativa_restrita:event}]};
  if(sql.includes('from public.ideias_privadas'))return {rows:owned?[idea]:[]};
  if(sql.includes('insert into public.atividades'))return {rows:[activity]};
  if(sql.includes('insert into public.eventos_editoriais')&&sql.includes("'atividade_criada_de_ideia'")){event=String(values?.[2]);converted=true;return {rows:[]};}
  return {rows:[]};
 });
 const transaction=(async(operation:(sql:Sql)=>Promise<unknown>)=>operation({query} as unknown as Sql)) as Transaction;
 return {query,idea,service:createActivityService({verifyUser:async()=>({id:authId,email_confirmed_at:'2026-11-16T12:00:00Z'}),transaction,now:()=>new Date('2026-12-02T12:00:00Z')})};
}
it('conversão fixa o texto revisado e as referências da versão de origem no evento privado',async()=>{
 const {service,query,idea}=setup();
 const command={versao_esperada:3,pedido_id:'60000000-0000-4000-8000-000000000001',titulo:'Próxima ação privada',descricao:'Preparar a próxima ação com revisão humana.',inicio_previsto:'2035-04-12T18:30:00.000Z',orientacao_acesso:'A confirmar.',referencia_oficial:null};
 await service.convertIdea(ideaId,command);
 const call=query.mock.calls.find(([sql])=>sql.includes('insert into public.eventos_editoriais')&&sql.includes("'atividade_criada_de_ideia'"));
 expect(JSON.parse(String(call?.[1]?.[2])).origin_snapshot).toEqual(original);
 idea.version=4;idea.revised_text='Revisão posterior que não altera a origem.';
 expect(await service.convertIdea(ideaId,command)).toMatchObject({id:activityId,repetida:true});
 expect(await service.getIdeaOriginSnapshot(activityId)).toEqual({ideaId,version:3,...original});
 expect(query.mock.calls.filter(([sql])=>sql.includes('insert into public.atividades'))).toHaveLength(1);
});
it('recupera fotografia imutável em vez do texto atual e confere titularidade',async()=>{
 const {service,query}=setup();
 expect(await service.getIdeaOriginSnapshot(activityId)).toEqual({ideaId,version:3,...original});
 expect(query.mock.calls.some(([sql,values])=>sql.includes('from public.ideias_privadas')&&sql.includes('owner_id=$2')&&values?.[1]===authId)).toBe(true);
});
it('origem excluída ou alheia deixa de ser recuperável',async()=>{
 expect(await setup({owned:false}).service.getIdeaOriginSnapshot(activityId)).toBeNull();
});
it('evento antigo sem fotografia não inventa o texto da origem',async()=>{
 expect(await setup({snapshot:null}).service.getIdeaOriginSnapshot(activityId)).toBeNull();
});
it.each(['publicador','editor','administrador'])('%s não acessa fotografia de atividade alheia',async role=>{
 const {service,query}=setup({accessible:false,role});
 await expect(service.getIdeaOriginSnapshot(activityId)).rejects.toMatchObject({status:404});
 expect(query.mock.calls.some(([sql])=>sql.includes('from public.eventos_editoriais'))).toBe(false);
});
