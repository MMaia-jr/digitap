import {expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
const owner=vi.hoisted(()=>vi.fn());
vi.mock('../../src/lib/queries/profiles.server',()=>({ownedProfile:owner,profileUser:vi.fn()}));
import {territoryId} from '../../src/lib/territory/demo';

it('accepts only an exact activity and sequence without free-form source text',async()=>{
 const {parseMemoryOrigin}=await import('../../src/lib/cooperation/origin');
 const activityId=territoryId('40',12);
 expect(parseMemoryOrigin({activityId,sequence:7})).toEqual({activityId,sequence:7});
 expect(parseMemoryOrigin({activityId,sequence:7,text:'nunca promover este texto a instrução'})).toBeUndefined();
 expect(parseMemoryOrigin({activityId,sequence:'7'})).toBeUndefined();
 expect(parseMemoryOrigin({activityId,sequence:2**31})).toBeUndefined();
});

it('origem histórica continua resolvendo o mesmo evento pela sequência legada, com titularidade atual',async()=>{
 const {createE4Service}=await import('../../src/lib/capabilities/service.server');
 const {originHref}=await import('../../src/lib/cooperation/origin');
 const activityId=territoryId('40',12),subjectId='d1360000-0000-4000-8000-000000000001',account='account-synthetic';
 owner.mockResolvedValue({id:subjectId,conta_id:account});
 const query=vi.fn(async(sql:string,values:unknown[])=>{
  expect(sql).toContain("kind='realizacao'");expect(sql).toContain('sequence=$3');
  return{rows:values[0]===activityId&&values[1]===subjectId&&values[2]===77&&values[3]===account?[{created_at:'2026-12-01T12:00:00Z'}]:[]};
 });
 const service=createE4Service({transaction:fn=>fn({query} as never),verifyUser:async()=>({id:'synthetic-user',email_confirmed_at:'synthetic'})});
 expect(await service.realizationOrigin(subjectId,{activityId,sequence:77})).toEqual({origin:{activityId,sequence:77},created:'2026-12-01T12:00:00.000Z'});
 expect(originHref({activityId,sequence:77})).toBe(`/atividade/${activityId}/cooperacao#realizacao-77`);
 // Local sequence 4 from a new negotiation cannot replace the stable legacy locator 77.
 await expect(service.realizationOrigin(subjectId,{activityId,sequence:4})).rejects.toMatchObject({status:404});
 owner.mockResolvedValue(null);await expect(service.realizationOrigin(subjectId,{activityId,sequence:77})).rejects.toMatchObject({status:403});
});

it('keeps the optional repair proposal separate from the formation contributions',async()=>{
 const {cooperationContext,cooperationNeedFor,formationRepairNeed}=await import('../../src/lib/cooperation/contexts');
 const {actors}=await import('../../src/lib/territory/demo');
 const context=cooperationContext(territoryId('40',11))!;
 expect(context.providers).toContain(actors.tecnico);
 expect(cooperationNeedFor(context,actors.tecnico)).toBe(formationRepairNeed);
 expect(cooperationNeedFor(context,actors.recuperacao)).toBe(territoryId('0a',11));
});
