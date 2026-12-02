// SPDX-License-Identifier: AGPL-3.0-only
// Project-scoped Codex metadata -> existing SitRep. Never persists raw prompts/tools.
import {createReadStream} from 'node:fs';
import {readFile,writeFile,open} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {resolve,dirname,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {summarizeHumanEvents} from './sitrep-human-events.mjs';

const fields={input:'input_tokens',cache:'cached_input_tokens',output:'output_tokens',reasoning:'reasoning_output_tokens',total:'total_tokens'};
const emptyTokens=()=>Object.fromEntries(Object.keys(fields).map(k=>[k,null]));
const number=n=>Number.isSafeInteger(n)&&n>=0;
const label=s=>typeof s==='string'&&/^[\w./:-]{1,160}$/.test(s)?s:null;
const timestamp=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?(?:Z|[+-]\d\d:\d\d)$/.test(s)&&Number.isFinite(Date.parse(s))?s:null;
const sum=(values)=>{const n=values.length&&values.every(number)?values.reduce((a,b)=>a+b,0):null;return number(n)?n:null;};
function tokens(rows){return Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,sum(rows.map(r=>r.usage[f]))]));}

function collector(spec){
 let meta=null,active=null,startedAt=null,lastAt=null,completed=false,model=null,effort=null,quota=null,duplicates=0,malformed=0,conflicts=0,invalid=0,snapshotsIgnored=0;
 const responses=new Map(),calls=new Map(),eventIds=new Set();
 const events={toolCalls:0,compactions:0,interruptions:0};
 function feed(line){
  let r;try{r=JSON.parse(line);}catch{malformed++;return;}
  if(!r||typeof r!=='object') {malformed++;return;}
  const p=r.payload??{};
  if(r.type==='session_meta'){
   if(resolve(p.cwd??'/')!==resolve(spec.repo))throw new Error('source project mismatch');
   if(meta&&meta.id!==p.id)throw new Error('source metadata conflict');
   meta={id:label(p.id),cliVersion:label(p.cli_version),provider:label(p.model_provider)};return;
  }
  if(!meta)throw new Error('source session metadata required');
  if(r.type==='event_msg'&&p.type==='task_started')active=p.turn_id??p.turn_attribution?.turn_id;
  if(r.type==='turn_context'){
   active=p.turn_id;
   if(active===spec.turn){
    if(p.cwd&&resolve(p.cwd)!==resolve(spec.repo))throw new Error('turn project mismatch');
    model=label(p.model);effort=label(p.effort??p.reasoning_effort);
   }
  }
  const turn=p.turn_id??p.turn_attribution?.turn_id??active;
  if(turn!==spec.turn)return;
  if(timestamp(r.timestamp))lastAt=timestamp(r.timestamp);
  if(r.type==='event_msg'&&p.type==='task_started')startedAt=timestamp(r.timestamp);
  if(r.type==='event_msg'&&p.type==='task_complete')completed=true;
  if(r.type==='token_usage_record'){
   if(p.thread_id!==meta.id||!label(p.response_id)){invalid++;return;}
   const u=p.usage??{};const clean=Object.fromEntries(Object.values(fields).map(k=>[k,u[k]??null]));
   if(Object.values(clean).some(v=>v!==null&&!number(v))||
     (number(clean.cached_input_tokens)&&number(clean.input_tokens)&&clean.cached_input_tokens>clean.input_tokens)||
     (number(clean.reasoning_output_tokens)&&number(clean.output_tokens)&&clean.reasoning_output_tokens>clean.output_tokens)) {invalid++;return;}
   const record={usage:clean,model,effort};
   if(responses.has(p.response_id)){
    // Model labels may be absent on replay: identity conflicts concern actual usage.
    if(JSON.stringify(responses.get(p.response_id).usage)!==JSON.stringify(clean))conflicts++;
    else duplicates++;
   }else responses.set(p.response_id,record);
  }
  if(r.type==='response_item'&&['function_call','custom_tool_call'].includes(p.type)&&label(p.call_id)){
   calls.set(p.call_id,label(p.name)??'unavailable');
  }
  if(r.type==='event_msg'&&p.type==='token_count'){
   snapshotsIgnored++;
   if(p.rate_limits){
    const q={scope:'account_subscription_snapshot_not_mission_cost',timestamp:timestamp(r.timestamp)};
    for(const k of ['primary','secondary']){
     const v=p.rate_limits[k];
     q[k]=v?{used_percent:typeof v.used_percent==='number'&&v.used_percent>=0&&v.used_percent<=100?v.used_percent:null,window_minutes:number(v.window_minutes)?v.window_minutes:null,resets_at:number(v.resets_at)?v.resets_at:null}:null;
    }
    quota=q;
   }
  }
  const kind=r.type==='compacted'?'compactions':r.type==='event_msg'&&p.type==='turn_aborted'?'interruptions':null;
  if(kind){
   const key=String(r.ordinal??`${r.timestamp}:${kind}`);
   if(!eventIds.has(key)){eventIds.add(key);events[kind]++;}
  }
 }
 function finish(){
  if(!meta)throw new Error('source session metadata required');
  const rows=[...responses.values()];
  const overflow=Object.values(fields).some(f=>rows.length>0&&rows.every(r=>number(r.usage[f]))&&sum(rows.map(r=>r.usage[f]))===null);
  const bad=conflicts+invalid>0||overflow;
  const groups=new Map();
  for(const r of rows){const k=JSON.stringify([r.model,r.effort]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
  const elapsed=startedAt&&lastAt?(Date.parse(lastAt)-Date.parse(startedAt))/1000:null;
  return {agent:spec.agent,session:meta.id,turn:spec.turn,cliVersion:meta.cliVersion,provider:meta.provider,status:bad||malformed?'PARTIAL':'OBSERVED',tokens:bad?emptyTokens():tokens(rows),usageResponses:bad||!rows.length?null:rows.length,duplicates,invalidRecords:invalid,conflicts,malformedLines:malformed,cumulativeSnapshotsIgnored:snapshotsIgnored,byModel:[...groups.values()].map(g=>({model:g[0].model,reasoningEffort:g[0].effort,responses:g.length,tokens:bad?emptyTokens():tokens(g)})),events:{...events,toolCalls:calls.size},tools:[...new Set(calls.values())].sort(),quota,window:{startedAt,asOf:lastAt,elapsedSeconds:elapsed!==null&&elapsed>=0?elapsed:null,completed},coverage:'Observed source snapshot only; no inference of missing calls, hidden approvals, retries or billed charges.'};
 }
 return {feed,finish};
}
export function collectSource(lines,spec){const c=collector(spec);for(const line of lines)c.feed(line);return c.finish();}
export function aggregate(mission,agents){
 const ids=new Set();for(const a of agents){const id=JSON.stringify([a.session,a.turn]);if(ids.has(id))throw new Error('duplicate session/turn');ids.add(id);}
 const totals=Object.fromEntries(Object.keys(fields).map(k=>[k,sum(agents.map(a=>a.tokens[k]))]));
 const overflow=Object.keys(fields).some(k=>agents.length>0&&agents.every(a=>number(a.tokens[k]))&&totals[k]===null);
 return {version:1,mission,status:overflow||agents.some(a=>a.status==='PARTIAL')?'PARTIAL':'OBSERVED',agents,tokens:totals,usageResponses:sum(agents.map(a=>a.usageResponses)),money:{actual:null,estimated:null,currency:'USD',method:'No billing source or defensible subscription allocation; API pricing not substituted.'},human:{approvals:null,decisions:null,manualOperations:null,seconds:null},efficiency:{failures:null,retries:null,rework:null},definitions:{tokens:{unit:'tokens',kind:'observed',origin:'Codex token_usage_record.payload.usage',method:'Deduplicate response_id within session/turn; sum usage deltas only, not cumulative snapshots. Cache is subset of input; reasoning subset of output; provider total authoritative.',confidence:'Source-reported, not independently billed.'},usageResponses:{unit:'unique response usage records',kind:'derived',origin:'response_id',method:'Not a guarantee of exact backend API calls.'},events:{unit:'recorded events',kind:'derived',origin:'Selected-turn response_item call_id and compacted/turn_aborted',method:'Top-level transport calls only; nested executions, failures and approvals not inferred.'},window:{unit:'seconds',kind:'derived',origin:'task_started and last observed timestamp',method:'Wall span, not CPU or human effort; incomplete live window flagged.'},quota:{unit:'percent',kind:'observed',origin:'token_count.rate_limits',method:'Latest account snapshot per source; never sum or convert to money.'},unknown:{kind:'unavailable',method:'null is not zero; no records means unknown consumption.'}}};
}
export function upsertSitrep(data,report,path){
 const next=structuredClone(data);next.engineering_observability??={version:1,missions:[]};
 const entry={mission:report.mission,record:path,tokens:report.tokens,cost_usd:report.money.actual,cost_estimated_usd:report.money.estimated};
 const i=next.engineering_observability.missions.findIndex(x=>x.mission===report.mission);
 if(i<0)next.engineering_observability.missions.push(entry);else next.engineering_observability.missions[i]=entry;
 return next; // Historical sessions/rollups remain unchanged, including unknown totals.
}
async function collectFile(source,repo){
 const c=collector({...source,repo});const path=resolve(source.path);
 // Explicit source files only, no directory scanning, auth access or implicit discovery.
 if(source.offset){
  const handle=await open(path,'r');try{const b=Buffer.alloc(1);await handle.read(b,0,1,source.offset-1);if(b[0]!==10)throw new Error('offset must start at a JSONL record');}finally{await handle.close();}
  const first=createInterface({input:createReadStream(path),crlfDelay:Infinity});for await(const line of first){c.feed(line);break;}first.close();
 }
 const stream=createReadStream(path,{start:source.offset??0});const lines=createInterface({input:stream,crlfDelay:Infinity});
 for await(const line of lines)c.feed(line);
 const result=c.finish();result.source={basename:path.split(sep).at(-1),offset:source.offset??0};return result;
}
function projectOutput(repo,path){const p=resolve(repo,path),rel=relative(repo,p);if(rel.startsWith('..'+sep)||rel==='..'||!rel)throw new Error('output must be inside project');return p;}
async function main(){
 const args=process.argv.slice(2);const flag=k=>{const i=args.indexOf(k);return i<0?null:args[i+1];};
 if(!flag('--spec')||!flag('--output'))throw new Error('Usage: node scripts/sitrep-observability.mjs --spec LOCAL.json --output sitrep/history/sessions/MISSION-metrics.json [--sitrep sitrep/.sitrep-data.json]');
 const spec=JSON.parse(await readFile(flag('--spec'),'utf8'));const repo=resolve(spec.repo);
 const report=aggregate(spec.mission,await Promise.all(spec.sources.map(s=>collectFile(s,repo))));
 if(flag('--human-events')) report.human.interventions=summarizeHumanEvents(JSON.parse(await readFile(flag('--human-events'),'utf8')),spec.mission);
 report.checkpointStart=spec.checkpointStart??null;report.checkpointFinal=spec.checkpointFinal??null;
 report.collectorSha256=createHash('sha256').update(await readFile(fileURLToPath(import.meta.url))).digest('hex');
 const output=projectOutput(repo,flag('--output'));await writeFile(output,JSON.stringify(report,null,2)+'\n');
 if(flag('--sitrep')){
  const path=projectOutput(repo,flag('--sitrep'));const old=JSON.parse(await readFile(path,'utf8'));
  await writeFile(path,JSON.stringify(upsertSitrep(old,report,relative(dirname(path),output)),null,2)+'\n');
 }
 console.log(JSON.stringify({mission:report.mission,sources:report.agents.length,output:relative(repo,output),tokens:report.tokens,actualCost:report.money.actual}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1;});
