import {beforeEach, expect, it, vi} from 'vitest';
vi.mock('server-only',()=>({}));
import type {Sql} from '../../src/lib/database.server';
import {createProjectDiscussion} from '../../src/lib/discussions/service.server';

const project='10000000-0000-4000-8000-000000000001';
const actor='10000000-0000-4000-8000-000000000002';
const operation='10000000-0000-4000-8000-000000000003';
const author={conta_id:'10000000-0000-4000-8000-000000000004',sujeito_id:'10000000-0000-4000-8000-000000000005',titulo:'Projeto piloto'};
const item={id:'10000000-0000-4000-8000-000000000006',ordem:'1',tipo:'comentario',texto:'Próximo passo',autor:'Pessoa A',criado_em:'2026-12-19T00:00:00Z',atividade_id:null};
const query=vi.fn<(...args:unknown[])=>Promise<{rows:unknown[];rowCount?:number}>>();
let current: {id:string;email_confirmed_at:string}|null;
const service=()=>createProjectDiscussion({transaction:async fn=>fn({query} as unknown as Sql),actor:async()=>current});
beforeEach(()=>{
 vi.resetAllMocks();
 current={id:actor,email_confirmed_at:'synthetic'};
 query.mockResolvedValue({rows:[]});
});
const command={operationId:operation,kind:'comentario',text:'Próximo passo'};
it('nega anônimo antes de abrir SQL',async()=>{
 current=null;
 await expect(service().read(project)).rejects.toMatchObject({status:401});
 expect(query).not.toHaveBeenCalled();
});
it('recusa leitura e escrita de terceiro antes de tocar a tabela de comentários',async()=>{
 await expect(service().read(project)).rejects.toMatchObject({status:404});
 await expect(service().send(project,command)).rejects.toMatchObject({status:404});
 expect(query.mock.calls).toHaveLength(2);
 expect(query.mock.calls.every(([sql])=>String(sql).includes('vinculos_colaboracao'))).toBe(true);
});
it('deriva autor da sessão e revalida o vínculo dentro da transação mesmo no replay',async()=>{
 query.mockResolvedValueOnce({rows:[author]}).mockResolvedValueOnce({rows:[item]});
 await expect(service().send(project,command)).resolves.toMatchObject({entry:item,repeated:false});
 expect(query.mock.calls[0][1]).toEqual([actor,project,true]);
 expect(query.mock.calls[1][1]).toEqual(expect.arrayContaining([project,author.conta_id,author.sujeito_id,operation]));
 query.mockResolvedValueOnce({rows:[author]}).mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[{...item,command_matches:true}]});
 await expect(service().send(project,command)).resolves.toMatchObject({entry:item,repeated:true});
});
it('resposta incerta não autoriza reuso da chave com outro conteúdo',async()=>{
 query.mockResolvedValueOnce({rows:[author]}).mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[{...item,command_matches:false}]});
 await expect(service().send(project,command)).rejects.toMatchObject({status:409});
});
it('não aceita autoria ou presença vindas do formulário',async()=>{
 await expect(service().send(project,{...command,actor})).rejects.toMatchObject({status:422});
 expect(query).not.toHaveBeenCalled();
});
it('vincula uma mensagem à atividade do mesmo projeto e filtra sua recuperação',async()=>{
 const activity='10000000-0000-4000-8000-000000000008';
 query.mockResolvedValueOnce({rows:[author]}).mockResolvedValueOnce({rows:[{id:activity}],rowCount:1})
  .mockResolvedValueOnce({rows:[{...item,atividade_id:activity}]});
 await expect(service().send(project,{...command,activityId:activity})).resolves.toMatchObject({
  entry:{atividade_id:activity},repeated:false,
 });
 expect(String(query.mock.calls[1][0])).toContain('projeto_id=$2');
 expect(query.mock.calls[2][1]).toEqual(expect.arrayContaining([activity]));
 query.mockClear();
 query.mockResolvedValueOnce({rows:[{...author,titular_projeto:true,pode_editar:true}]})
  .mockResolvedValueOnce({rows:[{...item,atividade_id:activity}]});
 const read=await service().read(project,undefined,undefined,activity);
 expect(read.entries).toMatchObject([{atividade_id:activity}]);
 expect(query.mock.calls[1][1]).toHaveLength(7);
 expect((query.mock.calls[1][1] as unknown[])[6]).toBe(activity);
});
it('recusa o escopo da aba anterior antes de qualquer escrita ou consulta de recibo',async()=>{
 query.mockResolvedValueOnce({rows:[author]}).mockResolvedValueOnce({rows:[author]});
 await expect(service().send(project,command,'outra-conta:outra-presenca')).rejects.toMatchObject({status:404});
 await expect(service().recover(project,operation,'outra-conta:outra-presenca')).rejects.toMatchObject({status:404});
 expect(query.mock.calls).toHaveLength(2);
 expect(query.mock.calls.every(([sql])=>String(sql).includes('vinculos_colaboracao'))).toBe(true);
});
