import {beforeEach,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
const mock=vi.hoisted(()=>({query:vi.fn()}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:(run:(sql:unknown)=>unknown)=>run({query:mock.query})}));
vi.mock('../../src/lib/queries/public.server',()=>({publicActivities:{byIds:vi.fn()}}));
import {publicMediaSubjectIds} from '../../src/lib/portfolio-media/portraits.server';
const canonical='20000000-0000-4000-8000-000000000001',legacy='20000000-0000-4000-8000-000000000002',person='20000000-0000-4000-8000-000000000003',unknown='20000000-0000-4000-8000-000000000004';
beforeEach(()=>{vi.resetAllMocks();mock.query.mockResolvedValue({rows:[{id:canonical,organizacao_legada_id:legacy},{id:person,organizacao_legada_id:null}]});});
it('resolves stored organization aliases and canonical PF ids in a single deduplicated batch',async()=>{
 expect(await publicMediaSubjectIds([legacy,canonical,person,legacy])).toEqual({[legacy]:canonical,[canonical]:canonical,[person]:person});
 expect(mock.query).toHaveBeenCalledOnce();expect(mock.query.mock.calls[0][1]).toEqual([[legacy,canonical,person]]);
 expect(mock.query.mock.calls[0][0]).toContain('id=any($1::uuid[]) or organizacao_legada_id=any($1::uuid[])');
});
it('prefers an exact subject id over another row’s legacy alias, just like the profile resolver',async()=>{mock.query.mockResolvedValue({rows:[{id:canonical,organizacao_legada_id:legacy},{id:legacy,organizacao_legada_id:null}]});expect(await publicMediaSubjectIds([legacy])).toEqual({[legacy]:legacy});});
it('does not invent missing relationships or expose unrequested mappings from an adapter',async()=>{expect(await publicMediaSubjectIds([legacy,unknown])).toEqual({[legacy]:canonical});});
it('returns only the stored UUID mapping, not names, roles, contacts or account metadata',async()=>{mock.query.mockResolvedValue({rows:[{id:canonical,organizacao_legada_id:legacy,nome_publico:'Not projected',conta_id:'Private'}]});expect(JSON.stringify(await publicMediaSubjectIds([legacy]))).not.toMatch(/Not projected|Private|nome_publico|conta_id/);});
it('ignores empty and malformed inputs without querying unrelated presences',async()=>{expect(await publicMediaSubjectIds([])).toEqual({});expect(await publicMediaSubjectIds(['not-a-uuid',''])).toEqual({});expect(mock.query).not.toHaveBeenCalled();});
it('propagates lookup failure instead of guessing an organization identity',async()=>{mock.query.mockRejectedValue(Error('unavailable'));await expect(publicMediaSubjectIds([legacy])).rejects.toThrow('unavailable');});
