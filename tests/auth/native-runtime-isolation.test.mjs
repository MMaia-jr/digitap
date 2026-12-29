// SPDX-License-Identifier: AGPL-3.0-only
// Deterministic fixture isolation. No private receipt or Docker prerequisite.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import childProcess from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
import {mkdtempSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runtimeFixture} from '../fixtures/native-runtime.synthetic.mjs';

const isolatedRoot=mkdtempSync(join(tmpdir(),'digitap-fixture-isolation-'));
chmodSync(isolatedRoot,0o700);
function observe(run){
 const write=fs.writeFileSync,spawn=childProcess.spawnSync,writes=[],commands=[];
 try{
  // Intercept writeFileSync used by persist/invoke: legacy RED cannot alter a receipt.
  fs.writeFileSync=(path)=>{writes.push(String(path));throw Error('TEST_WRITE_INTERCEPTED');};
  childProcess.spawnSync=(...argv)=>{commands.push(argv);return {status:0,stdout:'',stderr:''};};
  syncBuiltinESMExports();
  run({writes,commands});
 }finally{fs.writeFileSync=write;childProcess.spawnSync=spawn;syncBuiltinESMExports();}
}
for(const consumerContinuation of [false,true]){
 const profile=consumerContinuation?'consumer':'resume';
 test(`${profile}: synthetic state has no operational receipt target`,()=>{
  const r=runtimeFixture({consumerContinuation});assert.equal(r.recordPath,undefined);
 });
 test(`${profile}: persistence cannot write inside or outside the isolated directory`,()=>observe(({writes,commands})=>{
  const r=runtimeFixture({consumerContinuation});r.record.stage='SYNTHETIC_ONLY';
  assert.doesNotThrow(()=>r.persist());assert.deepEqual(writes,[]);assert.deepEqual(commands,[]);
  assert.deepEqual(fs.readdirSync(isolatedRoot),[]);
 }));
 test(`${profile}: all unstubbed subprocesses fail before spawn or output writes`,()=>observe(({writes,commands})=>{
  const r=runtimeFixture({consumerContinuation});
  for(const argv of [['docker','ps'],['/usr/bin/false'],[process.execPath,'-e','']])
   assert.throws(()=>r.invoke(argv,{check:false}),/SYNTHETIC_COMMAND_NOT_CONFIGURED/);
  assert.deepEqual(commands,[]);assert.deepEqual(writes,[]);
 }));
 test(`${profile}: Docker wrapper is inert until explicitly stubbed`,()=>observe(({writes,commands})=>{
  const r=runtimeFixture({consumerContinuation});
  assert.throws(()=>r.docker(['ps']),/SYNTHETIC_DOCKER_NOT_CONFIGURED/);
  assert.deepEqual(commands,[]);assert.deepEqual(writes,[]);
 }));
}
