import {beforeEach, expect, it, vi} from 'vitest';
vi.mock('server-only',()=>({}));
const {importRecord}=vi.hoisted(()=>({importRecord:vi.fn()}));
vi.mock('../../src/lib/memory/import.server',()=>({createMemoryImporter:()=>({import:importRecord})}));
import {createProjectDiscussion} from '../../src/lib/discussions/service.server';
import {parsePrivateMemoryImport} from '../../src/lib/memory/import-contract';
import type {Sql} from '../../src/lib/database.server';

const project='10000000-0000-4000-8000-000000000001';
const account='10000000-0000-4000-8000-000000000002';
const subject='10000000-0000-4000-8000-000000000003';
const entryId='10000000-0000-4000-8000-000000000004';
const recordId='10000000-0000-4000-8000-000000000005';
const viewer={conta_id:account,sujeito_id:subject,titular_projeto:true,pode_editar:true};
const scope=account+':'+subject;
const origin='https://beta-homolog.digitap.com.br';
const input={entryId,title:'Decisão da equipe',summary:'Síntese escolhida explicitamente pelo titular.'};
const query=vi.fn();
const service=()=>createProjectDiscussion({transaction:async fn=>fn({query} as unknown as Sql),actor:async()=>({id:account,email_confirmed_at:'confirmed'})});

beforeEach(()=>{vi.resetAllMocks();query.mockResolvedValue({rows:[]});});

it('grava síntese privada com referência canônica e identidade derivadas da conversa',async()=>{
 query.mockResolvedValueOnce({rows:[viewer]}).mockResolvedValueOnce({rows:[{tipo:'decisao',autor:'Pessoa Titular',data:'2026-12-19'}]});
 importRecord.mockImplementationOnce(async batch=>{
  expect(parsePrivateMemoryImport(batch).records[0].content.public).toBe(false);
  return {results:[{status:'created',record:{id:recordId}}]};
 });
 await expect(service().saveMemory(project,input,scope,origin)).resolves.toEqual({id:recordId,repeated:false});
 expect(query.mock.calls[1][1]).toEqual([project,entryId,account,subject]);
 expect(importRecord).toHaveBeenCalledWith(expect.objectContaining({subjectId:subject,operationId:`conversa:${entryId}`,records:[expect.objectContaining({sourceKey:`conversa:${entryId}`,content:expect.objectContaining({public:false,text:input.summary,kind:'decisao_historica',projectIds:[project],sources:[expect.objectContaining({author:'Pessoa Titular',url:`${origin}/dashboard/projetos/${project}/conversa?registro=${entryId}#registro-${entryId}`})]})})]}));
});

it('nega presença revogada, outro titular, escopo antigo e mensagem de terceiro sem importar',async()=>{
 for(const [row,expectedScope] of [[undefined,scope],[{...viewer,titular_projeto:false},scope],[viewer,'escopo-antigo'],[viewer,scope]] as const){
  query.mockResolvedValueOnce({rows:row?[row]:[]});
  await expect(service().saveMemory(project,input,expectedScope,origin)).rejects.toMatchObject({status:404});
 }
 expect(importRecord).not.toHaveBeenCalled();
});

it('recusa campos de autoria e visibilidade fornecidos pelo navegador',async()=>{
 await expect(service().saveMemory(project,{...input,public:true},scope,origin)).rejects.toMatchObject({status:422});
 expect(query).not.toHaveBeenCalled();
});

it('guarda a mensagem em um clique usando apenas o texto e a autoria lidos no servidor',async()=>{
 const text='O próximo passo é facilitar a entrada na conversa.';
 query.mockResolvedValueOnce({rows:[viewer]}).mockResolvedValueOnce({rows:[{tipo:'comentario',autor:'Pessoa Titular',data:'2026-12-19',texto:text}]});
 importRecord.mockImplementationOnce(async batch=>{
  const {content}=parsePrivateMemoryImport(batch).records[0];
  expect(content).toMatchObject({text,public:false,qualification:'Mensagem guardada pelo titular',sources:[expect.objectContaining({author:'Pessoa Titular'}),expect.anything()]});
  return {results:[{status:'created',record:{id:recordId}}]};
 });
 await expect(service().saveMemory(project,{entryId},scope,origin)).resolves.toEqual({id:recordId,repeated:false});
});

it('guarda a referência de uma mensagem curta sem inventar uma síntese',async()=>{
 query.mockResolvedValueOnce({rows:[viewer]}).mockResolvedValueOnce({rows:[{tipo:'comentario',autor:'Pessoa Titular',data:'2026-12-19',texto:'Sim.'}]});
 importRecord.mockImplementationOnce(async batch=>{
  const {content}=parsePrivateMemoryImport(batch).records[0];
  expect(content.text).toContain('Sim.');
  expect(content.text).toContain('Mensagem original:');
  return {results:[{status:'created',record:{id:recordId}}]};
 });
 await expect(service().saveMemory(project,{entryId},scope,origin)).resolves.toEqual({id:recordId,repeated:false});
});

it('recupera a memória de grupo já editada sem sobrescrever a versão ou criar outra',async()=>{
 const group='10000000-0000-4000-8000-000000000006';
 query.mockResolvedValueOnce({rows:[viewer]})
  .mockResolvedValueOnce({rows:[{id:group,nome:'Desenvolvimento',membro:true}]})
  .mockResolvedValueOnce({rows:[{tipo:'comentario',autor:'Pessoa Titular',data:'2026-12-19',texto:'Mensagem já associada.'}]})
  .mockResolvedValueOnce({rows:[{id:recordId}]});
 const discussion=createProjectDiscussion({transaction:async fn=>fn({query} as unknown as Sql),actor:async()=>({id:account,email_confirmed_at:'confirmed'}),groupId:group});
 vi.stubEnv('DIGITAP_PRIVATE_COMMUNITY','enabled');
 vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
 vi.stubEnv('DIGITAP_ACCESS_MODE','invite-only');
 try{
  await expect(discussion.saveMemory(project,{entryId},scope+':'+group,origin)).resolves.toEqual({id:recordId,repeated:true});
  expect(importRecord).not.toHaveBeenCalled();
 }finally{vi.unstubAllEnvs();}
});
