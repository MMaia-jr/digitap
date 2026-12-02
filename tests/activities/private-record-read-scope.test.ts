import {expect,it,vi} from 'vitest';
import type {Transaction} from '../../src/lib/database.server';
import {createActivityService} from '../../src/lib/activities/service.server';

vi.mock('server-only',()=>({}));
const activityId='e4000000-0000-4000-8000-000000000004';
const actor={id:'account',auth_user_id:'member',organizacao_id:'organization',papel:'organizacao',situacao:'ativa'};

it('does not load a private record for an institutional account without active read scope',async()=>{
 const query=vi.fn(async (statement:string)=>{
  if(statement.includes('from public.contas_acesso where'))return {rows:[actor]};
  if(statement.includes('select estado_validacao from public.organizacoes'))return {rows:[{estado_validacao:'validada'}]};
  if(statement.includes('from public.atividades where'))return {rows:[{id:activityId,estado_editorial:'publicada'}]};
  if(statement.includes("'ler_privado'=any(v.escopos)"))return {rows:[],rowCount:0};
  if(statement.includes('select id,atividade_id,data_realizacao'))return {rows:[{id:'e0c00000-0000-4000-8000-000000000004',atividade_id:activityId,data_realizacao:'2026-11-15',descricao_factual:'declaração fictícia restrita',origem_informacao:'Exercício',estado_apuracao:'declarado'}]};
  return {rows:[]};
 });
 const service=createActivityService({verifyUser:async()=>({id:'member',email_confirmed_at:'2026-11-14'}),
  transaction:(async operation=>operation({query} as never)) as Transaction});
 await expect(service.getRecord(activityId)).rejects.toMatchObject({status:404});
 expect(query.mock.calls.some(([sql])=>sql.includes('select id,atividade_id,data_realizacao'))).toBe(false);
});
