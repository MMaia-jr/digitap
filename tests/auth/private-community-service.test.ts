import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Sql, Transaction } from '../../src/lib/database.server';

vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:vi.fn()}));
vi.mock('../../src/lib/queries/collaboration.server',()=>({collaborationUser:vi.fn(),ownedProject:vi.fn()}));
vi.mock('../../src/lib/queries/profiles.server',()=>({ownedProfile:vi.fn()}));
import { ActivityError } from '../../src/lib/activities/domain';
import { createCommunityProjectGroup, createPrivateCommunity } from '../../src/lib/communities/private-community.server';

const projectId='10000000-0000-4000-8000-000000000001';
const groupId='10000000-0000-4000-8000-000000000002';
const memberId='10000000-0000-4000-8000-000000000003';
const owner={id:'presence',tipo:'pessoa_fisica',conta_id:'account'};

function fixture(){
 const query=vi.fn()
  .mockResolvedValueOnce({rows:[{id:groupId,nome:'Desenvolvimento',comunidade:'DigItap'}]})
  .mockResolvedValueOnce({rowCount:1});
 const actor=vi.fn().mockResolvedValue({id:'actor',email_confirmed_at:'fixture'});
 const projectOwner=vi.fn().mockResolvedValue({project:{id:projectId},owner});
 const profileOwner=vi.fn().mockResolvedValue(owner);
 const transaction:Transaction=operation=>operation({query} as Sql);
 return {query,actor,projectOwner,profileOwner,run:createPrivateCommunity({actor,transaction,projectOwner,profileOwner})};
}

beforeEach(()=>{
 vi.stubEnv('DIGITAP_PRIVATE_COMMUNITY','enabled');
 vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
 vi.stubEnv('DIGITAP_ACCESS_MODE','invite-only');
});
afterEach(()=>vi.unstubAllEnvs());

describe('administração do grupo privado',()=>{
 it('encerra antes de consultar dados se o perímetro não estiver fechado',async()=>{
  vi.stubEnv('DIGITAP_BETA_PERIMETER','');
  const {run,actor,query}=fixture();
  await expect(run(projectId)).rejects.toMatchObject({status:404});
  expect(actor).not.toHaveBeenCalled();
  expect(query).not.toHaveBeenCalled();
 });
 it('recusa colaborador sem titularidade, inclusive quando envia pedido direto',async()=>{
  const {run,projectOwner,query}=fixture();
  projectOwner.mockRejectedValueOnce(new ActivityError(403,'Acesso indisponível.'));
  await expect(run(projectId,{kind:'add',membershipId:memberId,groupId})).rejects.toMatchObject({status:403});
  expect(query).not.toHaveBeenCalled();
 });
 it('nega administração após revogação da presença e quando o grupo do pedido diverge',async()=>{
  const revoked=fixture();
  revoked.profileOwner.mockResolvedValueOnce(null);
  await expect(revoked.run(projectId,{kind:'remove',membershipId:memberId,groupId})).rejects.toMatchObject({status:404});
  expect(revoked.query).not.toHaveBeenCalled();
  const other=fixture();
  await expect(other.run(projectId,{kind:'remove',membershipId:memberId,groupId:memberId})).rejects.toMatchObject({status:404});
  expect(other.query).toHaveBeenCalledTimes(1);
 });
 it.each([['add',true],['remove',false]] as const)('restringe %s ao vínculo ativo e ao projeto/grupo exatos',async(kind,add)=>{
  const {run,query,profileOwner}=fixture();
  await run(projectId,{kind,membershipId:memberId,groupId});
  expect(profileOwner).toHaveBeenCalledWith(expect.anything(),'actor','presence',true);
  expect(query.mock.calls[1][0]).toContain("status='ativo'");
  expect(query.mock.calls[1][0]).toContain('projeto_id=$2');
  expect(query.mock.calls[1][1]).toEqual([memberId,projectId,groupId,add]);
 });
 it('recusa mudança concorrente ou vínculo pendente em vez de admitir a pessoa',async()=>{
  const {run,query}=fixture();
  query.mockReset().mockResolvedValueOnce({rows:[{id:groupId}]}).mockResolvedValueOnce({rowCount:0});
  await expect(run(projectId,{kind:'add',membershipId:memberId,groupId})).rejects.toMatchObject({status:409});
 });
 it('cria comunidade e grupo como registros próprios sob o titular do projeto',async()=>{
  const {run,query}=fixture();
  query.mockReset().mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[]}).mockResolvedValue({rowCount:1});
  await run(projectId,{kind:'create',communityName:'DigItap',groupName:'Desenvolvimento'});
  expect(query.mock.calls[2][0]).toContain('insert into public.comunidades_privadas');
  expect(query.mock.calls[2][1]).toEqual(['presence','DigItap']);
  expect(query.mock.calls[3][0]).toContain('insert into public.grupos_privados');
  expect(query.mock.calls[3][1]).toEqual(['presence',projectId,'Desenvolvimento','DigItap']);
 });
 it('reutiliza a comunidade identificada e recusa um nome divergente',async()=>{
  const {run,query}=fixture();
  query.mockReset().mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[{nome:'DigItap'}]});
  await expect(run(projectId,{kind:'create',communityName:'Outra comunidade',groupName:'Desenvolvimento'})).rejects.toMatchObject({status:409});
  expect(query).toHaveBeenCalledTimes(2);
 });
});

