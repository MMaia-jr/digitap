import {afterEach,beforeEach,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
const deps=vi.hoisted(()=>({owned:vi.fn()}));
vi.mock('../../src/lib/queries/profiles.server',()=>({ownedProfile:deps.owned}));
import {createE4Service} from '../../src/lib/capabilities/service.server';
const subject='11111111-1111-4111-8111-111111111111';
type Context=Parameters<ReturnType<typeof createE4Service>['contextCollaborationsStillActive']>[0];
const context:Context={subjectId:subject,capabilities:[],projects:[],needs:[],realizations:[],matches:[]};
const service=()=>createE4Service({verifyUser:async()=>({id:'22222222-2222-4222-8222-222222222222',email_confirmed_at:'synthetic'}),transaction:fn=>fn({query:vi.fn().mockRejectedValue(Error('Unexpected query'))})});
beforeEach(()=>{deps.owned.mockReset();});afterEach(()=>vi.restoreAllMocks());
it('revoked presence is rejected even when the context contains no projects',async()=>{
 deps.owned.mockResolvedValue(null);
 expect(await service().contextCollaborationsStillActive(context)).toBe(false);
});
it('authorized presence can keep using a context without projects',async()=>{
 deps.owned.mockResolvedValue({id:subject,tipo:'pessoa_fisica',conta_id:'owner'});
 expect(await service().contextCollaborationsStillActive(context)).toBe(true);
});
it('database failure does not become successful authorization without projects',async()=>{
 deps.owned.mockImplementation(async()=>{throw Error('Database unavailable');});
 await expect(service().contextCollaborationsStillActive(context)).rejects.toThrow('Database unavailable');
});
