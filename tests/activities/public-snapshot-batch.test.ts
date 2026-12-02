import {expect,it,vi} from 'vitest';
import {createPublicQueries} from '../../src/lib/queries/public.server';
import {snapshotHash} from '../../src/lib/activities/publication.server';
import type {PublicActivityV2} from '../../src/lib/activities/publication';
vi.mock('server-only',()=>({}));
const id=(end:number)=>'a0000000-0000-4000-8000-'+String(end).padStart(12,'0');
const item:PublicActivityV2={tipo:'atividade-publica.v2',id:id(1),versao:1,titulo:'Oficina fictícia',
 descricao:'Descrição fictícia para um exercício.',inicio_previsto:'2026-12-01T14:00:00.000Z',
 orientacao_acesso:'Acesso local.',referencia_oficial:null,sujeito:{id:id(2),tipo:'pessoa_fisica',nome_publico:'Pessoa exemplo'},
 estado_programacao:'programada',publicada_em:'2026-11-26T22:00:00.000Z'};
it.each([true,false])('valida em três consultas e exige escopo da versão, válido %s',async allowed=>{
 const query=vi.fn().mockResolvedValueOnce({rows:[{id:item.id,organizacao_id:null,sujeito_id:id(2),sujeito_tipo:'pessoa_fisica',numero_versao_publicada:1,versao_publicada:item}]})
  .mockResolvedValueOnce({rows:[{objeto_id:item.id,executada_por_conta_id:id(3),justificativa_restrita:JSON.stringify({
   tipo:'publicacao.v1',pedido_id:id(4),versao_esperada:1,autorizacao_id:id(5),aprovacao_evento_id:id(6),snapshot_sha256:snapshotHash(item)
  })}]})
  .mockResolvedValueOnce({rows:[{id:id(5),objeto_id:item.id,escopo_autorizado:['divulgacao',allowed?'atividade:versao:1':'atividade:versao:2'],
   papel_autorizante:'Declarante',comprovante_restrito:'Exercício'}]});
 const result=await createPublicQueries({transaction:async operation=>operation({query} as never)}).byIds([item.id]);
 expect(query).toHaveBeenCalledTimes(3);
 expect(result).toHaveLength(allowed?1:0);
});
it.each(['list','publisher'] as const)('RED: %s reutiliza autorização em lote para não bloquear a descoberta com N+1',async mode=>{
 const items=[item,{...item,id:id(7),titulo:'Outra oficina fictícia'}];
 const events=items.map((entry,index)=>({objeto_id:entry.id,executada_por_conta_id:id(3),justificativa_restrita:JSON.stringify({tipo:'publicacao.v1',pedido_id:id(4),versao_esperada:1,autorizacao_id:id(10+index),aprovacao_evento_id:id(6),snapshot_sha256:snapshotHash(entry)})}));
 const grants=items.map((entry,index)=>({id:id(10+index),objeto_id:entry.id,escopo_autorizado:['divulgacao','atividade:versao:1'],papel_autorizante:'Declarante',comprovante_restrito:'Exercício'}));
 const query=vi.fn(async(statement:string,args:unknown[])=>{
  if(statement.includes('from public.atividades a'))return {rows:items.map(entry=>({id:entry.id,organizacao_id:null,sujeito_id:id(2),sujeito_tipo:'pessoa_fisica',numero_versao_publicada:1,versao_publicada:entry}))};
  if(statement.includes('from public.eventos_editoriais'))return {rows:statement.includes('any(')?events:events.filter(e=>e.objeto_id===args[0])};
  if(statement.includes('from public.autorizacoes_publicacao'))return {rows:statement.includes('any($1')?grants:grants.filter(g=>g.id===args[0])};
  throw Error('Consulta inesperada');
 });
 const service=createPublicQueries({transaction:async operation=>operation({query} as never)});
 const result=await (mode==='list'?service.list():service.byPublisher(id(2)));
 expect(result.map(entry=>entry.id)).toEqual(items.map(entry=>entry.id));
 expect(query).toHaveBeenCalledTimes(3);
 // Retirada de autorização interrompe a projeção na próxima leitura, sem cache global.
 grants.pop();
 const revised=await (mode==='list'?service.list():service.byPublisher(id(2)));
 expect(revised.map(entry=>entry.id)).toEqual([item.id]);
});
