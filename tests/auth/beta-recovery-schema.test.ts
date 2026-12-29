import {beforeEach,expect,it,vi} from 'vitest';

const query=vi.hoisted(()=>vi.fn());
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:(run:(sql:{query:typeof query})=>Promise<unknown>)=>run({query})}));
import {betaRecoveryAllowed,requireBetaOwner} from '../../src/lib/beta-admissions/admission.server';

beforeEach(()=>{
 query.mockReset();
 vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
 vi.stubEnv('DIGITAP_BETA_ADMISSIONS','database');
 vi.stubEnv('DIGITAP_BETA_OWNER_ID','30000000-0000-4000-8000-000000000001');
});

it('permite recuperação do titular sem consultar a tabela de admissões ausente',async()=>{
 query.mockResolvedValueOnce({rows:[{id:1}]});
 expect(await betaRecoveryAllowed('titular@example.invalid')).toBe(true);
 expect(query).toHaveBeenCalledTimes(1);
 expect(query.mock.calls[0][0]).toContain('auth.users');
 expect(query.mock.calls[0][0]).not.toContain('digitap_beta.admissions');
});

it('nega endereço não admitido se a tabela de admissões ainda não existe',async()=>{
 query.mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[{available:false}]});
 expect(await betaRecoveryAllowed('nao-admitido@example.invalid')).toBe(false);
 expect(query).toHaveBeenCalledTimes(2);
 expect(query.mock.calls[1][0]).toContain("to_regclass('digitap_beta.admissions')");
});

it('preserva recuperação de participante ativo quando a tabela existe',async()=>{
 query.mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[{available:true}]}).mockResolvedValueOnce({rows:[{id:1}]});
 expect(await betaRecoveryAllowed('participante@example.invalid')).toBe(true);
 expect(query.mock.calls[2][0]).toContain("status='active'");
});

it('admite o titular configurado com conta pessoal editor ativa, sem exigir mudança de papel',async()=>{
 query.mockResolvedValueOnce({rows:[{id:'conta-titular'}]});
 await expect(requireBetaOwner({query} as never,'30000000-0000-4000-8000-000000000001')).resolves.toBeUndefined();
 expect(query.mock.calls[0][0]).toContain("papel in ('publicador','editor')");
 expect(query.mock.calls[0][0]).toContain("situacao='ativa'");
 expect(query.mock.calls[0][0]).toContain('organizacao_id is null');
});

it('nega outro usuário antes da consulta e titular sem conta pessoal ativa',async()=>{
 await expect(requireBetaOwner({query} as never,'30000000-0000-4000-8000-000000000002')).rejects.toMatchObject({status:403});
 expect(query).not.toHaveBeenCalled();
 query.mockResolvedValueOnce({rows:[]});
 await expect(requireBetaOwner({query} as never,'30000000-0000-4000-8000-000000000001')).rejects.toMatchObject({status:403});
});
