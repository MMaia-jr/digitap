import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('server-only',()=>({}));
const {importRecord}=vi.hoisted(()=>({importRecord:vi.fn()}));
vi.mock('../../src/lib/memory/import.server',()=>({createMemoryImporter:()=>({import:importRecord})}));
import {createProjectDiscussion} from '../../src/lib/discussions/service.server';
import type {Sql} from '../../src/lib/database.server';

const project='10000000-0000-4000-8000-000000000001';
const group='10000000-0000-4000-8000-000000000002';
const account='10000000-0000-4000-8000-000000000003';
const subject='10000000-0000-4000-8000-000000000004';
const entry='10000000-0000-4000-8000-000000000005';
const viewer={conta_id:account,sujeito_id:subject,titular_projeto:true,pode_editar:true};
const scope=account+':'+subject+':'+group;
const query=vi.fn();
const service=(groupId?:string)=>createProjectDiscussion({groupId,transaction:async fn=>fn({query} as unknown as Sql),actor:async()=>({id:account,email_confirmed_at:'confirmed'})});
const origin='https://beta-homolog.digitap.com.br';
const command={operationId:entry,text:'Uma contribuição ao grupo.',kind:'comentario'};
const memory={entryId:entry,title:'Continuidade do grupo',summary:'Síntese revisada pelo titular do grupo.'};

beforeEach(()=>{
 vi.resetAllMocks();
 vi.stubEnv('DIGITAP_PRIVATE_COMMUNITY','enabled');
 vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
 vi.stubEnv('DIGITAP_ACCESS_MODE','invite-only');
 query.mockResolvedValue({rows:[]});
});
afterEach(()=>vi.unstubAllEnvs());

it('mantém o leitor anterior na tabela de projeto e o leitor de grupo numa relação independente',async()=>{
 query.mockResolvedValueOnce({rows:[viewer]}).mockResolvedValueOnce({rows:[]});
 await service().read(project);
 expect(query.mock.calls[1][0]).toContain('from public.comentarios_projeto');
 query.mockClear().mockResolvedValueOnce({rows:[viewer]}).mockResolvedValueOnce({rows:[{id:group,nome:'Grupo',membro:true}]});
 await service(group).read(project);
 expect(query.mock.calls[1][0]).toContain('for share');
 expect(query.mock.calls[2][0]).toContain('from public.comentarios_grupo_privado');
 expect(query.mock.calls[2][1][0]).toBe(group);
});

it('pagina pela ordem numérica antes do limite e mantém a fronteira no mesmo campo',async()=>{
 query.mockResolvedValueOnce({rows:[viewer]}).mockResolvedValueOnce({rows:[{id:group,nome:'Grupo',membro:false}]})
  .mockResolvedValueOnce({rows:Array.from({length:51},(_,index)=>({id:entry,ordem:String(60-index),
   tipo:'comentario',texto:'Registro',autor:'Pessoa',criado_em:'2026-12-29T12:00:00Z',atividade_id:null}))});
 const result=await service(group).read(project,'61');
 const sql=String(query.mock.calls[2][0]);
 expect(sql).toContain('ordem < $2');
 expect(sql).toContain('order by public.comentarios_grupo_privado.ordem desc limit 51');
 expect(query.mock.calls[2][1][1]).toBe('61');
 expect(result.entries.map(item=>item.ordem)).toEqual(Array.from({length:50},(_,index)=>String(11+index)));
 expect(result.older).toBe('11');
});

it('lê a última decisão da própria conta na atividade do grupo sem inferir pelo texto',async()=>{
 const activity='10000000-0000-4000-8000-000000000008';
 const decision={id:entry,ordem:'12',tipo:'decisao',texto:'Continuar.',autor:'Titular',
  criado_em:'2026-12-29T12:00:00Z',atividade_id:activity};
 query.mockResolvedValueOnce({rows:[viewer]}).mockResolvedValueOnce({rows:[{id:group,nome:'Grupo',membro:false}]})
  .mockResolvedValueOnce({rows:[decision]});
 expect(await service(group).latestOwnActivityDecision(project,activity)).toEqual(decision);
 expect(String(query.mock.calls[2][0])).toContain("atividade_id=$2 and tipo='decisao'");
 expect(String(query.mock.calls[2][0])).toContain('order by public.comentarios_grupo_privado.ordem desc limit 1');
 expect(query.mock.calls[2][1]).toEqual([group,activity,account,subject]);
 query.mockReset().mockResolvedValueOnce({rows:[{...viewer,titular_projeto:false}]})
  .mockResolvedValueOnce({rows:[{id:group,nome:'Grupo',membro:true}]});
 await expect(service(group).latestOwnActivityDecision(project,activity)).rejects.toMatchObject({status:404});
 expect(query).toHaveBeenCalledTimes(2);
});

