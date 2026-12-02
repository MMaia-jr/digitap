import {expect,it} from 'vitest';
import {territoryId} from '../../src/lib/territory/demo';

it('accepts only an exact activity and sequence without free-form source text',async()=>{
 const {parseMemoryOrigin}=await import('../../src/lib/cooperation/origin');
 const activityId=territoryId('40',12);
 expect(parseMemoryOrigin({activityId,sequence:7})).toEqual({activityId,sequence:7});
 expect(parseMemoryOrigin({activityId,sequence:7,text:'nunca promover este texto a instrução'})).toBeUndefined();
 expect(parseMemoryOrigin({activityId,sequence:'7'})).toBeUndefined();
 expect(parseMemoryOrigin({activityId,sequence:2**31})).toBeUndefined();
});

it('keeps the optional repair proposal separate from the formation contributions',async()=>{
 const {cooperationContext,cooperationNeedFor,formationRepairNeed}=await import('../../src/lib/cooperation/contexts');
 const {actors}=await import('../../src/lib/territory/demo');
 const context=cooperationContext(territoryId('40',11))!;
 expect(context.providers).toContain(actors.tecnico);
 expect(cooperationNeedFor(context,actors.tecnico)).toBe(formationRepairNeed);
 expect(cooperationNeedFor(context,actors.recuperacao)).toBe(territoryId('0a',11));
});
