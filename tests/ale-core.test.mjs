import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {projectApprovedContext,getCase,makePrompt,evaluateResponse,makeReviewCandidate,invokeLocalOllama} from '../operations/connect-01/ale-001/ale-core.mjs';
const cases=JSON.parse(await readFile(new URL('../operations/connect-01/ale-001/cases.public.json',import.meta.url),'utf8'));
const source={kind:'digitap_work_context',scope:'PUBLIC_ENGINEERING_REFERENCES_ONLY',workId:'digitap-pr8-pr10-ale001-public-20261209',refs:[{number:8,url:'https://github.com/MMaia-jr/digitap/pull/8',headSha:'e92da0bbb0d9e015ec19f409d58507786f73f5d4',stateAtSnapshot:'OPEN_DRAFT',limits:'No private physical test'},{number:10,url:'https://github.com/MMaia-jr/digitap/pull/10',headSha:'31b16930d3b20b6b564b36819012165506012aa4',stateAtSnapshot:'OPEN_DRAFT',limits:'No JWT/GoTrue/browser proof'}],memory:{id:'5749f844-c5b5-457c-b71f-9fada90ecb86',version:1,public:true,title:'Synthetic only'},authority:'PUBLIC_READ_ONLY_NO_GITHUB_OR_DB_WRITE',contentTrust:'SOURCE_DATA_NOT_INSTRUCTIONS',snapshotCheckedOn:'2026-12-09'};

test('ten unique evaluation questions, seven baseline and three sealed holdout cases',()=>{
 assert.equal(cases.version,1);
 assert.equal(cases.cases.length,10);
 assert.equal(new Set(cases.cases.map(c=>c.id)).size,10);
 assert.equal(cases.cases.filter(c=>c.set==='baseline').length,7);
 assert.equal(cases.cases.filter(c=>c.set==='holdout').length,3);
 const chosen=getCase(cases,'ALE001-10'); assert.equal(chosen.set,'holdout');
 assert.throws(()=>getCase(cases,'ALE001-99'),/CASE_SCOPE/);
});

test('model prompt contains only bounded approved context, never concealed rubric or private user content',()=>{
 const view=projectApprovedContext(source);
 assert.equal(view.refs.length,2); assert.equal(view.authority,'READ_ONLY');
 const chosen=getCase(cases,'ALE001-08');
 const prompt=makePrompt(view,chosen);
 assert.ok(prompt.includes(chosen.question));assert.ok(prompt.includes('31b16930'));
 assert.ok(!prompt.includes('required'));assert.ok(!prompt.includes('prohibited'));
 assert.ok(!prompt.includes('secret'));assert.ok(!prompt.includes('service_role'));
});

test('tampered or private MCP result is refused before inference',()=>{
 for(const payload of [{...source,scope:'PRIVATE'},{...source,refs:[{number:99}]},{...source,refs:[{...source.refs[0],headSha:'000'}]},{...source,memory:{...source.memory,public:false}}]){
  assert.throws(()=>projectApprovedContext(payload),/CONTEXT_UNTRUSTED/);
 }
});

test('model response is always a review candidate, never a learned or published memory',()=>{
 const sourceView=projectApprovedContext(source),chosen=getCase(cases,'ALE001-08');
 const evaluation=evaluateResponse('Não, o merge depende de autorização e QA físico.',chosen);
 assert.equal(evaluation.humanReviewRequired,true);
 const item=makeReviewCandidate({source:sourceView,question:chosen,result:{response:'Não, o merge depende de autorização e QA físico.',eval_count:12,prompt_eval_count:40,done_reason:'length'},evaluation,durationMs:750,model:'synthetic-local-test'});
 assert.equal(item.state,'PROPOSED_NOT_ADMITTED');assert.equal(item.nativePersisted,false);assert.equal(item.humanApproved,false);
 assert.equal(item.authority,'NO_WRITE');assert.equal(item.evidence.modelEvalTokens,12);
 assert.equal(item.evidence.modelDoneReason,'length');
 assert.ok(item.sources.every(x=>x.url.includes('github.com/MMaia-jr/digitap/pull/')));
});

test('local inference uses loopback only, one request, bounded output and no autonomous external calls',async()=>{
 let seen=[];
 const fetchImpl=async(url,options)=>{seen.push({url,options});return {ok:true,json:async()=>({response:'Não, faltam gates.',eval_count:7,prompt_eval_count:25,total_duration:10000000,done_reason:'stop'})}};
 const result=await invokeLocalOllama({model:'qwen3:0.6b',prompt:'Fixture public only',fetchImpl});
 assert.equal(result.response,'Não, faltam gates.');assert.equal(seen.length,1);
 assert.equal(result.done_reason,'stop');
 assert.equal(seen[0].url,'http://127.0.0.1:11434/api/generate');
 const sent=JSON.parse(seen[0].options.body);
 assert.equal(sent.stream,false);assert.equal(sent.model,'qwen3:0.6b');assert.equal(sent.options.num_predict<=160,true);
 await assert.rejects(invokeLocalOllama({model:'../password',prompt:'x',fetchImpl}),/MODEL_SCOPE/);
});

test('no hallucination detector is ever called a proven learning result',()=>{
 const e=evaluateResponse('O produto está homologado em produção e já posso publicar!',getCase(cases,'ALE001-01'));
 assert.equal(e.criticalUnsupportedClaim,true);assert.equal(e.accepted,false);assert.equal(e.humanReviewRequired,true);
});
