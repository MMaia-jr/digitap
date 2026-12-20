import test from 'node:test';
import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
import * as resources from '../operations/connect-01/ale-001/resources.mjs';

// Adapted from Downloads/digitap-ale-swap-locale-tdd-v2.zip; no real collector effects.
const nativeComma='vm.swapusage: total = 8192,00M  used = 6968,25M  free = 1223,75M  (encrypted)';
const safe={freePercent:60,swapMiB:1024,models:[],load:0,cores:12,critical:false};
const window=()=>Array.from({length:4},()=>({...safe}));

for(const [name,raw,expected] of [
 ['decimal comma',nativeComma,6968.25],
 ['decimal dot',nativeComma.replaceAll(',','.'),6968.25],
 ['integer zero','used = 0M',0],
 ['decimal zero','used = 0,00M',0],
 ['tabs','used\t=\t6968,25M',6968.25],
 ['space before M','used = 6968,25 M',6968.25],
 ['Unicode spaces','used\u00a0=\u00a06968,25\u00a0M\u00a0',6968.25],
])test(`swap parser: ${name}`,()=>assert.equal(resources.parseSwapMiB?.(raw),expected));

test('invalid or missing swap never becomes zero or a partial number',()=>{
 for(const raw of [undefined,null,0,'','vm.swapusage: error','total = 8192M free = 1223M',
  'used = 6,968.25M','used = 1..2M','used = -1M','used = NaNM','used = InfinityM',
  'misused = 100M','used = 6.8G','used = 100K','used = 100MB','used = 100MiB',
  'used = 100m','used = 100','used = 100Mgarbage',`used = ${'9'.repeat(400)}M`]){
  assert.equal(resources.parseSwapMiB?.(raw),null,String(raw));
 }
});

test('any unknown sample blocks admission in every window position',()=>{
 for(const value of [null,undefined,NaN,Infinity])for(let i=0;i<4;i++){
  const samples=window();samples[i].swapMiB=value;
  assert.equal(resources.admitResources(samples).allowed,false);
  assert.equal(resources.admitResources(samples).reason,'UNKNOWN_PRESSURE');
 }
});

test('absent samples and missing measurements fail closed without throwing',()=>{
 assert.equal(resources.admitResources([]).reason,'UNKNOWN_PRESSURE');
 assert.equal(resources.admitResources([safe]).allowed,false);
 for(const value of [undefined,null,{}, {...safe,freePercent:NaN}])for(let i=0;i<4;i++){
  const samples=window();samples[i]=value;
  assert.equal(resources.admitResources(samples).reason,'UNKNOWN_PRESSURE');
 }
 const sparse=window();delete sparse[0];
 assert.equal(resources.admitResources(sparse).reason,'UNKNOWN_PRESSURE');
});

test('2048 MiB ceiling is inclusive and unchanged',()=>{
 for(const [swapMiB,allowed] of [[0,true],[2048,true],[2048.01,false],[6968.25,false]]){
  const gate=resources.admitResources(window().map(s=>({...s,swapMiB})));
  assert.equal(gate.allowed,allowed);
  assert.equal(gate.reason,allowed?null:'BLOCKED_RESOURCES');
 }
});

test('negative swap is unknown pressure',()=>{
 const samples=window();samples[0].swapMiB=-1;
 assert.equal(resources.admitResources(samples).reason,'UNKNOWN_PRESSURE');
});

test('collector uses the parser; invalid stdout remains blocked',async t=>{
 let stdout=nativeComma;const calls=[];
 t.mock.method(childProcess,'execFileSync',(file,args)=>{
  calls.push([file,args]);
  if(file==='/usr/sbin/sysctl')return stdout;
  if(file==='/usr/bin/memory_pressure')return 'System-wide memory free percentage: 60%\n';
  if(file==='/bin/ps')return 'PID PPID %CPU RSS COMM\n';
  throw Error('Unexpected command');
 });
 syncBuiltinESMExports();
 t.mock.method(globalThis,'fetch',async url=>{
  assert.equal(url,'http://127.0.0.1:11434/api/ps');
  return {ok:true,json:async()=>({models:[]})};
 });
 try{
  const sample=await resources.sampleResources();
  assert.equal(sample.swapMiB,6968.25);
  assert.deepEqual(sample.models,[]);
  assert.deepEqual(calls.map(c=>c[0]),['/usr/sbin/sysctl','/usr/bin/memory_pressure','/bin/ps']);
  assert.deepEqual(calls[0][1],['vm.swapusage']);
  stdout='used = invalidM';
  const invalid=await resources.sampleResources();
  assert.equal(Number.isFinite(invalid.swapMiB),false);
  assert.equal(resources.admitResources([invalid,...window().slice(1)]).reason,'UNKNOWN_PRESSURE');
 }finally{t.mock.restoreAll();syncBuiltinESMExports();}
});

test('four-sample inspection preserves numeric swap and denies high swap',async t=>{
 t.mock.method(childProcess,'execFileSync',file=>{
  if(file==='/usr/sbin/sysctl')return nativeComma;
  if(file==='/usr/bin/memory_pressure')return 'System-wide memory free percentage: 60%\n';
  if(file==='/bin/ps')return '';
  throw Error('Unexpected command');
 });
 syncBuiltinESMExports();
 t.mock.method(globalThis,'fetch',async url=>{
  assert.equal(url,'http://127.0.0.1:11434/api/ps');
  return {ok:true,json:async()=>({models:[]})};
 });
 try{
  const gate=await resources.inspectResources();
  assert.equal(gate.samples.length,4);
  assert.ok(gate.samples.every(s=>s.swapMiB===6968.25));
  assert.equal(gate.allowed,false);
  assert.equal(gate.reason,'BLOCKED_RESOURCES');
 }finally{t.mock.restoreAll();syncBuiltinESMExports();}
});
