// Local report over the existing services/fixtures benchmark, not live telemetry.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {simulate} from '../eng-12/economics.mjs';

export function distribution(values){
 if(!Array.isArray(values)||values.some(x=>!Number.isFinite(x)||x<0))throw Error('INVALID_SAMPLE');
 const a=[...values].sort((x,y)=>x-y),n=a.length;
 return {n,medianMs:n?(a[(n-1)>>1]+a[n>>1])/2:null,p95Ms:n?a[Math.ceil(.95*n)-1]:null,minMs:n?a[0]:null,maxMs:n?a[n-1]:null};
}
const total=(rows,key)=>rows.length&&rows.every(r=>Number.isFinite(r[key]))?rows.reduce((sum,r)=>sum+r[key],0):null;
function stages(rows){
 return Object.fromEntries([...new Set(rows.map(r=>r.stage))].map(stage=>{
  const group=rows.filter(r=>r.stage===stage),rss=group.flatMap(r=>[r.rssBefore,r.rssAfter]).filter(x=>Number.isFinite(x)&&x>0);
  if(stage==='backend-total')return [stage,{latency:distribution(group.map(r=>r.ms)),queriesPerSample:[...new Set(group.map(r=>r.queries))],reads:null,writes:null,
   projectedResultBytes:null,cpuUserUs:null,cpuSystemUs:null,rssEndpointMaxBytes:null,observedHttpRequests:null,httpDecodedResponseBodyBytes:null,
   note:'Only elapsed time and derived query count measured here. Other zero cells in raw backend-total rows are structural placeholders, normalized to null.'}];
  return [stage,{latency:distribution(group.map(r=>r.ms)),queriesPerSample:[...new Set(group.map(r=>r.queries))],reads:total(group,'reads'),writes:total(group,'writes'),
   projectedResultBytes:[...new Set(group.map(r=>r.resultJsonBytes))],cpuUserUs:total(group,'cpuUserUs'),cpuSystemUs:total(group,'cpuSystemUs'),rssEndpointMaxBytes:rss.length?Math.max(...rss):null,
   observedHttpRequests:total(group,'http'),httpDecodedResponseBodyBytes:total(group,'httpResponseBodyBytes')}];
 }));
}
export function consolidateBenchmark(runs,browser){
 return {verdict:runs.every(r=>r.status==='PASS_LOCAL_BACKEND_AUTH_ONLY'&&r.cleanup?.status==='PASS')?(browser.status==='BLOCKED'?'PARTIAL_BROWSER_BLOCKED':'PARTIAL_BROWSER_NOT_MEASURED'):'FAIL_OR_INCOMPLETE_BACKEND',
  browser, browserHttpRequests:null,applicationHttpRequests:null,postgresWireBytes:null,applicationServerCpu:null,postgresCpu:null,
  cohorts:runs.map((r,index)=>({cohort:index+1,environment:r.environment,method:r.method,preparation:r.preparation,cleanup:r.cleanup,errors:r.errors,workerResourceUsage:r.workerResourceUsage,
   volumes:[10,100,1000].map(volume=>{const rows=r.samples.filter(x=>x.volume===volume&&x.iteration>=0),domain=rows.filter(x=>x.stage!=='backend-total');return {volume,
    stages:stages(rows),observedDomainSqlCalls:total(domain,'queries'),observedReadStatements:total(domain,'reads'),observedWriteStatements:total(domain,'writes'),
    realAuthAndReadback:stages(r.auth.filter(x=>x.volume===volume))};})})),
  quantiles:'Conventional median; p95 nearest rank ceil(.95*n); no interpolation or confidence interval. Each backend stage n20 per cohort; each Auth stage n1 per volume/cohort. Cohorts not pooled.',
  statisticalLimits:['Only two sequential warm-cache runs, volume order10→100→1000; no load, scheduling, GC or thermal control.','Uniform short synthetic ideas and one target with two decision revisions; not representative of all memory corpora.','Preparation and two warmup iterations excluded from distributions; no cold-cache comparison.','Injected SQL includes one explicit diagnostic authorship query per iteration, and excludes transaction control and Auth internals. JSON sizes are projections, not HTTP/browser wire transfer.','CPU/RSS belong to the benchmark worker and instrumentation; global maxRSS also includes setup/cleanup/module loading.','Native Auth SDK and injected verified user test service authority; no Next cookies, browser redirects or DOM were exercised.']};
}
export function buildBenchmarkReport(){
 const root='operations/productive-memory/',files=['benchmark-20261201-raw.json','benchmark-20261201-repeat01-raw.json'],browserFile=root+'browser-benchmark-preflight-20261201.json';
 const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
 const runs=files.map(f=>JSON.parse(readFileSync(root+f)));
 const report=consolidateBenchmark(runs,JSON.parse(readFileSync(browserFile)));
 const inputs=JSON.parse(readFileSync('operations/eng-12/inputs.json'));
 const parameters={...inputs.profiles.find(p=>p.name==='evidence_only').parameters,inferenceShare:0,modelId:null};
 const economic=simulate(parameters);
 report.economics={method:'Reused ENG-12 simulate; known zero inference share only, other evidence_only parameters remain unknown; no monthly volume extrapolation.',
  parametersChanged:{inferenceShare:0,modelId:null},realInferenceCalls:0,realInferenceTokens:0,marginalInferenceUsd:economic.costs.inferenceUSD,totalUsd:economic.totalUSD,
  fixedMonthlyUsd:parameters.fixedMonthlyUSD,unknownComponents:economic.unknownComponents,costPerRecoveredKnowledgeUsd:null,humanEffortSeconds:null,engineeringTokens:null,engineeringCostUsd:null,
  note:'Local runtime or automated elapsed time is not a production bill or founder work time. No ROI, savings or free infrastructure assumed.'};
 report.findings={confirmedEndToEndBottlenecks:[],observedScaling:'Full list returns all N records in one domain SQL query; projected JSON scales from8018 to809826bytes. List latency growth reproduced in both cohorts. Direct recovery uses two instrumented queries at each volume; this does not prove constant latency. Backend query count is unchanged in these samples.',
  notDemonstrated:['Browser wire-transfer excess','N+1 in the measured service sequence','Redundant queries safe to remove','Unnecessary React renders','Human search effort or time saved'],
  nextProductionCorrection:null,reason:'Without browser/UX coverage or a breached performance acceptance criterion, no production optimization justified. Any proposed list projection/pagination must preserve search coverage, authorization and source/version semantics and requires separate approval.'};
 const iterationGroups=runs.flatMap(r=>r.samples.filter(s=>s.stage==='backend-total'&&s.iteration>=0).map(s=>r.samples.filter(x=>x.stage!=='backend-total'&&x.volume===s.volume&&x.iteration===s.iteration)));
 const unique=values=>[...new Set(values)];
 report.execution={browserLaunchAttempts:1,browserRetries:0,backendCohorts:runs.length,plannedMeasuredIterations:iterationGroups.length,
  warmupIterations:runs.reduce((n,r)=>n+r.samples.filter(s=>s.stage==='backend-total'&&s.iteration<0).length,0),
  measuredDomainSqlPerIteration:unique(iterationGroups.map(g=>total(g,'queries'))),readStatementsPerIteration:unique(iterationGroups.map(g=>total(g,'reads'))),writeStatementsPerIteration:unique(iterationGroups.map(g=>total(g,'writes'))),
  appHttpRequests:null,paidExternalServices:0,sdkNetworkBoundary:'Only Auth/REST API loopback56151 and PostgreSQL56152; external SDK requests rejected by fixture fetch wrapper.',globalMachineNetworkObserved:false,
  humanInterventionsInsideMeasuredSamples:0,humanTimeMeasured:false,fixtureCleanup:'Both runs confirm zero own users/ideas/activities; no cleanup of preexisting IDs or global state.',
  sourceNote:'First cohort used a fixed output filename; repeat used identical measurement code plus a validated output-path parameter. No production code changed.'};
 report.provenance={base:'d634fc52ad5dc1e2ccffe221b4d5f159148d0ee4',branch:'dev/digitap',productionModified:false,
  files:[...files.map(f=>root+f),browserFile,'tests/integration/productive-memory-benchmark.database.test.ts',root+'benchmark-summary.mjs',root+'benchmark-summary.test.mjs',root+'reuse-check-20261201.json',
   'src/lib/ideas/service.server.ts','src/lib/ideas/decisions.server.ts','src/lib/activities/service.server.ts','src/lib/database.server.ts','operations/eng-12/economics.mjs'].map(path=>({path,sha256:hash(path)}))};
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(buildBenchmarkReport(),null,2));