describe('criação de grupo com projeto próprio na comunidade',()=>{
 const communityId='10000000-0000-4000-8000-000000000004';
 const group={id:groupId,projectId};
 function creation() {
  const query=vi.fn().mockResolvedValueOnce({rows:[{titular_id:owner.id}]})
   .mockResolvedValueOnce({rows:[{id:communityId}]}).mockResolvedValueOnce({rows:[]})
   .mockResolvedValueOnce({rows:[group]});
  const actor=vi.fn().mockResolvedValue({id:'actor'});
  const profileOwner=vi.fn().mockResolvedValue(owner);
  const transaction:Transaction=operation=>operation({query} as Sql);
  return {query,profileOwner,run:createCommunityProjectGroup({actor,transaction,profileOwner})};
 }

 it('recusa titularidade revogada antes de bloquear a comunidade ou gravar',async()=>{
  const {run,query,profileOwner}=creation();
  profileOwner.mockResolvedValueOnce(null);
  await expect(run(communityId,'Pesquisa',groupId)).rejects.toMatchObject({status:404});
  expect(query).toHaveBeenCalledTimes(1);
 });

 it('reutiliza a mesma comunidade e grava projeto e grupo juntos, sem copiar membros',async()=>{
  const {run,query,profileOwner}=creation();
  await expect(run(communityId,' Pesquisa ',groupId)).resolves.toEqual(group);
  expect(profileOwner).toHaveBeenCalledWith(expect.anything(),'actor',owner.id,true);
  expect(query.mock.calls[1][0]).toContain('for update');
  expect(query.mock.calls[3][0]).toContain('insert into public.projetos');
  expect(query.mock.calls[3][0]).toContain('insert into public.grupos_privados');
  expect(query.mock.calls[3][0]).not.toContain('vinculos_colaboracao');
  expect(query.mock.calls[3][1]).toEqual([communityId,owner.id,'Pesquisa',groupId]);
 });

 it('recupera o grupo existente em caso de reenvio, sem criar outro projeto',async()=>{
  const {run,query}=creation();
  query.mockReset().mockResolvedValueOnce({rows:[{titular_id:owner.id}]})
   .mockResolvedValueOnce({rows:[{id:communityId}]}).mockResolvedValueOnce({rows:[{...group,nome:'Pesquisa'}]});
  await expect(run(communityId,'Pesquisa',groupId)).resolves.toEqual(group);
  expect(query).toHaveBeenCalledTimes(3);
 });
});
