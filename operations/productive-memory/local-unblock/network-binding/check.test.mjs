import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boundary,network} from './check.mjs';
const fixture=()=>({network:{Name:network,Driver:'bridge',Options:{'com.docker.network.bridge.host_binding_ipv4':'127.0.0.1'}},containers:[['kong','8000/tcp','57651'],['db','5432/tcp','57652'],['inbucket','8025/tcp','57654']].map(([kind,key,port])=>({name:'supabase_'+kind+'_digitap-dev',running:true,paused:false,requested:{[key]:[{HostIp:'',HostPort:port}]},runtime:{[key]:[{HostIp:'127.0.0.1',HostPort:port}]}}))});
test('accepts implicit port requests only under explicit project-network loopback and effective IPv4-only mappings',()=>assert.equal(boundary(fixture()).pass,true));
for(const ip of ['::','0.0.0.0','192.0.2.1'])test('rejects unauthorized effective host '+ip,()=>{const s=fixture();s.containers[1].runtime['5432/tcp'].push({HostIp:ip,HostPort:'57652'});assert.equal(boundary(s).pass,false);});
test('rejects missing default binding even if the IPv4 listener looks local',()=>{const s=fixture();s.network.Options={};assert.equal(boundary(s).pass,false);});
test('rejects any newly published internal service',()=>{const s=fixture();s.containers.push({name:'supabase_auth_digitap-dev',running:true,runtime:{'9999/tcp':[{HostIp:'127.0.0.1',HostPort:'9999'}]}});assert.equal(boundary(s).pass,false);});
test('rejects missing or paused necessary endpoints',()=>{const s=fixture();s.containers[0].paused=true;assert.equal(boundary(s).pass,false);s.containers=[];assert.equal(boundary(s).pass,false);});
test('rejects explicitly nonlocal request despite a local-looking runtime',()=>{const s=fixture();s.containers[0].requested['8000/tcp'][0].HostIp='::';assert.equal(boundary(s).pass,false);});
test('rejects an additional published port on a necessary service',()=>{const s=fixture();s.containers[1].runtime['9999/tcp']=[{HostIp:'0.0.0.0',HostPort:'9999'}];assert.equal(boundary(s).pass,false);});
test('counts a paused writer as active and rejects a second writer or unsafe DB start',async()=>{
 const {volumeSafety}=await import('./check.mjs');
 const source={id:'one',running:true,paused:true,mounts:[{Name:'digitap-patrimonial-20261201-db',RW:true}]};
 assert.equal(volumeSafety([source]).pass,true);
 assert.equal(volumeSafety([source],true).pass,false);
 assert.equal(volumeSafety([source,{...source,id:'two',paused:false}]).pass,false);
 assert.equal(volumeSafety([],true).pass,true);
 assert.equal(volumeSafety(undefined).pass,false);
});
test('migration contract blocks pending, unknown or duplicate versions',async()=>{
 const {migrationDrift}=await import('./check.mjs');
 assert.equal(migrationDrift(['1'],['1_init.sql']).pass,true);
 assert.equal(migrationDrift(['1'],['1_init.sql','2_pending.sql']).pass,false);
 assert.equal(migrationDrift(['1','2'],['1_init.sql']).pass,false);
 assert.equal(migrationDrift(['1'],['1_init.sql','1_duplicate.sql']).pass,false);
});
test('verifier test counts alone cannot close an operational incident',async()=>{
 const {closureGate}=await import('./check.mjs');
 assert.equal(closureGate({unitTests:38,networkTests:9}).pass,false);
 const gates=Object.fromEntries(['availability','dataIntegrity','network','recovery','permanentRegressions','canonicalStartup','repeatability','journeys'].map(k=>[k,{status:'PASS',evidence:'existing-receipt.json'}]));
 assert.equal(closureGate({gates}).pass,true);
 gates.repeatability={status:'NOT_RUN',evidence:null};assert.equal(closureGate({gates}).pass,false);
});
test('lab parameters never default to real ports or ignore a paused synthetic writer',async()=>{
 const {volumeSafety,probes}=await import('./check.mjs');
 const v='digitap-recovery-lab-20261201-db';
 assert.equal(volumeSafety([{id:'lab',running:true,paused:true,mounts:[{Name:v,RW:true}]}],true,v).pass,false);
 await assert.rejects(probes(['22']));
 await assert.rejects(probes([]));
});
test('before-start gate requires both zero writers and the explicit loopback network',async()=>{
 const {databaseStartGate}=await import('./check.mjs');
 const s=fixture();s.databaseConsumers=[];
 assert.equal(databaseStartGate(s).pass,true);
 s.network.Options={};assert.equal(databaseStartGate(s).pass,false);
});
const portFixture=()=>{
 const targets=[['57651','8000/tcp'],['57652','5432/tcp'],['57654','8025/tcp']].map(([port,key])=>({port,key,id:'authorized-'+port}));
 return {phase:'before-capture',networkDefault:'127.0.0.1',targets,
  containers:targets.map(t=>({id:t.id,running:true,paused:true,requested:{[t.key]:[{HostIp:'127.0.0.1',HostPort:t.port}]},effective:{[t.key]:[{HostIp:'127.0.0.1',HostPort:t.port}]}})),
  observations:targets.map(t=>({port:t.port,availability:'IN_USE',listeners:[{address:'127.0.0.1',port:t.port,pid:123,command:'com.docker.backend'}]}))};
};
test('temporal port gate permits proven authorized original occupancy before capture',async()=>{
 const {portPhaseGate}=await import('./check.mjs');assert.equal(portPhaseGate(portFixture()).pass,true);
});
test('temporal port gate rejects unknown ownership even when the host PID is Docker Desktop',async()=>{
 const {portPhaseGate}=await import('./check.mjs');
 for(let i=0;i<3;i++){const s=portFixture();s.containers[i].id='unapproved';assert.equal(portPhaseGate(s).pass,false);}
});
test('temporal port gate rejects a port still occupied after its original stops',async()=>{
 const {portPhaseGate}=await import('./check.mjs');
 const s=portFixture();s.phase='after-stop';for(const c of s.containers){c.running=false;c.paused=false;c.effective={};}
 assert.equal(portPhaseGate(s).pass,false);
});
test('temporal port gate requires every port physically free before replacement creation',async()=>{
 const {portPhaseGate}=await import('./check.mjs');const s=portFixture();s.phase='before-create';
 for(const c of s.containers){c.running=false;c.paused=false;c.effective={};}
 for(const o of s.observations){o.availability='FREE';o.listeners=[];}
 assert.equal(portPhaseGate(s).pass,true);
 for(let i=0;i<3;i++){const x=structuredClone(s);x.observations[i].availability='IN_USE';assert.equal(portPhaseGate(x).pass,false);}
 s.containers[0].running=true;assert.equal(portPhaseGate(s).pass,false);
});
test('temporal port gate rejects requested/effective/listener divergence on all recovery ports',async()=>{
 const {portPhaseGate}=await import('./check.mjs');
 for(let i=0;i<3;i++)for(const change of [
  s=>{s.containers[i].effective={};},
  s=>{s.containers[i].requested[s.targets[i].key][0].HostIp='0.0.0.0';},
  s=>{s.containers[i].effective[s.targets[i].key][0].HostIp='::';},
  s=>{s.observations[i].listeners[0].address='*';},
  s=>{s.observations[i].listeners[0].port='9999';},
  s=>{s.observations[i].listeners=[];},
 ]){const s=portFixture();change(s);assert.equal(portPhaseGate(s).pass,false);}
 const missing=portFixture();missing.observations.pop();assert.equal(portPhaseGate(missing).pass,false);
 const started=portFixture();started.phase='after-create';for(const c of started.containers)c.paused=false;
 assert.equal(portPhaseGate(started).pass,true);started.containers[0].requested[started.targets[0].key][0].HostIp='';assert.equal(portPhaseGate(started).pass,false);
});

