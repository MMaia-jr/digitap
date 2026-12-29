import { expect, it, vi } from 'vitest';
import type { Sql } from '../../src/lib/database.server';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:vi.fn()}));

const id='11111111-1111-4111-8111-111111111111';
const token='a'.repeat(64);
const mandate={id,group_id:id,project_id:id,request_id:id,activity_id:id,
  agent_name:'Muse/TxAI',purpose:'revisar',issuer:'digitap-owner-attested-relation-v1',
  subject:'owner-attested',memory_only:false,read:true,expires:new Date(Date.now()+60_000)};

it('nova sessão autorizada recupera somente o par selecionado',async()=>{
  const entries=[
    {id:'muse',author:'Muse/TxAI'},
    {id:'codex',author:'Codex'},
  ];
  const query=vi.fn().mockResolvedValueOnce({rows:[]})
    .mockResolvedValueOnce({rows:[mandate]})
    .mockResolvedValueOnce({rows:entries});
  const operate=createCodexGroupOperation(async work=>work({query} as unknown as Sql),
    {cooperation:true,requireClientBinding:true,reviews:()=>[]});
  expect(await operate('Bearer '+token,{action:'recover'})).toEqual({agent:'Muse/TxAI',entries});
  const sql=query.mock.calls[2][0] as string;
  expect(query.mock.calls[2][1]).toEqual([id,id]);
  expect(sql).toContain('current.id=$2');
  expect(sql).toContain("current.finalidade='revisar'");
  expect(sql).toContain('human.autor_sujeito_id=g.titular_id');
  expect(sql).toContain("human.tipo='comentario'");
  expect(sql).not.toContain('latest_review');
  expect(sql).not.toContain('review.criado_em');
});

it('sem par validado não devolve histórico do grupo',async()=>{
  const query=vi.fn().mockResolvedValueOnce({rows:[]})
    .mockResolvedValueOnce({rows:[mandate]})
    .mockResolvedValueOnce({rows:[]});
  const operate=createCodexGroupOperation(async work=>work({query} as unknown as Sql),
    {cooperation:true,requireClientBinding:true,reviews:()=>[]});
  await expect(operate('Bearer '+token,{action:'recover'})).rejects.toMatchObject({status:404});
});

it('continuação registra uma única avaliação sob o novo mandato e preserva a atividade',async()=>{
  const query=vi.fn().mockResolvedValueOnce({rows:[]})
    .mockResolvedValueOnce({rows:[mandate]})
    .mockResolvedValueOnce({rows:[]})
    .mockResolvedValueOnce({rows:[{id:'22222222-2222-4222-8222-222222222222'}]});
  const operate=createCodexGroupOperation(async work=>work({query} as unknown as Sql),
    {cooperation:true,requireClientBinding:true,reviews:()=>[]});
  const result=await operate('Bearer '+token,{action:'contribute',
    request:{id,version:1},text:'Decisão e próxima ação preservadas.',commit:'b'.repeat(40)});
  expect(result).toEqual({entryId:'22222222-2222-4222-8222-222222222222',repeated:false});
  const insert=query.mock.calls[3];
  expect(insert[0]).toContain('insert into public.comentarios_grupo_privado');
  expect(insert[1]).toEqual([id,id,'Decisão e próxima ação preservadas.','b'.repeat(40),'Muse/TxAI',id]);
});

it('credencial sem mandato ativo não recupera contexto anterior',async()=>{
  const query=vi.fn().mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[]});
  const operate=createCodexGroupOperation(async work=>work({query} as unknown as Sql),
    {cooperation:true,requireClientBinding:true,reviews:()=>[]});
  await expect(operate('Bearer '+token,{action:'recover'})).rejects.toMatchObject({status:404});
  expect(query).toHaveBeenCalledTimes(2);
});
