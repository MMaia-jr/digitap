import test from 'node:test';
import assert from 'node:assert/strict';
import {parseControl,runBounded} from '../operations/connect-01/ale-001/controller.mjs';
import {invokeLocalOllama} from '../operations/connect-01/ale-001/ale-core.mjs';
test('bounded CLI never defaults to unattended model mode or arbitrary paths',()=>{
 assert.equal(parseControl(['status']).action,'status');
 for(const args of [['run'],['run','--mode','model'],['run','--mode','deterministic','--cycles','999'],['run','--mode','model','--model','x','--session','alternate'],['run','--mode','deterministic','--session','../private'],['run','--mode','deterministic','--seconds','99999']])assert.throws(()=>parseControl(args));
 const c=parseControl(['run','--mode','deterministic','--cycles','2','--seconds','30']);assert.equal(c.cycles,2);
});
test('recurrence waits, exits on pause and never exceeds one model attempt per invocation',async()=>{
 let calls=0,sleeps=0;const result=await runBounded({cycles:3,seconds:30,mode:'model'},async()=>{calls++;return {outcome:'ANSWER_PROPOSED'};},{sleep:async()=>{sleeps++;},now:()=>0});assert.equal(calls,1);assert.equal(result.length,1);assert.equal(sleeps,0);
 calls=0;await runBounded({cycles:3,seconds:30,mode:'deterministic'},async()=>{calls++;return {outcome:'PAUSED'};},{sleep:async()=>{},now:()=>0});assert.equal(calls,1);
});
test('external resource cancellation reaches existing Ollama HTTP request',async()=>{
 const abort=new AbortController();abort.abort();let signal;
 await assert.rejects(invokeLocalOllama({model:'qwen3:0.6b',prompt:'synthetic',signal:abort.signal,fetchImpl:async(url,options)=>{signal=options.signal;throw Error('cancelled');}}));assert.equal(signal.aborted,true);
});
test('an admitted request cancelled for resources still consumes the one-inference budget',async()=>{
 let calls=0;await runBounded({cycles:3,seconds:600,mode:'model'},async()=>{calls++;return {outcome:'BLOCKED_RESOURCES',inferenceRequested:true};},{sleep:async()=>{},now:()=>0});assert.equal(calls,1);
});
test('monitor cancels own HTTP on pressure without stopping Ollama or other processes',async()=>{
 const {monitoredInvoke}=await import('../operations/connect-01/ale-001/controller.mjs');let cancelled=false;
 await assert.rejects(monitoredInvoke({read:()=>({paused:false})},{model:'qwen3:0.6b',prompt:'public'},undefined,{
  sample:async()=>({freePercent:20,swapMiB:100}),
  invoke:async({signal})=>new Promise((resolve,reject)=>{signal.addEventListener('abort',()=>{cancelled=true;reject(Error('cancelled'));},{once:true});})
 }),/BLOCKED_RESOURCES/);assert.equal(cancelled,true);
});
test('shutdown interrupts waiting backoff without waiting for the whole delay',async()=>{
 const abort=new AbortController();const at=Date.now();setTimeout(()=>abort.abort(),25);
 await runBounded({cycles:2,seconds:60,mode:'deterministic'},async()=>({outcome:'BACKOFF',nextAt:Date.now()+30000}),{signal:abort.signal});assert.ok(Date.now()-at<1000);
});
test('backoff receives cancellation signal',async()=>{
 const abort=new AbortController();await runBounded({cycles:2,seconds:60,mode:'deterministic'},async()=>({outcome:'BACKOFF',nextAt:Date.now()+30000}),{signal:abort.signal,sleep:async(ms,options)=>{assert.equal(options?.signal,abort.signal);abort.abort();}});
});
test('future foreground recurrence supports explicit bounded sequential inference budget',async()=>{
 let calls=0;const options={cycles:4,seconds:60,mode:'model',maxInferences:2};await runBounded(options,async()=>{calls++;return {outcome:'ANSWER_PROPOSED',inferenceRequested:true};},{sleep:async()=>{},now:()=>0});assert.equal(calls,2);
 const parsed=parseControl(['run','--mode','model','--model','qwen3:0.6b','--cycles','2','--max-inferences','2']);assert.equal(parsed.maxInferences,2);
 assert.throws(()=>parseControl(['run','--mode','model','--model','x','--max-inferences','999']));
});
