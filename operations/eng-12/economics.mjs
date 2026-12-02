// Local economic arithmetic. No network, product mutation, purchase or authority.
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {summarizeHumanEvents} from '../../scripts/sitrep-human-events.mjs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const hash=b=>createHash('sha256').update(b).digest('hex');
const numeric=x=>x===null||typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER;
const checked=x=>{if(!Number.isFinite(x)||Math.abs(x)>Number.MAX_SAFE_INTEGER)throw Error('OVERFLOW');return x;};
const sum=xs=>xs.some(x=>x===null)?null:checked(xs.reduce((a,b)=>a+b,0));
const mul=(...xs)=>xs.includes(0)?0:xs.includes(null)?null:checked(xs.reduce((a,b)=>a*b,1));
const div=(a,b)=>a===null||b===null||b===0?null:checked(a/b);
const difference=(a,b)=>a===null||b===null?null:checked(a-b);
const costFields=['people','operationsPerPerson','inferenceShare','authorizationRate','preCallCancellationRate','attemptsPerAuthorizedIntent','attemptsPerTechnicalResult','processingCompletionRate','postProcessingCancellationRate','disclosureRate','acceptanceRate','usefulnessRate','inputTokens','outputTokens','reasoningTokens','cacheShare','inputUSDPerMillion','cacheUSDPerMillion','outputUSDPerMillion','storageBaseGB','storageGBPerPerson','storageIncludedGB','storageUSDPerGB','transferGBPerPerson','transferIncludedGB','transferUSDPerGB','otherUSDPerRequest','stepIncludedRequests','requestsPerStep','stepUSD','fixedHumanHours','humanHoursPerRequest','humanUSDPerHour','budgetUSD'];
const fixedFields=['hosting','database','security','backups','observability','domains','maintenance'];
const fractions=['inferenceShare','authorizationRate','preCallCancellationRate','processingCompletionRate','postProcessingCancellationRate','disclosureRate','acceptanceRate','usefulnessRate','cacheShare'];
function validParameters(p){
 if(!p||p.currency!=='USD'||Object.keys(p).some(k=>!['currency','fixedMonthlyUSD','modelId',...costFields].includes(k))||costFields.some(k=>!Object.hasOwn(p,k)||!numeric(p[k]))||fractions.some(k=>p[k]!==null&&p[k]>1)||p.people!==null&&!Number.isSafeInteger(p.people)||p.requestsPerStep!==null&&p.requestsPerStep<=0||p.reasoningTokens!==null&&p.outputTokens!==null&&p.reasoningTokens>p.outputTokens)throw Error('INVALID_PARAMETERS');
 if(!p.fixedMonthlyUSD||Object.keys(p.fixedMonthlyUSD).length!==fixedFields.length||fixedFields.some(k=>!Object.hasOwn(p.fixedMonthlyUSD,k)||!numeric(p.fixedMonthlyUSD[k])))throw Error('INVALID_FIXED_COSTS');
 if(p.modelId!==undefined&&p.modelId!==null&&(typeof p.modelId!=='string'||p.modelId.length>160))throw Error('INVALID_MODEL_LABEL');
 if((p.attemptsPerAuthorizedIntent!==null&&p.attemptsPerTechnicalResult!==null)||[p.attemptsPerAuthorizedIntent,p.attemptsPerTechnicalResult].some(x=>x!==null&&x<1))throw Error('INVALID_ATTEMPTS');
}
function overage(quantity,included,rate){return quantity===null||included===null?null:mul(Math.max(0,quantity-included),rate);}
export function simulate(p){
 validParameters(p);
 const requests=mul(p.people,p.operationsPerPerson),aiIntents=mul(requests,p.inferenceShare),authorizedIntents=mul(aiIntents,p.authorizationRate);
 const preCallCancelled=mul(authorizedIntents,p.preCallCancellationRate),eligibleIntents=mul(authorizedIntents,p.preCallCancellationRate===null?null:1-p.preCallCancellationRate);
 const processingCompleted=mul(eligibleIntents,p.processingCompletionRate),postProcessingCancelled=mul(processingCompleted,p.postProcessingCancellationRate),disclosureEligible=mul(processingCompleted,p.postProcessingCancellationRate===null?null:1-p.postProcessingCancellationRate),disclosureAuthorized=mul(disclosureEligible,p.disclosureRate),technicalResults=disclosureAuthorized;
 let interpreterCalls=p.attemptsPerAuthorizedIntent!==null?mul(eligibleIntents,p.attemptsPerAuthorizedIntent):eligibleIntents===0?0:technicalResults===0?null:mul(technicalResults,p.attemptsPerTechnicalResult);
 if(interpreterCalls!==null&&eligibleIntents!==null&&interpreterCalls<eligibleIntents){if(eligibleIntents-interpreterCalls>1e-12*eligibleIntents)throw Error('INCONSISTENT_ATTEMPTS');interpreterCalls=eligibleIntents;}
 const acceptedResults=mul(technicalResults,p.acceptanceRate),usefulConsequences=mul(acceptedResults,p.usefulnessRate);
 const inputUnit=sum([mul(p.inputTokens,p.cacheShare===null?null:1-p.cacheShare,p.inputUSDPerMillion),mul(p.inputTokens,p.cacheShare,p.cacheUSDPerMillion)]);
 const inferenceUnit=div(sum([inputUnit,mul(p.outputTokens,p.outputUSDPerMillion)]),1000000),inferenceUSD=mul(interpreterCalls,inferenceUnit);
 const storageGB=sum([p.storageBaseGB,mul(p.people,p.storageGBPerPerson)]),transferGB=mul(p.people,p.transferGBPerPerson),storageUSD=overage(storageGB,p.storageIncludedGB,p.storageUSDPerGB),storageBaseUSD=overage(p.storageBaseGB,p.storageIncludedGB,p.storageUSDPerGB),transferUSD=overage(transferGB,p.transferIncludedGB,p.transferUSDPerGB);
 const steps=requests===null||p.stepIncludedRequests===null||p.requestsPerStep===null?null:Math.ceil(Math.max(0,requests-p.stepIncludedRequests)/p.requestsPerStep),stepsUSD=mul(steps,p.stepUSD);
 const humanFixedUSD=mul(p.fixedHumanHours,p.humanUSDPerHour),humanVariableUSD=mul(requests,p.humanHoursPerRequest,p.humanUSDPerHour),humanUSD=sum([humanFixedUSD,humanVariableUSD]),otherUSD=mul(requests,p.otherUSDPerRequest);
 const components={...Object.fromEntries(fixedFields.map(k=>['fixed.'+k,p.fixedMonthlyUSD[k]])),inferenceUSD,storageUSD,transferUSD,stepsUSD,humanFixedUSD,humanVariableUSD,otherUSD};
 const known=Object.values(components).filter(x=>x!==null),totalUSD=sum(Object.values(components));
 return {currency:'USD',modelId:p.modelId??null,basis:'conditional monthly scenario; no measured adoption, bill, human acceptance or provider usage',requests,aiIntents,manualIntents:difference(requests,aiIntents),authorizedIntents,authorizationRefusals:difference(aiIntents,authorizedIntents),preCallCancelled,eligibleIntents,interpreterCalls,authorizedAttempts:sum([interpreterCalls,preCallCancelled]),extraAuthorizedAttempts:difference(interpreterCalls,eligibleIntents),processingCompleted,processingFailures:difference(eligibleIntents,processingCompleted),postProcessingCancelled,disclosureAuthorized,disclosureRefusals:difference(disclosureEligible,disclosureAuthorized),technicalResults,acceptedResults,usefulConsequences,storageGB,transferGB,steps,costs:{...components,fixedUSD:sum([...Object.values(p.fixedMonthlyUSD),humanFixedUSD,storageBaseUSD]),variableUSD:sum([inferenceUSD,difference(storageUSD,storageBaseUSD),transferUSD,humanVariableUSD,otherUSD]),humanUSD},totalUSD,knownSubtotalUSD:known.length?sum(known):null,unknownComponents:Object.keys(components).filter(k=>components[k]===null),costPerRequestUSD:div(totalUSD,requests),costPerInterpreterCallUSD:div(totalUSD,interpreterCalls),inferenceCostPerCallUSD:inferenceUnit,costPerTechnicalResultUSD:div(totalUSD,technicalResults),costPerAcceptedResultUSD:div(totalUSD,acceptedResults),costPerUsefulConsequenceUSD:div(totalUSD,usefulConsequences),attemptsPerTechnicalResult:div(interpreterCalls,technicalResults),withinScenarioBudget:totalUSD===null||p.budgetUSD===null?null:totalUSD<=p.budgetUSD,spendingAuthorized:false};
}
export function sensitivity(parameters,keys,fraction=.1){
 if(!Number.isFinite(fraction)||fraction<=0||fraction>1)throw Error('INVALID_SENSITIVITY');
 const baseline=simulate(parameters);
 return keys.map(parameter=>{
  const fixed=parameter.startsWith('fixedMonthlyUSD.')?parameter.slice(16):null;
  if(!costFields.includes(parameter)&&!fixedFields.includes(fixed))throw Error('INVALID_SENSITIVITY_KEY');
  const value=fixed?parameters.fixedMonthlyUSD[fixed]:parameters[parameter];
  if(value===null)return{parameter,status:'UNKNOWN',deltaUSD:null};
  try{const next=fixed?{...parameters,fixedMonthlyUSD:{...parameters.fixedMonthlyUSD,[fixed]:value*(1+fraction)}}:{...parameters,[parameter]:value*(1+fraction)};const changed=simulate(next);return{parameter,status:'SCENARIO',fraction,baselineUSD:baseline.totalUSD,changedUSD:changed.totalUSD,deltaUSD:difference(changed.totalUSD,baseline.totalUSD),knownSubtotalDeltaUSD:difference(changed.knownSubtotalUSD,baseline.knownSubtotalUSD),technicalUnitCostDeltaUSD:difference(changed.costPerTechnicalResultUSD,baseline.costPerTechnicalResultUSD),acceptedUnitCostDeltaUSD:difference(changed.costPerAcceptedResultUSD,baseline.costPerAcceptedResultUSD),usefulUnitCostDeltaUSD:difference(changed.costPerUsefulConsequenceUSD,baseline.costPerUsefulConsequenceUSD),acceptedResultsDelta:difference(changed.acceptedResults,baseline.acceptedResults),elasticity:baseline.totalUSD===null||baseline.totalUSD===0?null:div(difference(changed.totalUSD,baseline.totalUSD),baseline.totalUSD*fraction)};}
  catch{return{parameter,status:'DOMAIN_BOUNDARY_OR_INCONSISTENCY',deltaUSD:null};}
 });
}
const tokenKeys=['input','cache','output','reasoning','total'];
function validateTokens(t){if(!t||tokenKeys.some(k=>!numeric(t[k])||t[k]!==null&&!Number.isSafeInteger(t[k]))||t.input!==null&&t.cache!==null&&t.cache>t.input||t.output!==null&&t.reasoning!==null&&t.reasoning>t.output||t.input!==null&&t.output!==null&&t.total!==null&&t.total!==t.input+t.output)throw Error('INVALID_TELEMETRY');}
const aggregateTokens=rows=>{if(!rows.length)return Object.fromEntries([...tokenKeys,'uncachedInput'].map(k=>[k,null]));const t=Object.fromEntries(tokenKeys.map(k=>[k,sum(rows.map(r=>r[k]))]));return{...t,uncachedInput:difference(t.input,t.cache)};};
function unionSeconds(windows){
 if(!windows.length||windows.some(w=>w.startedAt===null||w.asOf===null))return null;
 const intervals=windows.map(w=>[Date.parse(w.startedAt),Date.parse(w.asOf)]).sort((a,b)=>a[0]-b[0]);
 if(intervals.some(([a,b])=>!Number.isFinite(a)||!Number.isFinite(b)||b<a))throw Error('INVALID_WINDOW');
 let total=0,start=null,end=null;for(const[a,b]of intervals){if(start===null){start=a;end=b;}else if(a<=end)end=Math.max(end,b);else{total+=end-start;start=a;end=b;}}return(total+(start===null?0:end-start))/1000;
}
export function consolidate(snapshots){
 const seen=new Map(),missions=new Map();let duplicatesIgnored=0;
 for(const snapshot of snapshots){
  if(!snapshot||typeof snapshot.mission!=='string'||!Array.isArray(snapshot.agents))throw Error('INVALID_SNAPSHOT');
  for(const a of snapshot.agents){
   if([a.conflicts,a.invalidRecords,a.malformedLines].some(x=>x!==undefined&&x!==null&&(!Number.isSafeInteger(x)||x!==0))||a.status!==undefined&&!['OBSERVED','PARTIAL'].includes(a.status))throw Error('INVALID_TELEMETRY_QUALITY');
   if(a.byModel!==undefined&&!Array.isArray(a.byModel))throw Error('INVALID_MODELS');
   validateTokens(a.tokens);if([a.session,a.turn,a.agent].some(x=>typeof x!=='string'||!x.trim())||a.usageResponses!==undefined&&a.usageResponses!==null&&(!Number.isSafeInteger(a.usageResponses)||a.usageResponses<0)||!a.window)throw Error('INVALID_AGENT');
   if(a.byModel?.length){for(const m of a.byModel){if(m.model!==undefined&&m.model!==null&&(typeof m.model!=='string'||!m.model.trim()))throw Error('INVALID_MODEL_LABEL');validateTokens(m.tokens);if(m.responses!==undefined&&m.responses!==null&&(!Number.isSafeInteger(m.responses)||m.responses<0))throw Error('INVALID_MODEL_RESPONSES');}for(const k of tokenKeys){const combined=sum(a.byModel.map(m=>m.tokens[k]));if(combined!==null&&a.tokens[k]!==null&&combined!==a.tokens[k])throw Error('INVALID_MODEL_TOTALS');}}
   if(a.byModel?.length){const responses=sum(a.byModel.map(m=>m.responses??null));if(responses!==null&&a.usageResponses!==undefined&&a.usageResponses!==null&&responses!==a.usageResponses)throw Error('INVALID_MODEL_RESPONSES');}
   const identity=JSON.stringify([a.session,a.turn]),canonical=JSON.stringify([snapshot.mission,a.agent,tokenKeys.map(k=>a.tokens[k]),[a.window.startedAt,a.window.asOf,a.window.completed??null],(a.byModel??[]).map(m=>[m.model,m.reasoningEffort??null,m.responses??null,tokenKeys.map(k=>m.tokens[k])]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),a.usageResponses??null,a.status??null,a.conflicts??null,a.invalidRecords??null,a.malformedLines??null]);
   if(seen.has(identity)){if(seen.get(identity).canonical!==canonical)throw Error('CONFLICTING_SNAPSHOT');duplicatesIgnored++;continue;}
   seen.set(identity,{...a,mission:snapshot.mission,canonical});
   const rows=missions.get(snapshot.mission)??[];rows.push(a);missions.set(snapshot.mission,rows);
  }
 }
 const rows=[...seen.values()],root=rows.filter(a=>a.agent==='/root'),allTokens=aggregateTokens(rows.map(a=>a.tokens)),rootTokens=aggregateTokens(root.map(a=>a.tokens));
 const models=new Map(),agents=new Map();
 for(const a of rows){const key=a.agent;const arr=agents.get(key)??[];arr.push(a);agents.set(key,arr);for(const m of a.byModel??[]){validateTokens(m.tokens);const key=JSON.stringify([m.model,m.reasoningEffort]);const arr=models.get(key)??[];arr.push(m);models.set(key,arr);}}
 const responses=rows.length?sum(rows.map(a=>a.usageResponses??null)):null,rootResponses=root.length?sum(root.map(a=>a.usageResponses??null)):null;
 return{coverage:'observed partial ENG snapshots; ENG01/02 and post-snapshot closure usage absent; no founder hours or full billed-cycle total',tokens:allTokens,sourceQuality:rows.map(a=>({mission:a.mission,agent:a.agent,session:a.session,turn:a.turn,status:a.status??null,conflicts:a.conflicts??null,invalidRecords:a.invalidRecords??null,malformedLines:a.malformedLines??null})),knownWindowsWallSeconds:unionSeconds(rows.map(a=>a.window).filter(w=>w.startedAt!==null&&w.asOf!==null)),knownTokensSubtotal:Object.fromEntries(tokenKeys.map(k=>[k,rows.some(a=>a.tokens[k]!==null)?sum(rows.map(a=>a.tokens[k]).filter(x=>x!==null)):null])),duplicatesIgnored,modelCoverage:{agentTurns:rows.length,withBreakdown:rows.filter(a=>a.byModel?.length).length},observedResponses:responses,observedWallSeconds:unionSeconds(rows.map(a=>a.window)),byMission:[...missions].map(([mission,as])=>({mission,tokens:aggregateTokens(as.map(a=>a.tokens)),responses:sum(as.map(a=>a.usageResponses??null)),observedWallSeconds:unionSeconds(as.map(a=>a.window)),windows:as.map(a=>({agent:a.agent,startedAt:a.window.startedAt,asOf:a.window.asOf,completed:a.window.completed??null}))})),byModel:[...models].map(([key,ms])=>({model:JSON.parse(key)[0],reasoningEffort:JSON.parse(key)[1],tokens:aggregateTokens(ms.map(m=>m.tokens)),responses:sum(ms.map(m=>m.responses??null))})),byAgent:[...agents].map(([agent,as])=>({agent,tokens:aggregateTokens(as.map(a=>a.tokens)),responses:sum(as.map(a=>a.usageResponses??null))})),coordinator:{tokens:rootTokens,inputShare:div(rootTokens.input,allTokens.input),outputShare:div(rootTokens.output,allTokens.output),responses:rootResponses,meanInputPerResponse:div(rootTokens.input,rootResponses),cacheFraction:div(rootTokens.cache,rootTokens.input),interpretation:'Input records count reapresented contexts, not unique information; association is not proof of a causal overhead or savings'},actualEngineeringCostUSD:null,humanHours:null};
}
const strategyFields=['upfrontUSD','amortizationMonths','recurringUSD','kWhMonthly','USDPerKWh','specialistHours','USDPerHour','redundancyUSD','USDPerCall','capacityCalls'];
export function compareStrategies(inputs,calls){
 if(!numeric(calls)||!Array.isArray(inputs)||inputs.length<2)throw Error('INVALID_STRATEGIES');
 const strategies=inputs.map(s=>{
  if(!s||s.currency!=='USD'||typeof s.name!=='string'||strategyFields.some(k=>!Object.hasOwn(s,k)||!numeric(s[k]))||s.amortizationMonths!==null&&s.amortizationMonths<=0||s.capacityCalls!==null&&s.capacityCalls<=0)throw Error('INVALID_STRATEGY');
  const capitalUSD=div(s.upfrontUSD,s.amortizationMonths),cashFixedUSD=sum([s.recurringUSD,mul(s.kWhMonthly,s.USDPerKWh),mul(s.specialistHours,s.USDPerHour),s.redundancyUSD]),fixedUSD=sum([capitalUSD,cashFixedUSD]),monthlyCashUSD=sum([cashFixedUSD,mul(calls,s.USDPerCall)]);
  return{...s,capitalUSD,cashFixedUSD,fixedUSD,monthlyCashUSD,monthlyTCOUSD:sum([fixedUSD,mul(calls,s.USDPerCall)]),utilization:div(calls,s.capacityCalls),capacityFeasible:calls===null||s.capacityCalls===null?null:calls<=s.capacityCalls};
 });
 const a=strategies[0],comparisons=strategies.slice(1).map(b=>{
  const denominator=difference(a.USDPerCall,b.USDPerCall),cross=denominator===null||denominator===0?null:div(difference(b.fixedUSD,a.fixedUSD),denominator),threshold=cross!==null&&cross>=0?cross:null;
  const cashSavings=difference(a.monthlyCashUSD,b.monthlyCashUSD),upfrontDelta=difference(b.upfrontUSD,a.upfrontUSD);
  const algebraicPayback=cashSavings!==null&&cashSavings>0&&upfrontDelta!==null&&upfrontDelta>0?div(upfrontDelta,cashSavings):null;
  return{baseline:a.name,alternative:b.name,algebraicBreakEvenCalls:threshold,marginalSavingUSDPerCall:denominator,thresholdWithinCapacity:threshold===null?null:[a.capacityCalls,b.capacityCalls].some(cap=>cap!==null&&threshold>cap)?false:a.capacityCalls===null||b.capacityCalls===null?null:true,algebraicCashPaybackMonths:algebraicPayback,cashPaybackMonths:a.capacityFeasible===true&&b.capacityFeasible===true&&a.equivalentService===true&&b.equivalentService===true?algebraicPayback:null,serviceEquivalenceDemonstrated:a.equivalentService===true&&b.equivalentService===true,recommendation:null,condition:'Algebra only; needs measured capacity, equivalent quality/security/availability, labor, energy, redundancy and authorization'};
 });return{currency:'USD',calls,strategies,comparisons};
}
export function consolidateHumanLedgers(ledgers){
 const groups=new Map(),normalizations=[];
 for(const ledger of ledgers){
  let normalizedCount=0;
  const normalized={...ledger,events:Array.isArray(ledger.events)?ledger.events.map(e=>{
   if(typeof e.at==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?\+00:00$/.test(e.at)){normalizedCount++;return{...e,at:e.at.replace(/\+00:00$/,'Z')};}return e;
  }):ledger.events};
  summarizeHumanEvents(normalized,normalized.mission);
  if(normalizedCount)normalizations.push({mission:normalized.mission,entries:normalizedCount,change:'legacy UTC +00:00 to Z in memory only'});
  const group=groups.get(normalized.mission)??[];group.push(...normalized.events);groups.set(normalized.mission,group);
 }
 const summaries=[...groups].map(([mission,events])=>summarizeHumanEvents({version:1,mission,events},mission));
 const known=summaries.filter(s=>s.counts!==null);
 return{coverage:'explicit ledger states only; requests are not grants; events are not people, clicks or hours',events:known.length?sum(known.map(s=>sum(Object.values(s.counts)))):null,byOutcome:known.length?Object.fromEntries(['requested','granted','denied','cancelled'].map(k=>[k,sum(known.map(s=>s.counts[k]))])):null,byMission:summaries.map(s=>({mission:s.mission,uniqueInteractions:s.uniqueInteractions,counts:s.counts,duplicates:s.duplicates})),unknownCountMissions:summaries.filter(s=>s.counts===null).map(s=>s.mission),normalizations,hours:null};
}
export async function buildReport(config,repo=process.cwd()){
 const sources=[],snapshots=[];
 for(const path of [...config.engineeringSnapshots,...(config.closingSnapshot?[config.closingSnapshot]:[])]){const bytes=await readFile(resolve(repo,path));sources.push({path,sha256:hash(bytes)});snapshots.push(JSON.parse(bytes));}
 const engineering=consolidate(snapshots);
 const ledgers=[];for(const path of config.humanLedgers){const bytes=await readFile(resolve(repo,path));sources.push({path,sha256:hash(bytes)});ledgers.push(JSON.parse(bytes));}
 const human={...consolidateHumanLedgers(ledgers),missingMissions:config.missingHumanLedgers};
 const scenarios=config.profiles.map(profile=>({name:profile.name,basis:profile.basis,volumes:config.volumes.map(people=>simulate({...profile.parameters,people})),sensitivity:sensitivity(profile.parameters,config.sensitivityKeys)}));
 const git=args=>execFileSync('git',['--no-optional-locks',...args],{cwd:repo,encoding:'utf8',maxBuffer:16000000});
 const diff=git(['diff','--numstat',config.volumeStart,config.volumeEnd,'--']).trim().split('\n').filter(Boolean);const buckets={};
 for(const row of diff){const[added,deleted,path]=row.split('\t');const bucket=path.startsWith('src/')||path.startsWith('public/')?'product':path.startsWith('tests/')?'tests':path.startsWith('operations/')?'operations_including_code_and_evidence':path.startsWith('scripts/')||path.startsWith('.agents/')?'engineering_instruments':'docs_and_other';const b=buckets[bucket]??={files:0,addedLines:0,deletedLines:0,binaryFiles:0};b.files++;if(added==='-')b.binaryFiles++;else{b.addedLines+=Number(added);b.deletedLines+=Number(deleted);}}
 function treeBytes(ref){
  const result={};for(const row of git(['ls-tree','-rl',ref]).trim().split('\n')){
   const m=row.match(/^\d+ blob [a-f0-9]+\s+(\d+)\t(.*)$/);if(!m)continue;
   const path=m[2],bucket=path.startsWith('src/')||path.startsWith('public/')?'product':path.startsWith('tests/')?'tests':path.startsWith('operations/')?'operations_including_code_and_evidence':path.startsWith('scripts/')||path.startsWith('.agents/')?'engineering_instruments':'docs_and_other';
   const r=result[bucket]??={files:0,bytes:0};r.files++;r.bytes+=Number(m[1]);
  }return result;
 }
 const before=treeBytes(config.volumeStart),after=treeBytes(config.volumeEnd),netBytes=Object.fromEntries([...new Set([...Object.keys(before),...Object.keys(after)])].map(k=>[k,(after[k]?.bytes??0)-(before[k]?.bytes??0)]));
 return{version:1,status:'CONDITIONAL_LOCAL_MODEL',currency:'USD',sources,engineering,human,scenarios,sovereignty:{actualParameters:compareStrategies(config.strategies,config.sovereigntyCalls),illustrativeParameters:compareStrategies(config.illustrativeStrategies,config.sovereigntyCalls)},volume:{from:config.volumeStart,through:config.volumeEnd,buckets,before,after,netBytes,scope:'net tree diff through ENG11; not cumulative churn, unique intellectual output or engineering hours; ENG12 artifacts excluded'},cycle:config.cycle.map(c=>{const names=c.mission==='ENG-10/10.1'?['ENG-10','ENG-10.1']:[c.mission];const rows=engineering.byMission.filter(m=>names.includes(m.mission));return{...c,observedMissionTokens:rows.length?aggregateTokens(rows.map(m=>m.tokens)):null,observedMissionWindowSeconds:rows.length?unionSeconds(rows.flatMap(m=>m.windows)):null,resourceScope:'whole observed mission windows, not feature-level acquisition allocation'};}),reworkObservations:config.reworkObservations,limitations:config.limitations,spendingAuthorized:false,publicationAuthorized:false};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==4)throw Error();const config=JSON.parse(await readFile(process.argv[2],'utf8'));const result=await buildReport(config);await writeFile(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({status:'PASS',missions:result.engineering.byMission.length,scenarioProfiles:result.scenarios.length}));}
 catch{console.error('ECONOMIC_MODEL_FAILED');process.exitCode=1;}
}
