import test from 'node:test';
import assert from 'node:assert/strict';
import {collectSource, aggregate, upsertSitrep} from '../../scripts/sitrep-observability.mjs';
const repo='/synthetic/digitap';
const meta={type:'session_meta',payload:{id:'s1',cwd:repo,cli_version:'synthetic',model_provider:'openai'}};
const start={timestamp:'2026-11-30T16:00:00Z',type:'event_msg',payload:{type:'task_started',turn_id:'t1'}};
const context={type:'turn_context',payload:{turn_id:'t1',cwd:repo,model:'synthetic-model',effort:'medium'}};
const usage=(id='r1',usage={input_tokens:100,cached_input_tokens:80,output_tokens:20,reasoning_output_tokens:10,total_tokens:120})=>({timestamp:'2026-11-30T16:00:10Z',type:'token_usage_record',payload:{thread_id:'s1',turn_id:'t1',response_id:id,usage}});
const spec={agent:'/root',turn:'t1',repo};
const collect=(rows)=>collectSource(rows.map(r=>typeof r==='string'?r:JSON.stringify(r)),spec);
test('missing telemetry stays null, including money and human time',()=>{
 const a=collect([meta,start,context]); assert.equal(a.tokens.total,null); assert.equal(a.tokens.input,null); assert.equal(a.usageResponses,null);
 assert.equal(aggregate('ENG-03',[a]).money.actual,null);
});
test('provider totals include cache/reasoning; never add subsets again',()=>{
 const a=collect([meta,start,context,usage()]);assert.deepEqual(a.tokens,{input:100,cache:80,output:20,reasoning:10,total:120});
});
test('replayed records and cumulative snapshots do not multiply usage',()=>{
 const snapshot={type:'event_msg',payload:{type:'token_count',info:{total_token_usage:{input_tokens:999999,total_tokens:999999}}}};
 const a=collect([meta,start,context,usage(),usage(),snapshot,snapshot]);assert.equal(a.tokens.total,120);assert.equal(a.usageResponses,1);assert.equal(a.duplicates,1);
});
test('conflicting response duplicates fail closed',()=>{
 const a=collect([meta,start,usage(),usage('r1',{input_tokens:10,total_tokens:10})]);assert.equal(a.tokens.total,null);assert.equal(a.status,'PARTIAL');
});
test('different session/project is rejected; no broad collection',()=>{
 assert.throws(()=>collect([{...meta,payload:{...meta.payload,cwd:'/another/project'}},start,usage()]),/project/);
 assert.throws(()=>collect([start,usage()]),/metadata/);
});
test('other turns excluded and model changes attributed per response',()=>{
 const a=collect([meta,start,context,{...usage(),payload:{...usage().payload,turn_id:'other'}},usage(),{...context,payload:{...context.payload,model:'model2'}},usage('r2')]);
 assert.equal(a.tokens.total,240);assert.equal(a.byModel.length,2);
});
test('malformed tail/incomplete metrics do not become zero or full coverage',()=>{
 const a=collect([meta,start,context,usage('r1',{input_tokens:100}),'{incomplete']);assert.equal(a.tokens.total,null);assert.equal(a.tokens.input,100);assert.equal(a.status,'PARTIAL');
});
test('invalid units/subset counters fail closed',()=>{
 for(const u of [{input_tokens:'100',total_tokens:120},{input_tokens:1,cached_input_tokens:3},{output_tokens:2,reasoning_output_tokens:5}]){
  const a=collect([meta,start,usage('r1',u)]);assert.equal(a.tokens.total,null);assert.equal(a.status,'PARTIAL');
 }
});
test('tool counts deduplicate call IDs; content and arguments never exported',()=>{
 const call={type:'response_item',payload:{type:'function_call',name:'exec_command',call_id:'c1',arguments:'PRIVATE_SECRET'}};
 const a=collect([meta,start,context,usage(),call,call,{type:'compacted',payload:{message:'PRIVATE_SECRET'}}]);
 assert.equal(a.events.toolCalls,1);assert.equal(a.events.compactions,1);assert.ok(!JSON.stringify(a).includes('PRIVATE_SECRET'));
});
test('quota is account snapshot, not tokens, money or summed events',()=>{
 const e={type:'event_msg',payload:{type:'token_count',rate_limits:{primary:{used_percent:12,window_minutes:300},credits:{balance:'PRIVATE_SECRET'}}}};
 const a=collect([meta,start,context,usage(),e,e]);assert.equal(a.quota.primary.used_percent,12);assert.ok(!JSON.stringify(a).includes('PRIVATE_SECRET'));assert.equal(a.tokens.total,120);
});
test('same session/turn from two agents cannot be counted twice',()=>{
 const a=collect([meta,start,context,usage()]);assert.throws(()=>aggregate('ENG-03',[a,{...a,agent:'/duplicate'}]),/duplicate/);
});
test('SitRep integration is idempotent, preserves legacy and nulls',()=>{
 const old={sessions:[{number:1,tokens:{total:0}}],totals:{tokens:null}};
 const r=aggregate('ENG-03',[collect([meta,start,context,usage()])]);
 const one=upsertSitrep(old,r,'history/sessions/eng-03-metrics.json');
 assert.deepEqual(upsertSitrep(one,r,'history/sessions/eng-03-metrics.json'),one);
 assert.deepEqual(one.sessions,old.sessions);assert.equal(one.totals.tokens,null);assert.equal(one.engineering_observability.missions.length,1);
});
test('interrupted session reports interruption; absence of billed cost remains unknown',()=>{
 const a=collect([meta,start,context,usage(),{type:'event_msg',payload:{type:'turn_aborted'}}]);assert.equal(a.events.interruptions,1);assert.equal(aggregate('ENG-03',[a]).money.estimated,null);
});
test('timestamp objects cannot export nested private content',()=>{
 const privateTimestamp={prompt:'SYNTHETIC_PRIVATE_MARKER'};
 const a=collect([meta,{...start,timestamp:privateTimestamp},context,usage(),{timestamp:privateTimestamp,type:'event_msg',payload:{type:'token_count',rate_limits:{primary:{used_percent:12,window_minutes:300}}}}]);
 assert.equal(a.window.startedAt,null);assert.equal(a.quota.timestamp,null);assert.ok(!JSON.stringify(a).includes('SYNTHETIC_PRIVATE_MARKER'));
});
test('token sums cannot overflow precision within or across sources',()=>{
 const huge={input_tokens:Number.MAX_SAFE_INTEGER,total_tokens:Number.MAX_SAFE_INTEGER};
 const a=collect([meta,start,context,usage('r1',huge),usage('r2',huge)]);
 assert.equal(a.tokens.total,null);assert.equal(a.status,'PARTIAL');
 const b=collect([meta,start,context,usage('r1',huge)]);
 const report=aggregate('ENG-03',[b,{...b,session:'s2'}]);assert.equal(report.tokens.total,null);assert.equal(report.status,'PARTIAL');
});
