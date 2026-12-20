import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readEngineeringContext,ENGINEERING_WORK_ID} from '../operations/connect-01/mcp-02/engineering-context.mjs';
import {invokeLocalOllama} from '../operations/connect-01/ale-001/ale-core.mjs';
const native=JSON.parse(JSON.parse(readFileSync(new URL('../operations/connect-01/mcp-02/confined1-result.json',import.meta.url))).answer.content[0].text);
async function withNative(record,action){const before=globalThis.fetch;globalThis.fetch=async()=>({ok:true,json:async()=>({records:[record]})});try{return await action();}finally{globalThis.fetch=before;}}
test('new engineering context reuses exact native source/authorship/content validation',async()=>{
 await withNative(structuredClone(native.record),async()=>{
  const answer=await readEngineeringContext({workId:ENGINEERING_WORK_ID});
  assert.equal(answer.memory.sources[0].author,native.record.sources[0].author);
 });
 for(const change of ['title','text','limits','source','author']){
  const record=structuredClone(native.record);
  if(change==='source')record.sources[0].title='Unexpected source';
  else if(change==='author')record.sources[0].author='Unexpected author';
  else record[change]='Unexpected change';
  await withNative(record,async()=>assert.rejects(readEngineeringContext({workId:ENGINEERING_WORK_ID}),/ENGINEERING_NATIVE/));
 }
});
test('small local exercise uses bounded context, disables thinking and unloads after request',async()=>{
 let body;
 const result=await invokeLocalOllama({model:'qwen3:0.6b-q4_K_M',prompt:'Public source only',fetchImpl:async(_url,options)=>{
  body=JSON.parse(options.body);return {ok:true,json:async()=>({response:'Proposta',eval_count:8,prompt_eval_count:40,total_duration:200,load_duration:20,prompt_eval_duration:30,eval_duration:150})};
 }});
 assert.equal(body.think,false);assert.equal(body.keep_alive,0);assert.equal(body.options.num_ctx,1024);assert.ok(body.options.num_predict<=96);
 assert.equal(result.load_duration,20);assert.equal(result.prompt_eval_duration,30);assert.equal(result.eval_duration,150);
});
test('smoke CLI remains proposed and unadmitted even without an inference',async()=>{
 const {runWorkflow}=await import('../operations/connect-01/ale-001/run.mjs');
 const {readFileSync}=await import('node:fs');
 const cases=JSON.parse(readFileSync(new URL('../operations/connect-01/ale-001/cases.public.json',import.meta.url)));
 const ctx=await withNative(structuredClone(native.record),()=>readEngineeringContext({workId:ENGINEERING_WORK_ID}));
 const result=await runWorkflow({workId:ENGINEERING_WORK_ID,execute:false},{readContext:async()=>ctx,cases});
 assert.equal(result.state,'PROPOSED_NOT_ADMITTED');assert.equal(result.nativePersisted,false);assert.equal(result.humanApproved,false);assert.equal(result.modelInvocations,0);
});
