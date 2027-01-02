import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {StateStore} from '../../operations/connect-01/ale-001/formation-state.mjs';
import {dispatchBetaRecovery} from '../../operations/private-community/coop46-dispatch-beta.mjs';
import {betaRecoveryScope} from '../../operations/private-community/coop-dd01-supervisor.mjs';
import {backupScope,indexReceipt,restored} from '../../operations/private-community/ale-beta-backup.mjs';

function journal(t){
  const root=mkdtempSync(join(realpathSync(tmpdir()),'dd01-native-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  return new StateStore(root);
}
const scope=()=> 'b'.repeat(64);
const index='a'.repeat(64);
const cutoff='2027-01-02 15:00:00.00001';
const capture=['DIRECT_TLS_OK 4','DD01_V12_INDEX '+index+' dump '+scope()+' cutoff_utc '+cutoff+' comments 130',
  'custody_detached','cli_role_revoked_verified_absent','result BACKUP_OK',''].join('\n');
const restore=['DD01_OFFLINE_CATALOG_REHEARSAL_OK','RESTORE_OK '+index+' '+cutoff+
  ' 130 comments 29 ledger 49 tables 21 policies; offline cluster stopped; custody detached',''].join('\n');

test('DD01: no dispatch for expired responder, self-issued scope, added cost or missing cutoff',()=>{
  const now=Date.now();
  const daily={operationAuthority:backupScope,status:'granted',generation:'dd01-v12',startsAt:new Date(now-500).toISOString(),
    expiresAt:new Date(now+3600000).toISOString(),participantId:randomUUID(),activityId:randomUUID(),mandateId:randomUUID(),
    grantedBy:randomUUID(),purpose:'backup-restore',externalInferenceAuthorized:false,additionalCostBRL:0,
    executorQualified:true,revoked:false,costVerified:true,cutoverReconciled:true,privateEncryptedWorkspace:true,
    origin:'https://beta-homolog.digitap.com.br',evidence:'institutional-fixture'};
  const budget={limit:1,used:0,remaining:1,exhausted:false,authorization:{
    participantId:daily.participantId,mandateId:daily.mandateId,expiresAt:daily.expiresAt,additionalCostBRL:0,evidence:daily.evidence}};
  assert.match(betaRecoveryScope(daily,budget,now),/^[a-f0-9]{64}$/);
  for(const change of [{purpose:'responder'},{grantedBy:daily.participantId},{revoked:true},{executorQualified:false},
    {expiresAt:new Date(now).toISOString()},{prepareCommand:['sh']},{cutoverReconciled:false},{origin:'https://digitap.com.br'}])
    assert.throws(()=>betaRecoveryScope({...daily,...change},budget,now));
  assert.throws(()=>betaRecoveryScope(daily,{...budget,authorization:{...budget.authorization,additionalCostBRL:1}},now));
});

test('DD01: hold before reservation, one claim after route recovery, persistent replay-safe receipt',t=>{
  const j=journal(t);
  let captures=0,restores=0,route='HOLD_DIRECT_TRANSPORT';
  const port={preflight:()=>route,capture(){captures++;return indexReceipt(capture);},
    verify(receipt){restores++;return restored(restore,receipt);}};
  assert.equal(dispatchBetaRecovery(j,scope,port).status,'HOLD_DIRECT_TRANSPORT');
  assert.equal(j.read().seq,0);
  route='PREFLIGHT_READY';
  const receipt=dispatchBetaRecovery(j,scope,port);
  assert.equal(receipt.status,'RESTORE_VERIFIED');
  assert.equal(receipt.comments,130);
  assert.deepEqual(dispatchBetaRecovery(new StateStore(j.dir),scope,port),receipt);
  assert.deepEqual([captures,restores],[1,1]);
});

test('DD01: denial at revalidation, missing cleanup, receipt divergence and interruption fail closed',t=>{
  const j=journal(t);
  let checks=0;
  const port={preflight:()=> 'PREFLIGHT_READY',capture(){throw Error('private simulated failure');}};
  assert.throws(()=>dispatchBetaRecovery(j,()=>++checks===1?'one':'two',port),/AUTHORITY_CHANGED/);
  assert.equal(j.read().seq,0);
  for(const removed of ['cli_role_revoked_verified_absent','custody_detached','DD01_V12_INDEX','result BACKUP_OK'])
    assert.throws(()=>indexReceipt(capture.replace(removed,'')),/BACKUP_UNCERTAIN/);
  assert.equal(restored(restore.replace(index,scope()),indexReceipt(capture)),false);
  assert.equal(restored(restore.replace('custody detached','existing mount retained'),indexReceipt(capture)),false);
  assert.equal(dispatchBetaRecovery(j,scope,port).status,'RECOVERY_UNCERTAIN');
  assert.equal(dispatchBetaRecovery(j,scope,port).status,'RECONCILE_BEFORE_RETRY');
  assert.equal(JSON.stringify(j.read()).includes('private simulated failure'),false);
});

test('DD01: revocation after capture preserves the index and never starts a restore',t=>{
  const j=journal(t);
  let revoked=false,starts=0;
  const verify=()=>{if(revoked)throw Error('REVOKED');return scope();};
  const receipt=dispatchBetaRecovery(j,verify,{preflight:()=> 'PREFLIGHT_READY',
    capture(){revoked=true;return indexReceipt(capture);},verify(){starts++;return true;}});
  assert.equal(receipt.status,'RECOVERY_UNCERTAIN');
  assert.equal(j.read().betaRecovery.index,index);
  assert.equal(starts,0);
});

test('DD01: a changed grant at preflight cannot create a claim, even across a second tick',t=>{
  const j=journal(t);
  let ready=0,issued=0;
  const port={preflight(){ready++;return 'PREFLIGHT_READY';},capture(){issued++;throw Error('unexpected');}};
  const grant=()=>{if(ready)throw Error('AUTHORITY_REVOKED');return 'v12';};
  assert.throws(()=>dispatchBetaRecovery(j,grant,port),/AUTHORITY_REVOKED/);
  assert.throws(()=>dispatchBetaRecovery(j,grant,port),/AUTHORITY_REVOKED/);
  assert.equal(issued,0);
  assert.equal(j.read().seq,0);
});

test('DD01: an interrupted reservation blocks issuance even under a replacement grant',t=>{
  const j=journal(t);
  j.commit({...j.read(),betaRecovery:{attemptId:randomUUID(),scope:scope(),status:'BACKUP_CLAIMED'}},'BACKUP_CLAIMED');
  const result=dispatchBetaRecovery(new StateStore(j.dir),()=> 'another', {
    preflight:()=>assert.fail('unexpected preflight'),capture:()=>assert.fail('duplicate capture')});
  assert.deepEqual(result,{status:'RECONCILE_BEFORE_RETRY',phase:'BACKUP_CLAIMED'});
});

test('DD01: no restore receipt without exact snapshot, index, shutdown and isolated SQL rehearsal',()=>{
  const receipt=indexReceipt(capture);
  for(const [a,b] of [[cutoff,'2026-12-30 17:49:26'],['130 comments','61 comments'],
    ['offline cluster stopped','pending shutdown'],['DD01_OFFLINE_CATALOG_REHEARSAL_OK',''],['29 ledger','28 ledger']])
    assert.equal(restored(restore.replace(a,b),receipt),false);
  assert.throws(()=>indexReceipt(capture.replace('130','61')),/BACKUP_UNCERTAIN/);
  assert.throws(()=>indexReceipt(capture+capture),/BACKUP_UNCERTAIN/);
});
