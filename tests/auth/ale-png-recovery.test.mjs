import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';
import { dispatchDailyPng } from '../../operations/private-community/coop46-dispatch-beta.mjs';

function fixture(t) {
  const dir=mkdtempSync(join(realpathSync(tmpdir()),'png-recovery-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const origin='https://127.0.0.1:3215';
  const daily={origin,agent:'declarado',purpose:'responder',externalInferenceAuthorized:false,
    operationAuthority:'ale-png-v1',mandateId:randomUUID(),participantId:randomUUID(),
    startsAt:new Date(Date.now()-1000).toISOString(),expiresAt:new Date(Date.now()+600000).toISOString()};
  const store=new StateStore(join(dir,'journal'));
  const task={source:randomUUID(),attemptId:randomUUID(),mandateId:daily.mandateId,
    baseCommit:'a'.repeat(40),sha256:'b'.repeat(64)};
  const run=client=>dispatchDailyPng(dir,{ daily, client, attemptId:randomUUID(),recoveryOnly:true,
    config:{executorKind:'PNGDaily',clientOrigin:origin,declaration:{provider:'digitap-png'}} });
  return {store,task,run};
}

test('recovery-only without a prior attempt does not list or reserve',async t=>{
  const {run}=fixture(t);
  assert.equal((await run({authority(){assert.fail('remote action');}})).status,'RECOVERY_NOT_ELIGIBLE');
});

test('reserving recovery verifies the original attempt without fetching or reserving',async t=>{
  const {store,task,run}=fixture(t);
  store.commit({...store.read(),pngDaily:{...task,status:'reserving'}},'PNG_RESERVATION_INTENT');
  const result=await run({async authority(op){
    assert.equal(op.action,'pngRecover');
    assert.equal(op.attempt,task.attemptId);
    return {...task,attempt:task.attemptId,status:'AUSENTE'};
  }});
  assert.equal(result.status,'PNG_RESERVATION_RECOVERY_READY');
  assert.equal(store.read().pngDaily.status,'reserving');
});

test('executing with no prepared result reconciles read-only and holds',async t=>{
  const {store,task,run}=fixture(t);
  store.commit({...store.read(),pngDaily:{...task,status:'executing'}},'PNG_BUILD_STARTED');
  const result=await run({async authority(op){
    assert.equal(op.action,'pngRecover');
    return {...task,attempt:task.attemptId,status:'AUSENTE'};
  }});
  assert.equal(result.status,'TICK_UNCERTAIN');
  assert.equal(store.read().pngDaily.status,'executing');
});