it('recupera a mesma decisão após reconstruir o cliente sem repetir a escrita',async()=>{
 const activity='10000000-0000-4000-8000-000000000008';
 const choice={operationId:'10000000-0000-4000-8000-000000000009',kind:'decisao',
  text:'Continuar a realização autorizada.',activityId:activity} as const;
 const decision={id:entry,ordem:'9',tipo:'decisao',texto:choice.text,autor:'Titular',
  criado_em:'2026-12-29T12:00:00Z',atividade_id:activity};
 query.mockResolvedValueOnce({rows:[viewer]}).mockResolvedValueOnce({rows:[{id:group,nome:'Grupo',membro:false}]})
  .mockResolvedValueOnce({rowCount:1,rows:[{id:activity}]})
  .mockResolvedValueOnce({rows:[decision]});
 expect((await service(group).send(project,choice,scope)).entry).toEqual(decision);
 query.mockClear().mockResolvedValueOnce({rows:[viewer]})
  .mockResolvedValueOnce({rows:[{id:group,nome:'Grupo',membro:false}]})
  .mockResolvedValueOnce({rows:[decision]});
 expect(await service(group).latestOwnActivityDecision(project,activity)).toEqual(decision);
 expect(query.mock.calls).toHaveLength(3);
 expect(query.mock.calls.every(([sql])=>!String(sql).includes('insert into'))).toBe(true);
 expect(query.mock.calls[2][1]).toEqual([group,activity,account,subject]);
});

it.each(['read','send','recover','saveMemory'] as const)('nega %s a colaborador ainda ativo no projeto após remoção do grupo',async method=>{
 query.mockResolvedValueOnce({rows:[{...viewer,titular_projeto:false}]}).mockResolvedValueOnce({rows:[{id:group,membro:false}]});
 const thread=service(group);
 const request={read:()=>thread.read(project),send:()=>thread.send(project,command,scope),
  recover:()=>thread.recover(project,entry,scope),saveMemory:()=>thread.saveMemory(project,memory,scope,origin)};
 await expect(request[method]()).rejects.toMatchObject({status:404});
 expect(query).toHaveBeenCalledTimes(2);
 expect(importRecord).not.toHaveBeenCalled();
});

it('preserva a referência exata do grupo ao salvar uma contribuição própria',async()=>{
 query.mockResolvedValueOnce({rows:[viewer]}).mockResolvedValueOnce({rows:[{id:group,nome:'Grupo',membro:false}]})
  .mockResolvedValueOnce({rows:[{tipo:'comentario',autor:'Titular',data:'2026-12-21'}]});
 importRecord.mockResolvedValueOnce({results:[{record:{id:entry},status:'created'}]});
 await expect(service(group).saveMemory(project,memory,scope,origin)).resolves.toEqual({id:entry,repeated:false});
 expect(query.mock.calls[2][0]).toContain('public.comentarios_grupo_privado');
 expect(query.mock.calls[2][1]).toEqual([group,entry,account,subject]);
 expect(query.mock.calls[3][0]).toContain('public.memorias_grupo_privado');
 expect(query.mock.calls[3][1]).toEqual([entry,group,entry]);
 expect(importRecord.mock.calls[0][0].records[0].content.sources[0].url).toBe(`${origin}/dashboard/projetos/${project}/conversa?grupo=${group}&registro=${entry}#registro-${entry}`);
});

it('usa o mesmo pedido no replay e recusa o escopo de um fio de projeto',async()=>{
 const member={...viewer,titular_projeto:false};
 const row={id:entry,texto:command.text,command_matches:true};
 query.mockResolvedValueOnce({rows:[member]}).mockResolvedValueOnce({rows:[{id:group,membro:true}]})
  .mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[row]})
  .mockResolvedValueOnce({rows:[member]}).mockResolvedValueOnce({rows:[{id:group,membro:true}]});
 await expect(service(group).send(project,command,scope)).resolves.toEqual({entry:{id:entry,texto:command.text},repeated:true});
 expect(query.mock.calls[2][0]).toContain('on conflict(grupo_id,autor_conta_id,pedido_id) do nothing');
 expect(query.mock.calls[3][1].slice(0,3)).toEqual([group,account,entry]);
 await expect(service(group).recover(project,entry,account+':'+subject)).rejects.toMatchObject({status:404});
 expect(query).toHaveBeenCalledTimes(6);
});
