import {afterEach,expect,it,vi} from 'vitest';
import {writeFile,readFile} from 'node:fs/promises';
vi.mock('server-only',()=>({}));
import {createInterpretationOperations} from '../../src/lib/proposals/operations.server';
import {FlowError} from '../../src/lib/auth/flow.server';
import {InterpretationError} from '../../src/lib/proposals/diagnostics.server';
import type {Transaction} from '../../src/lib/database.server';
import type {InterpretationRunReceipt} from '../../src/lib/proposals/operation-observation.server';

const result={estado:'revisao_humana_pendente' as const,verificacao:'nao_verificada' as const,dados:{sujeitos:[],projetos:[],atividades:[],capacidades:[],relacoes:[],fontes:[],informacoes_nao_verificadas:[]}};
const cases=['completed','processing_failure','admission_refused','cancelled_before','cancelled_during','revoked_at_disclosure','completion_record_failure','guard_abort'] as const;
afterEach(()=>{vi.clearAllTimers();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllEnvs();});
it('observes real run orchestration across eight synthetic scenarios, recovers only safe receipts',async()=>{
 vi.useFakeTimers();vi.stubEnv('VERCEL_GIT_COMMIT_SHA','');const receipts:InterpretationRunReceipt[]=[];
 vi.spyOn(console,'info').mockImplementation((event,receipt)=>{expect(event).toBe('interpretation_run_finished');receipts.push(receipt);});
 const scenarios=[];
 for(const [n,scenario] of cases.entries()){
  const id=`00000000-0000-4000-8000-${String(n+1).padStart(12,'0')}`,controller=new AbortController();
  const query=vi.fn(async(sql:string)=>{if(!sql.startsWith('update public.interpretation_operations set status='))throw Error('Guard fixture unavailable');return {rows:[],rowCount:1};});
  const interpret=vi.fn(async()=>{await vi.advanceTimersByTimeAsync(10+n);return result;});
  const service=createInterpretationOperations({transaction:(fn=>fn({query} as never)) as Transaction,interpret,policy:()=>true});
  const admit=vi.spyOn(service,'admit').mockResolvedValue({text:'PRIVATE_SYNTHETIC_EXERCISE_BODY'});
  const disclose=vi.spyOn(service,'disclose').mockResolvedValue();
  if(scenario==='processing_failure')interpret.mockRejectedValue(new InterpretationError('UNAVAILABLE',{reason:'connection'}));
  if(scenario==='admission_refused')admit.mockRejectedValue(new FlowError(403,'PRIVATE_REFUSAL'));
  if(scenario==='cancelled_before')controller.abort();
  if(scenario==='cancelled_during')interpret.mockImplementation(async()=>{controller.abort();return result;});
  if(scenario==='revoked_at_disclosure')disclose.mockRejectedValue(new FlowError(403,'PRIVATE_REVOCATION'));
  if(scenario==='completion_record_failure')query.mockRejectedValueOnce(Error('PRIVATE_DATABASE_FAILURE'));
  if(scenario==='guard_abort')interpret.mockImplementation(async()=>{await vi.advanceTimersByTimeAsync(2000);return result;});
  let returned=false;try{expect(await service.run('11111111-1111-4111-8111-111111111111',id,'a'.repeat(64),controller.signal)).toBe(result);returned=true;}catch(error){expect(error).toBeInstanceOf(FlowError);}
  expect(receipts).toHaveLength(n+1);expect(interpret.mock.calls.length).toBeLessThanOrEqual(1);expect(vi.getTimerCount()).toBe(0);
  scenarios.push({scenario,attemptId:receipts[n].attemptId,returned,interpreterCalls:interpret.mock.calls.length});
 }
 expect(receipts.map(r=>r.outcome)).toEqual(['completed','technical_failure','authorization_refused','cancelled','cancelled','authorization_refused','technical_failure','interrupted']);
 expect(JSON.stringify(receipts)).not.toMatch(/PRIVATE_|11111111|digest|authorized_payload|generationId/);
 // A separate real-clock probe measures only this local mocked orchestration,
 // never mixing controlled fixture durations with observed inference latency.
 vi.useRealTimers();
 const probeQuery=vi.fn(async()=>({rows:[],rowCount:1}));
 const probeInterpret=vi.fn(async()=>result);
 const probe=createInterpretationOperations({transaction:(fn=>fn({query:probeQuery} as never)) as Transaction,interpret:probeInterpret,policy:()=>true});
 vi.spyOn(probe,'admit').mockResolvedValue({text:'PRIVATE_SYNTHETIC_REAL_CLOCK'});
 vi.spyOn(probe,'disclose').mockResolvedValue();
 const probeStarted=performance.now();
 expect(await probe.run('11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000009','a'.repeat(64))).toBe(result);
 const probeWallMs=performance.now()-probeStarted,probeReceipt=receipts.pop();
 expect(probeWallMs).toBeGreaterThanOrEqual(0);expect(probeReceipt?.outcome).toBe('completed');expect(probeInterpret).toHaveBeenCalledOnce();
 const output={scope:'real run implementation; admission/disclosure/SQL and Gateway simulated; durations controlled by fake monotonic clock',scenarios,receipts,realClockProbe:{scope:'local mocked orchestration only; no simulated wait, external inference or CPU attribution',observedWallMs:probeWallMs,receipt:probeReceipt}};
 if(process.env.DIGITAP_ENG11_EVIDENCE==='1'){
  await writeFile('operations/eng-11/exercise.json',JSON.stringify(output,null,2)+'\n');
  expect(JSON.parse(await readFile('operations/eng-11/exercise.json','utf8'))).toEqual(output);
 }
});
