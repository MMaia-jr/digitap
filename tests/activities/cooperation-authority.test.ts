import {it,expect,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import {requireCooperationAuthority} from '../../src/lib/cooperation/authority.server';
it('pessoa atua por conta própria sem mandato institucional inventado',async()=>{const query=vi.fn();await expect(requireCooperationAuthority({query},{id:'pf',tipo:'pessoa_fisica',organizacao_legada_id:null})).resolves.toBeUndefined();expect(query).not.toHaveBeenCalled();});
it('mesmo titular não assume compromisso por organização sem validação vigente',async()=>{const query=vi.fn().mockResolvedValueOnce({rows:[{id:'org'}]}).mockResolvedValueOnce({rows:[]});await expect(requireCooperationAuthority({query},{id:'org',tipo:'organizacao',organizacao_legada_id:'legacy'})).rejects.toMatchObject({status:404});expect(query).toHaveBeenCalledTimes(2);});
it('presença institucional suspensa não ganha autoridade por ter sessão',async()=>{const query=vi.fn().mockResolvedValue({rows:[]});await expect(requireCooperationAuthority({query},{id:'collective',tipo:'coletivo_informal',organizacao_legada_id:null})).rejects.toMatchObject({status:404});});
