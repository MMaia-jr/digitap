import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { observeExecutor, readExecutionStatus, supervise } from '../../operations/private-community/coop-dd01-supervisor.mjs';

function fixture(t) {
  const dir=mkdtempSync(join(process.env.HOME, '.hermes/cache/scratch/dd01-observe-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const now=Date.now(), source=randomUUID(), attemptId=randomUUID();
  const scope={activityId:randomUUID(),participantId:randomUUID(),mandateId:randomUUID()};
  const daily={...scope,version:1,agent:'declarado',purpose:'responder',projectId:randomUUID(),groupId:randomUUID(),
    origin:'https://beta-homolog.digitap.com.br',commit:'a'.repeat(40),externalInferenceAuthorized:false,
    expectedSourceId:source, startsAt:new Date(now-1000).toISOString(),expiresAt:new Date(now+60000).toISOString()};
  const config={dailyDispatchPath:join(dir,'daily-dispatch.json'),tickConfigPath:join(dir,'tick.json'),statusFile:join(dir,'status.json')};
  const tick={dailyDispatchPath:config.dailyDispatchPath,resultFile:join(dir,'result.json'),logFile:join(dir,'log.jsonl'),
    clientOrigin:daily.origin,workdir:join(dir,'http'),clientScript:join(dir,'transport.py'),python:'python3',
    executorKind:'Hermes',budgetFile:join(dir,'budget.json')};
  const budget={limit:1,used:0,remaining:1,exhausted:false,
    authorization:{authorizationId:'synthetic-observe-auth',mandateId:scope.mandateId,
      participantId:scope.participantId,evidence:'synthetic fixture authorization',
      expiresAt:daily.expiresAt,commandFingerprint:'0'.repeat(64),executorFingerprint:'0'.repeat(64)}};
  const write=(path,value)=>writeFileSync(path,JSON.stringify(value),{mode:0o600});
  write(join(dir,'budget.json'),budget);
  const status={...scope,attemptId,status:'TICK_DISPATCHING',supervisorPid:process.pid,at:new Date(now).toISOString(),
    executorPhase:{state:'DISPATCH_REQUESTED',source}};
  const configPath=join(dir,'config.json');
  write(configPath,config);write(config.dailyDispatchPath,daily);write(config.tickConfigPath,tick);write(config.statusFile,status);
  return {dir,scope,source,attemptId,now,daily,config,tick,status,configPath,write};
}
test('observer rejects stale and wrong-attempt progress, never claims remote presence',t=>{
  const f=fixture(t);
  const result={...f.scope,status:'TICK_PROGRESS',stage:'DEMAND_RECEIVED',source:f.source,
    observedAt:new Date(f.now).toISOString(),attemptId:randomUUID(),supervisorPid:String(process.pid),tickPpid:process.pid,tickPid:process.pid};
  f.write(f.tick.resultFile+'.progress',result);
  assert.equal(observeExecutor(f.configPath,f.now).phase,'DISPATCH_REQUESTED');
  f.write(f.tick.resultFile+'.progress',{...result,attemptId:f.attemptId});
  assert.equal(observeExecutor(f.configPath,f.now,()=>false).phase,'UNCERTAIN');
  const stale=observeExecutor(f.configPath,f.now+181000);
  assert.equal(stale.presence,'UNKNOWN');
  assert.equal(stale.reason,'TICK_DEADLINE_ELAPSED');
  f.write(f.config.statusFile,{...f.status,status:'DORMANT_NO_WORK',executorPhase:{state:'IDLE'}});
  assert.equal(observeExecutor(f.configPath,f.now+301000).freshness,'STALE');
});
test('actual supervisor projection retains budget and rejects expired or mismatched scope',t=>{
  const f=fixture(t);
  f.write(f.config.dailyDispatchPath,{...f.daily,expiresAt:new Date(f.now-1000).toISOString()});
  const budgetPath=join(f.dir,'budget.json');
  f.write(budgetPath,{limit:2,used:1,remaining:1,exhausted:false,authorization:{expiresAt:f.daily.expiresAt,evidence:'not exported'}});
  f.write(f.configPath,{...f.config,version:1,budgetFile:budgetPath,label:'br.digitap.astra-dd01-hermes',executorQualified:true,discoveryQualified:true});
  f.write(f.config.tickConfigPath,{...f.tick,executorKind:'Hermes',budgetFile:budgetPath,allowedSourceId:f.source});
  assert.equal(supervise(f.configPath,f.now),'MANDATE_EXPIRED');
  const read=readExecutionStatus(f.configPath);
  assert.equal(read.status,'MANDATE_EXPIRED');
  assert.equal(read.observability.availability,'UNAVAILABLE_AUTHORITY');
  assert.deepEqual([read.observability.budget.limit,read.observability.budget.used,read.observability.budget.remaining],[2,1,1]);
  assert.equal(read.observability.lastProgressAt,null);
  assert.equal(JSON.stringify(read).includes('not exported'),false);
  const old=JSON.parse(readFileSync(f.config.statusFile,'utf8'));
  f.write(f.config.statusFile,{...old,mandateId:randomUUID()});
  assert.equal(readExecutionStatus(f.configPath).status,'UNKNOWN');
  writeFileSync(f.config.statusFile,'{',{mode:0o600});
  assert.equal(observeExecutor(f.configPath).reason,'OBSERVATION_UNAVAILABLE');
});


test('real tick process is visible before completion; synthetic read-only transport, no inference',async t=>{
  const f=fixture(t);
  const listed={...f.daily,status:'LISTED',participant:{id:f.daily.participantId,client:f.daily.agent},tasks:[]};
  writeFileSync(f.tick.clientScript,'import time,json\ntime.sleep(0.8)\nprint('+JSON.stringify(JSON.stringify(listed))+')\n',{mode:0o600});
  f.write(f.tick.resultFile,{status:'PREVIOUS_TERMINAL',attemptId:randomUUID()});
  const child=spawn(process.execPath,['operations/private-community/coop-dd01-tick.mjs','--config',f.config.tickConfigPath,
    '--discover-only','--attempt-id',f.attemptId],{env:{...process.env,DIGITAP_SUPERVISOR_PID:String(process.pid)},stdio:'ignore'});
  t.after(()=>{if(child.exitCode===null)child.kill();});
  const completed=once(child,'exit');
  let observed;
  for(let i=0;i<40;i++){
    observed=observeExecutor(f.configPath);
    if(observed.presence==='LOCAL_PROCESS_PRESENT')break;
    await delay(25);
  }
  assert.equal(observed.presence,'LOCAL_PROCESS_PRESENT');
  assert.equal(observed.phase,'TICK_ENTERED');
  assert.equal(observed.attemptId,f.attemptId);
  assert.equal(child.exitCode,null);
  assert.equal(JSON.parse(readFileSync(f.tick.resultFile,'utf8')).status,'PREVIOUS_TERMINAL');
  const [code]=await completed;
  assert.equal(code,0);
  assert.notEqual(observeExecutor(f.configPath).presence,'LOCAL_PROCESS_PRESENT');
});

test('failed telemetry write does not prevent terminal persistence',async t=>{
  const f=fixture(t);
  const listed={...f.daily,status:'LISTED',participant:{id:f.daily.participantId,client:f.daily.agent},tasks:[]};
  writeFileSync(f.tick.clientScript,'print('+JSON.stringify(JSON.stringify(listed))+')\n',{mode:0o600});
  mkdirSync(f.tick.resultFile+'.progress.tmp',{mode:0o700});
  const child=spawn(process.execPath,['operations/private-community/coop-dd01-tick.mjs','--config',f.config.tickConfigPath,
    '--discover-only','--attempt-id',f.attemptId],{env:{...process.env,DIGITAP_SUPERVISOR_PID:String(process.pid)},stdio:'ignore'});
  const [code]=await once(child,'exit');
  assert.equal(code,0);
  const result=JSON.parse(readFileSync(f.tick.resultFile,'utf8'));
  assert.equal(result.status,'TARGET_NOT_ELIGIBLE');
});
