import {beforeEach,expect,it,vi} from 'vitest';

const query=vi.hoisted(()=>vi.fn());
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:(run:(sql:{query:typeof query})=>Promise<unknown>)=>run({query})}));
import {betaRecoveryAllowed} from '../../src/lib/beta-admissions/admission.server';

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
