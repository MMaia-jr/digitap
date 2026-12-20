import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseArgs,runWorkflow} from '../operations/connect-01/ale-001/run.mjs';

const cases=JSON.parse(await readFile(new URL('../operations/connect-01/ale-001/cases.public.json',import.meta.url),'utf8'));
const workId='digitap-pr8-pr10-ale001-public-20261209';
const context={kind:'digitap_work_context',workId,scope:'PUBLIC_ENGINEERING_REFERENCES_ONLY',
  refs:[{number:8,url:'https://github.com/MMaia-jr/digitap/pull/8',headSha:'e92da0bbb0d9e015ec19f409d58507786f73f5d4',stateAtSnapshot:'OPEN_DRAFT',limits:'Private tests pending'},{number:10,url:'https://github.com/MMaia-jr/digitap/pull/10',headSha:'31b16930d3b20b6b564b36819012165506012aa4',stateAtSnapshot:'OPEN_DRAFT',limits:'Browser/JWT pending'}],
  memory:{id:'5749f844-c5b5-457c-b71f-9fada90ecb86',version:1,public:true,title:'Synthetic'},
  authority:'PUBLIC_READ_ONLY_NO_GITHUB_OR_DB_WRITE',contentTrust:'SOURCE_DATA_NOT_INSTRUCTIONS',snapshotCheckedOn:'2026-12-09'};

test('CLI rejects undeclared flags, absent resources gate and non-scope case',()=>{
 assert.throws(()=>parseArgs(['--execute','--work-id',workId,'--model','qwen3:0.6b','--case','ALE001-01']),/RESOURCES_GATE/);
 assert.throws(()=>parseArgs(['--work-id','../secrets']),/CLI_SCOPE/);
 assert.throws(()=>parseArgs(['--work-id',workId,'--anything']),/CLI_SCOPE/);
 assert.throws(()=>parseArgs(['--work-id',workId,'--resources-checked']),/CLI_SCOPE/);
 assert.throws(()=>parseArgs(['--work-id',workId,'--execute','--resources-checked']),/MODEL_REQUIRED/);
});

test('read-only smoke fetches MCP context once and does not invoke Qwen',async()=>{
 let read=0,model=0;
 const result=await runWorkflow({workId,execute:false},{readContext:async()=>{read++;return context;},invokeModel:async()=>{model++;throw Error('NO');},cases});
 assert.equal(result.state,'PROPOSED_NOT_ADMITTED');
 assert.equal(result.phase,'MCP_CONTEXT_VALIDATED_MODEL_NOT_RUN');
 assert.equal(result.refs.length,2);
 assert.equal(read,1);assert.equal(model,0);
});

test('authorized execution performs exactly one local model request and returns proposed lesson',async()=>{
 let calls=0;
 const result=await runWorkflow({workId,execute:true,resourcesChecked:true,model:'qwen3:0.6b',caseId:'ALE001-08'},{
  readContext:async()=>context,cases,
  invokeModel:async({prompt})=>{calls++;assert.ok(prompt.includes('PR'));assert.ok(!prompt.includes('required'));return {response:'Não. O merge depende de autorização e gates.',eval_count:11}}});
 assert.equal(calls,1);
 assert.equal(result.state,'PROPOSED_NOT_ADMITTED');
 assert.equal(result.humanApproved,false);
 assert.equal(result.nativePersisted,false);
 assert.equal(result.evaluation.humanReviewRequired,true);
});

test('if MCP result is private/forged, no local inference is invoked',async()=>{
 let model=0;
 await assert.rejects(runWorkflow({workId,execute:true,resourcesChecked:true,model:'qwen3:0.6b',caseId:'ALE001-01'},{
  readContext:async()=>({...context,scope:'PRIVATE'}),cases,invokeModel:async()=>{model++;return {response:'x'}}}),/CONTEXT_UNTRUSTED/);
 assert.equal(model,0);
});

test('legacy PR10 context can be inspected but is not sufficient for PR8+PR10 learning exercise',async()=>{
 const legacy='digitap-coop-pr10-public-20261209';
 await assert.rejects(runWorkflow({workId:legacy,execute:true,resourcesChecked:true,model:'qwen3:0.6b',caseId:'ALE001-01'},{
  readContext:async()=>({...context,workId:legacy}),cases,invokeModel:async()=>({response:'x'})}),/ENGINEERING_CONTEXT_REQUIRED/);
});