test('patch-state regression distinguishes applied, unapplied and partially applied trees',async()=>{
 const {mkdtempSync,writeFileSync,readFileSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {execFileSync}=await import('node:child_process');
 const root=mkdtempSync(join(tmpdir(),'digitap-patch-state-'));
 try{
  const file=join(root,'contract.txt'),patch=join(root,'change.patch');
  writeFileSync(file,'before\n');writeFileSync(patch,'diff --git a/contract.txt b/contract.txt\nindex 9c9a4c4..b4a0f4e 100644\n--- a/contract.txt\n+++ b/contract.txt\n@@ -1 +1 @@\n-before\n+after\n');
  const apply=()=>execFileSync('git',['-C',root,'apply',patch]);
  const reverseCheck=()=>{try{execFileSync('git',['-C',root,'apply','--reverse','--check',patch]);return true;}catch{return false;}};
  const classify=()=>{const text=readFileSync(file,'utf8');if(text==='after\n'&&reverseCheck())return'APPLIED';if(text==='before\n')return'NOT_APPLIED';return'PARTIAL';};
  assert.equal(classify(),'NOT_APPLIED');
  apply();assert.equal(classify(),'APPLIED');
  writeFileSync(file,'partial\n');assert.equal(classify(),'PARTIAL');
 }finally{rmSync(root,{recursive:true,force:true});}
});
