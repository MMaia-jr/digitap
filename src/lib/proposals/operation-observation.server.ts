import 'server-only';
import {randomUUID} from 'node:crypto';
import {FlowError} from '../auth/flow.server';
import {InterpretationError,type InterpretationCode} from './diagnostics.server';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type Phase='admission'|'processing'|'completion_record'|'disclosure';
type Outcome='completed'|'authorization_refused'|'rejected'|'cancelled'|'interrupted'|'technical_failure'|'unclassified_failure';
type FailureCategory=Phase|'authorization'|'authorization_state'|'invalid_request'|'budget'|'cancelled'|'guard_abort';
export type InterpretationRunReceipt={
 schemaVersion:1;category:'proposal_interpretation';attemptId:string|null;operationId:string|null;productCommit:string|null;
 phase:Phase;outcome:Outcome;failureCategory:FailureCategory|null;status:number|null;durationMs:number|null;
 interpreterCalls:0|1;abortSource:'none'|'request_signal'|'guard';processingCode:InterpretationCode|null;disclosureAuthorized:boolean;
 model:null;inputTokens:null;cachedInputTokens:null;outputTokens:null;reasoningTokens:null;costUSD:null;providerAttempts:null;humanAcceptance:null;
};
// Runtime observations only. Never reads an actor, payload, response, digest or database.
// One terminal receipt per run attempt; not a persisted audit record or provider bill.
export function observeInterpretationRun(operationId:string,signal?:AbortSignal){
 let started:number|null=null,attemptId:string|null=null;
 try{started=performance.now();}catch{/* Unknown duration does not gate execution. */}
 try{attemptId=randomUUID();}catch{/* Missing correlation remains unknown. */}
 let status:number|null=null,category:FailureCategory|null=null,outcome:Outcome='technical_failure';
 let firstAbortSource:'guard'|'request_signal'|null=null;
 const observation={
  phase:'admission' as Phase,interpreterCalls:0 as 0|1,processingCode:null as InterpretationCode|null,
  guardAbort(){firstAbortSource??=signal?.aborted?'request_signal':'guard';},
  processingFailure(error:unknown){
   try{
    if(error instanceof InterpretationError){
     const code:unknown=Object.getOwnPropertyDescriptor(error,'code')?.value;
     const codes:readonly InterpretationCode[]=['INPUT','CONFIGURATION','OUTPUT','CANCELLED','BUDGET','UNAVAILABLE'];
     observation.processingCode=codes.find(allowed=>allowed===code)??null;
    }
   }catch{/* Do not execute diagnostic getters or affect the error translator. */}
  },
  completed(){outcome='completed';},
  failed(error:unknown){
   try{
   const suppliedStatus:unknown=error instanceof FlowError?Object.getOwnPropertyDescriptor(error,'status')?.value:null;
   status=typeof suppliedStatus==='number'&&[401,402,403,404,409,422,429,499,500,503].includes(suppliedStatus)?suppliedStatus:null;
   if((observation.phase==='admission'||observation.phase==='disclosure')&&[401,403,409].includes(status??0)){
    outcome='authorization_refused';category=status===409?'authorization_state':'authorization';
   }else if(status===404||status===422){outcome='rejected';category='invalid_request';}
   else if(status===499||observation.phase==='processing'&&observation.processingCode==='CANCELLED'){
    if(firstAbortSource==='guard'){outcome='interrupted';category='guard_abort';}
    else{outcome='cancelled';category='cancelled';}
   }
   else if((observation.phase==='admission'||observation.phase==='disclosure')&&status!==402){outcome='unclassified_failure';category=observation.phase;}
   else{outcome='technical_failure';category=status===402?'budget':observation.phase;}
   }catch{status=null;outcome=observation.phase==='admission'||observation.phase==='disclosure'?'unclassified_failure':'technical_failure';category=observation.phase;}
  },
  finish(){
   try{
    let elapsed:number|null=null;
    try{elapsed=started===null?null:performance.now()-started;}catch{/* Emit the remaining receipt with unknown duration. */}
    const version=process.env.VERCEL_GIT_COMMIT_SHA;
    const receipt:InterpretationRunReceipt={
     schemaVersion:1,category:'proposal_interpretation',attemptId,operationId:uuid.test(operationId)?operationId.toLowerCase():null,
     productCommit:version&&/^[a-f0-9]{40}$/i.test(version)?version.toLowerCase():null,
     phase:observation.phase,outcome,failureCategory:category,status,durationMs:elapsed!==null&&Number.isFinite(elapsed)&&elapsed>=0?Math.round(elapsed):null,
     interpreterCalls:observation.interpreterCalls,abortSource:firstAbortSource??(signal?.aborted?'request_signal':'none'),
     processingCode:observation.processingCode,disclosureAuthorized:outcome==='completed',
     model:null,inputTokens:null,cachedInputTokens:null,outputTokens:null,reasoningTokens:null,costUSD:null,providerAttempts:null,humanAcceptance:null,
    };
    const emitted:unknown=console.info('interpretation_run_finished',receipt);
    void Promise.resolve(emitted).catch(()=>{});
   }catch{/* No retry, fallback disclosure or repeat effect on telemetry failure. */}
  },
 };
 return observation;
}
