import {test} from 'node:test';
import assert from 'node:assert/strict';
import {distribution,consolidateBenchmark,buildBenchmarkReport} from './benchmark-summary.mjs';
test('median and nearest-rank p95 are descriptive; missing values stay unknown',()=>{
 assert.deepEqual(distribution([]),{n:0,medianMs:null,p95Ms:null,minMs:null,maxMs:null});
 const values=Array.from({length:20},(_,i)=>20-i);
 assert.deepEqual(distribution(values),{n:20,medianMs:10.5,p95Ms:19,minMs:1,maxMs:20});
 assert.throws(()=>distribution([1,NaN]));
});
test('rebuilds the measured campaign without treating local costs as a production bill',()=>{
 const report=buildBenchmarkReport();
 assert.equal(report.execution.plannedMeasuredIterations,120);
 assert.deepEqual(report.execution.measuredDomainSqlPerIteration,[26]);
 assert.equal(report.economics.marginalInferenceUsd,0);
 assert.equal(report.economics.totalUsd,null);
});
test('excludes warmup and does not add backend-total counters to stage counters',()=>{
 const point={volume:10,iteration:0,stage:'list-authorized',ms:2,queries:1,reads:1,writes:0,resultJsonBytes:8};
 const run={status:'PASS_LOCAL_BACKEND_AUTH_ONLY',cleanup:{status:'PASS'},samples:[{...point,iteration:-1,ms:999},point,{...point,stage:'backend-total',ms:3,queries:1}],auth:[],preparation:[],workerResourceUsage:{}};
 const report=consolidateBenchmark([run],{status:'BLOCKED'});
 assert.equal(report.verdict,'PARTIAL_BROWSER_BLOCKED');
 assert.equal(report.cohorts[0].volumes[0].stages['list-authorized'].latency.n,1);
 assert.equal(report.cohorts[0].volumes[0].observedDomainSqlCalls,1);
 assert.equal(report.browserHttpRequests,null);
 assert.equal(report.cohorts[0].volumes[1].observedDomainSqlCalls,null);
 assert.equal(report.cohorts[0].volumes[0].stages['backend-total'].reads,null);
});
