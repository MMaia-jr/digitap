import {afterEach,beforeEach,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import {createInterpretationOperations} from '../../src/lib/proposals/operations.server';
import {FlowError} from '../../src/lib/auth/flow.server';
import {InterpretationError} from '../../src/lib/proposals/diagnostics.server';
import type {Transaction} from '../../src/lib/database.server';

const actor='11111111-1111-4111-8111-111111111111',id='22222222-2222-4222-8222-222222222222';
const result={estado:'revisao_humana_pendente' as const,verificacao:'nao_verificada' as const,dados:{sujeitos:[],projetos:[],atividades:[],capacidades:[],relacoes:[],fontes:[],informacoes_nao_verificadas:[]}};
let log:ReturnType<typeof vi.spyOn>;
function fixture(){
 const query=vi.fn(async(sql:string)=>{if(!sql.startsWith('update public.interpretation_operations set status='))throw Error('Unexpected SQL');return {rows:[],rowCount:1};});
 const interpret=vi.fn(async()=>{vi.advanceTimersByTime(17);return result;});
 const service=createInterpretationOperations({transaction:(fn=>fn({query} as never)) as Transaction,interpret,policy:()=>true});
 const admit=vi.spyOn(service,'admit').mockResolvedValue({text:'PRIVATE_SYNTHETIC_PROMPT'});
 const disclose=vi.spyOn(service,'disclose').mockResolvedValue();
 return {service,query,interpret,admit,disclose};
}
function receipt(){expect(log).toHaveBeenCalledTimes(1);expect(log.mock.calls[0][0]).toBe('interpretation_run_finished');return log.mock.calls[0][1];}
beforeEach(()=>{vi.useFakeTimers();log=vi.spyOn(console,'info').mockImplementation(()=>{});vi.stubEnv('VERCEL_GIT_COMMIT_SHA','bad-private-value');});
afterEach(()=>{vi.clearAllTimers();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllEnvs();});
it('observes completion only after disclosure, with measured duration and unknown resources',async()=>{
 const f=fixture();expect(await f.service.run(actor,id,'a'.repeat(64))).toBe(result);
 expect(receipt()).toMatchObject({operationId:id,outcome:'completed',phase:'disclosure',durationMs:17,interpreterCalls:1,disclosureAuthorized:true,productCommit:null,model:null,inputTokens:null,cachedInputTokens:null,outputTokens:null,reasoningTokens:null,costUSD:null,providerAttempts:null,humanAcceptance:null});
 expect(f.interpret).toHaveBeenCalledOnce();expect(vi.getTimerCount()).toBe(0);
});
it.each([401,403,409])('legitimate admission refusal %i is not technical failure',async status=>{
 const f=fixture();f.admit.mockRejectedValue(new FlowError(status,'PRIVATE_REFUSAL',{private:'PRIVATE_FIELD'}));await expect(f.service.run(actor,id,'digest')).rejects.toMatchObject({status});
 expect(receipt()).toMatchObject({outcome:'authorization_refused',phase:'admission',interpreterCalls:0});expect(f.interpret).not.toHaveBeenCalled();expect(f.query).not.toHaveBeenCalled();
});
it('processing failure preserves controlled code, never private diagnostics',async()=>{
 const f=fixture();f.interpret.mockRejectedValue(new InterpretationError('UNAVAILABLE',{reason:'connection'}));await expect(f.service.run(actor,id,'digest')).rejects.toMatchObject({status:503});expect(receipt()).toMatchObject({outcome:'technical_failure',phase:'processing',failureCategory:'processing',processingCode:'UNAVAILABLE',interpreterCalls:1});expect(f.disclose).not.toHaveBeenCalled();
});
it('intermediate completion persistence failure is distinct and not retried',async()=>{
 const f=fixture();f.query.mockRejectedValueOnce(Error('PRIVATE_DB_CREDENTIAL'));await expect(f.service.run(actor,id,'digest')).rejects.toMatchObject({status:503});expect(receipt()).toMatchObject({outcome:'technical_failure',phase:'completion_record',failureCategory:'completion_record',disclosureAuthorized:false});expect(f.interpret).toHaveBeenCalledOnce();expect(f.disclose).not.toHaveBeenCalled();
});
it('disclosure revocation records refusal, never technical completion or human value',async()=>{
 const f=fixture();f.disclose.mockRejectedValue(new FlowError(403,'PRIVATE_REVOKED'));await expect(f.service.run(actor,id,'digest')).rejects.toMatchObject({status:403});expect(receipt()).toMatchObject({outcome:'authorization_refused',phase:'disclosure',interpreterCalls:1,disclosureAuthorized:false,humanAcceptance:null});
});
it('request abort before admission consumes no interpreter call',async()=>{
 const f=fixture(),c=new AbortController();c.abort();await expect(f.service.run(actor,id,'digest',c.signal)).rejects.toMatchObject({status:499});expect(receipt()).toMatchObject({outcome:'cancelled',abortSource:'request_signal',interpreterCalls:0});expect(f.admit).not.toHaveBeenCalled();
});
it('request abort during processing suppresses late output',async()=>{
 const f=fixture(),c=new AbortController();f.interpret.mockImplementation(async()=>{c.abort();return result;});await expect(f.service.run(actor,id,'digest',c.signal)).rejects.toMatchObject({status:499});expect(receipt()).toMatchObject({outcome:'cancelled',abortSource:'request_signal',interpreterCalls:1,disclosureAuthorized:false});expect(f.disclose).not.toHaveBeenCalled();
});
it.each(['throw','reject'])('telemetry %s never retries, changes response or repeats effects',async mode=>{
 const f=fixture();log.mockImplementation(()=>{if(mode==='throw')throw Error('PRIVATE_LOG_FAILURE');return Promise.reject(Error('PRIVATE_LOG_FAILURE'));});expect(await f.service.run(actor,id,'digest')).toBe(result);expect(f.interpret).toHaveBeenCalledOnce();expect(f.disclose).toHaveBeenCalledOnce();await Promise.resolve();
});
it('invalid operation/version and arbitrary error content never enter receipt',async()=>{
 const f=fixture();f.admit.mockRejectedValue(Error('PRIVATE_ERROR_PAYLOAD'));await expect(f.service.run(actor,'PRIVATE_ID','digest')).rejects.toThrow('PRIVATE_ERROR_PAYLOAD');const r=receipt();expect(r.operationId).toBeNull();expect(JSON.stringify(r)).not.toMatch(/PRIVATE_|11111111|digest|authorized_payload|generationId/);
});
it('attempt ids distinguish repeats of the same operation, version is validated',async()=>{
 vi.stubEnv('VERCEL_GIT_COMMIT_SHA','a'.repeat(40));const f=fixture();await f.service.run(actor,id,'digest');await f.service.run(actor,id,'digest');const a=log.mock.calls[0][1],b=log.mock.calls[1][1];expect(a.attemptId).not.toBe(b.attemptId);expect(a.productCommit).toBe('a'.repeat(40));
});
it('does not log completion while disclosure is pending',async()=>{
 const f=fixture();let release!:()=>void;f.disclose.mockImplementation(()=>new Promise<void>(resolve=>{release=resolve;}));
 const pending=f.service.run(actor,id,'digest');await vi.waitFor(()=>expect(f.disclose).toHaveBeenCalledOnce());expect(log).not.toHaveBeenCalled();release();await pending;expect(receipt().outcome).toBe('completed');
});
it('guard abort preserves uncertainty about cancellation versus failed authority check',async()=>{
 const f=fixture();f.query.mockRejectedValue(Error('PRIVATE_GUARD_DB_ERROR'));
 f.interpret.mockImplementation(async()=>{await vi.advanceTimersByTimeAsync(2000);return result;});
 await expect(f.service.run(actor,id,'digest')).rejects.toMatchObject({status:499});expect(receipt()).toMatchObject({outcome:'interrupted',abortSource:'guard',failureCategory:'guard_abort'});expect(f.disclose).not.toHaveBeenCalled();
});
it('does not trust mutated diagnostic codes',async()=>{
 const f=fixture();f.interpret.mockRejectedValue(Object.assign(new InterpretationError('UNAVAILABLE'),{code:'PRIVATE_CODE'}));await expect(f.service.run(actor,id,'digest')).rejects.toMatchObject({status:503});expect(JSON.stringify(receipt())).not.toContain('PRIVATE_CODE');
});
it('telemetry classification never replaces a FlowError with a throwing status getter',async()=>{
 const f=fixture(),error=new FlowError(503,'PRIVATE_ORIGINAL');Object.defineProperty(error,'status',{get(){throw Error('PRIVATE_GETTER');}});f.admit.mockRejectedValue(error);await expect(f.service.run(actor,id,'digest')).rejects.toBe(error);
});
it('snapshots status and code getters once before allowlist validation',async()=>{
 const f=fixture(),error=new FlowError(503,'PRIVATE_MESSAGE');let reads=0;Object.defineProperty(error,'status',{get(){return ++reads===1?503:'PRIVATE_STATUS';}});f.admit.mockRejectedValue(error);await expect(f.service.run(actor,id,'digest')).rejects.toBe(error);expect(JSON.stringify(receipt())).not.toContain('PRIVATE_');
 log.mockClear();const g=fixture(),processing=new InterpretationError('UNAVAILABLE');let codes=0;Object.defineProperty(processing,'code',{get(){return ++codes===1?'UNAVAILABLE':'PRIVATE_CODE';}});g.interpret.mockRejectedValue(processing);await expect(g.service.run(actor,id,'digest')).rejects.toBeInstanceOf(FlowError);expect(JSON.stringify(receipt())).not.toContain('PRIVATE_');
});
it('clock unavailable still emits a receipt with unknown duration and independent attempt id',async()=>{
 const {observeInterpretationRun}=await import('../../src/lib/proposals/operation-observation.server');
 const clock=vi.spyOn(performance,'now').mockImplementation(()=>{throw Error('PRIVATE_CLOCK');});
 const observation=observeInterpretationRun(id);observation.completed();observation.finish();clock.mockRestore();expect(receipt()).toMatchObject({durationMs:null});expect(receipt().attemptId).toMatch(/^[a-f0-9-]{36}$/);
});
it.each(['budget','persistence'])('late abort does not replace the original %s cause',async kind=>{
 const f=fixture(),c=new AbortController();
 if(kind==='budget'){f.interpret.mockRejectedValue(new InterpretationError('BUDGET',{reason:'budget',providerStatus:402}));f.query.mockImplementation(async()=>{c.abort();return {rows:[],rowCount:1};});}
 else{f.query.mockImplementationOnce(async()=>{c.abort();throw Error('PRIVATE_PERSISTENCE');});}
 await expect(f.service.run(actor,id,'digest',c.signal)).rejects.toMatchObject({status:kind==='budget'?402:503});expect(receipt()).toMatchObject({outcome:'technical_failure',failureCategory:kind==='budget'?'budget':'completion_record',abortSource:'request_signal'});
});
it('assimilates logger rejection from another realm without changing response',async()=>{
 const {runInNewContext}=await import('node:vm');const f=fixture();log.mockImplementation(()=>runInNewContext('Promise.reject(new Error("PRIVATE_CROSS_REALM"))'));expect(await f.service.run(actor,id,'digest')).toBe(result);await Promise.resolve();await Promise.resolve();expect(f.interpret).toHaveBeenCalledOnce();
});
it('diagnostic accessors do not consume values used by the existing error translator',async()=>{
 const f=fixture(),error=new InterpretationError('BUDGET');let reads=0;Object.defineProperty(error,'code',{get(){return ++reads===1?'BUDGET':'UNAVAILABLE';}});f.interpret.mockRejectedValue(error);await expect(f.service.run(actor,id,'digest')).rejects.toMatchObject({status:402});expect(reads).toBe(1);expect(receipt().processingCode).toBeNull();
});
it('preserves guard as the first abort source when request aborts during cleanup',async()=>{
 const f=fixture(),c=new AbortController();f.interpret.mockImplementation(async()=>{await vi.advanceTimersByTimeAsync(2000);return result;});
 f.query.mockImplementation(async(sql:string)=>{if(sql.includes("status='uncertain'")){c.abort();return {rows:[],rowCount:1};}throw Error('PRIVATE_GUARD');});
 await expect(f.service.run(actor,id,'digest',c.signal)).rejects.toMatchObject({status:499});expect(receipt()).toMatchObject({outcome:'interrupted',abortSource:'guard',failureCategory:'guard_abort'});
});
it('closed treatment policy is not inferred to be a technical fault from HTTP503',async()=>{
 const service=createInterpretationOperations({policy:()=>false});await expect(service.run(actor,id,'digest')).rejects.toMatchObject({status:503});expect(receipt()).toMatchObject({phase:'admission',outcome:'unclassified_failure',failureCategory:'admission',interpreterCalls:0});
});
it('HTTP503 at disclosure preserves uncertainty about policy versus infrastructure',async()=>{
 const f=fixture();f.disclose.mockRejectedValue(new FlowError(503,'PRIVATE_UNAVAILABLE'));await expect(f.service.run(actor,id,'digest')).rejects.toMatchObject({status:503});expect(receipt()).toMatchObject({phase:'disclosure',outcome:'unclassified_failure',failureCategory:'disclosure'});
});
