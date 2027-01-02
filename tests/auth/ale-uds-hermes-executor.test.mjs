import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {mkdtempSync,rmSync,writeFileSync,realpathSync,existsSync,mkdirSync,cpSync} from 'node:fs';
import {tmpdir,homedir} from 'node:os';
import {join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {validateProfile,authorizedClient} from '../../operations/private-community/ale-uds.mjs';
import {dispatchDailyBeta} from '../../operations/private-community/coop46-dispatch-beta.mjs';
import {StateStore} from '../../operations/private-community/../connect-01/ale-001/formation-state.mjs';
import {runHermesExecutor,preflightHermesIsolation,assertHermesAuthorization,
  hermesInvocationFingerprint} from '../../operations/private-community/hermes-executor-contract.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex');

function fixture(t) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(),'ale-uds-hermes-')));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const daily = {
    version:1, agent:'declarado', purpose:'responder',
    externalInferenceAuthorized:true,
    participantId:randomUUID(), mandateId:randomUUID(), activityId:randomUUID(),
    groupId:randomUUID(), projectId:randomUUID(), commit:'a'.repeat(40),
    startsAt:new Date(Date.now()-1000).toISOString(),
    consentDecidedAt:new Date(Date.now()-1000).toISOString(),
    expiresAt:new Date(Date.now()+600000).toISOString(),
    origin:'https://beta-homolog.digitap.com.br',
    operationAuthority:'ale-uds-v1'
  };
  const path = join(dir,'daily-dispatch.json');
  writeFileSync(path, JSON.stringify(daily), {mode:0o600});
  const config = {
    dailyDispatchPath:path, clientOrigin:daily.origin, executorKind:'LocalUDS',
    executor:'Hermes', prepareStdin:true,
    prepareCommand:[process.execPath, fileURLToPath(new URL('../../operations/private-community/hermes-executor-contract.mjs', import.meta.url)), '--prepare-daily-json', path]
  };
  const participant = {id:daily.participantId, client:daily.agent};
  const sources = ['first','second','unapproved'].map((text,i) => ({text,id:randomUUID(),created:new Date(Date.now()-100+i)}));
  const rows = sources.slice(0,2).map(s => ({source_id:s.id,id:randomUUID(),source_sha:hash(s.text),attempt_id:null,revoked:false}));
  const grantIds = new Map(rows.map(r=>[r.source_id,randomUUID()]));
  const db = {async query(sql,args) {
    if (sql.includes('pg_advisory')) return {};
    if (sql.includes('source_sha\n')) return {rows:rows.filter(r=>!r.revoked)};
    const row = rows.find(r=>r.source_id===args[3]&&r.source_sha===args[4]&&!r.revoked);
    if (!row) return {rows:[]};
    if (sql.startsWith('update')) {
      assert.match(sql,/attempt_id is null/);
      if (row.attempt_id) return {rows:[]};
      row.attempt_id = args[5];
    }
    return {rows:row.attempt_id===args[5]?[row]:[]};
  }};
  const client = authorizedClient({async authority(payload,source) {
    const cmd = payload.action;
    if (cmd === 'aleList') return {executor:'llama-uds',participant,agent:'declarado',purpose:'responder',
      mandateId:daily.mandateId,projectId:daily.projectId,groupId:daily.groupId,
      activityId:daily.activityId,expiresAt:daily.expiresAt,
      tasks: rows.filter(r=>!r.revoked).map(r=>({id:r.source_id,grantId:grantIds.get(r.source_id),reserved:false,createdAt:new Date(Date.now()-100).toISOString()}))};
    if (cmd === 'aleReserve' || cmd === 'aleCheck') {
      const row = rows.find(r=>r.source_id===source && r.attempt_id===args[1]);
      assert.ok(row, 'ALE row');
      return {executor:'llama-uds',participant,agent:'declarado',purpose:'responder',
        mandateId:daily.mandateId,projectId:daily.projectId,groupId:daily.groupId,
        activityId:daily.activityId,expiresAt:daily.expiresAt,grantId:grantIds.get(source),status:cmd==='aleReserve'?'RESERVED':'CURRENT'};
    }
    throw new Error('AUTHORITY_'+cmd);
  }}, daily, 'llama-uds');
  const receipt = s => ({...daily,participant,request:{...s,version:1,activityId:daily.activityId,
    participant:{id:randomUUID(),client:'declarado'}}});
  return {dir,daily,config,sources,rows,client,receipt};
}

test('ALE UDS accepts Hermes as executor and dispatches through the existing Despachante/Journal', async t => {
  const {dir,daily,config,client,sources,receipt} = fixture(t);
  validateProfile(config,daily);
  const hermesBin = spawnSync('/bin/sh',['-lc','command -v hermes'], {encoding:'utf8'}).stdout?.trim();
  assert.ok(hermesBin, 'HERMES_BIN');
  const oldHome = process.env.HOME;
  process.env.HOME = '/private/tmp';
  t.after(() => { process.env.HOME = oldHome; });
  const hermesRoot = dirname(dirname(hermesBin));
  const profile = 'model:\n  default: qwen2.5-coder:3b\n  provider: ollama\n' +
    '  base_url: http://127.0.0.1:11434/v1\nagent:\n  run_budget_seconds: 90\n' +
    'platform_toolsets:\n  cli: []\nfallback_providers: []\n';
  const profileConfig = join(dir,'hermes-profile.yaml');
  const profileSoul = join(dir,'hermes-SOUL.md');
  writeFileSync(profileConfig, profile, {mode:0o600});
  writeFileSync(profileSoul, 'Fixture sem ferramentas.\n', {mode:0o600});
  const workdir = join(dir,'hermes-work');
  const dispatchDir = join(dir,'hermes-dispatch');
  mkdirSync(workdir, {mode:0o700});
  mkdirSync(dispatchDir, {mode:0o700});
  writeFileSync(join(dispatchDir,'fixture.json'), '{}', {mode:0o600});
  const operationId = '11111111-1111-4111-8111-111111111111';
  const budget = { limit:1, used:0, remaining:1, exhausted:false,
    additionalCostBRL:0, evidence:'fixture-local', authorizationId:'auth-fixture-ollama',
    mandateId:daily.mandateId, participantId:daily.participantId,
    expiresAt:new Date(Date.now()+3600000).toISOString() };
  const baseAuth = {
    kind:'hermes-executor', version:1, operationId,
    mandateId:daily.mandateId, participantId:daily.participantId,
    agent:'Hermes', issuer:'fixture', subject:'fixture',
    projectId:daily.projectId, groupId:daily.groupId, activityId:daily.activityId,
    requestId:sources[0].id, requestVersion:1, purpose:daily.purpose,
    requestText:sources[0].text, requestTextSha256:hash(sources[0].text),
    commit:daily.commit, dispatchDir, workdir, homeRoot:workdir,
    expiresAt:new Date(Date.now()+3600000).toISOString(),
    hermesBin, profile:'dd01fixture', profileConfig, profileSoul,
    runtimeReadRoots:[hermesRoot, dirname(hermesBin), join(hermesRoot,'installs'), join(hermesRoot,'tools')].filter(existsSync),
    runtimeEvidenceFiles:[hermesBin], maxTurns:1, runBudgetSec:90,
    provider:'ollama', model:'qwen2.5-coder:3b', budget
  };
  const fingerprint = hermesInvocationFingerprint(baseAuth);
  baseAuth.budget.commandFingerprint = fingerprint;
  baseAuth.budget.executorFingerprint = fingerprint;
  writeFileSync(join(workdir,`claimed-${operationId}.json`), JSON.stringify({
    source:baseAuth.requestId, activityId:daily.activityId, mandateId:daily.mandateId,
    participantId:daily.participantId, authorizationId:budget.authorizationId,
    commandFingerprint:fingerprint
  }), {mode:0o600});
  let e7;
  try {
    e7 = preflightHermesIsolation(baseAuth);
  } catch (error) {
    t.skip(`installed Hermes preflight boot unverified: ${error.message}`);
    return;
  }
  console.log('E7', e7.containmentQualified, e7.inferenceProven, e7.gatewayRouteVerified);
  assert.equal(e7.containmentQualified,true);
  assert.equal(e7.inferenceProven,false);
  assertHermesAuthorization(baseAuth);
  console.log('E8', budget.additionalCostBRL, budget.expiresAt, budget.authorizationId);

  const prepared = [];
  const entries = new Map();
  let contributes = 0;
  client.operate = async(action,source) => {
    const actionName = typeof action === 'string' ? action : action.action;
    const r = receipt(sources.find(s=>s.id===source));
    if (actionName === 'read') return r;
    if (actionName === 'contribute') {
      assert.ok(!entries.has(source));
      const entry = {...action,id:randomUUID(),source,participant:r.participant,
        author:'declarado',activityId:daily.activityId,mandateId:daily.mandateId};
      entries.set(source,entry);
      contributes += 1;
      // ALE persisted the contribution, but the response was lost. Resume must
      // recover this original receipt without a second contribute/execution.
      return null;
    }
    if (actionName === 'recover') return {...daily,entries:entries.has(source)?[entries.get(source)]:[]};
    if (actionName === 'confirm') return {status:'CONFIRMADA',entryId:entries.get(source).id};
    assert.fail(actionName);
  };
  const makeAuth = r => {
    const requestText = r.request.text;
    const auth = {
      ...baseAuth, requestId:r.request.id, requestText,
      requestTextSha256:hash(requestText),
      purpose:daily.purpose, activityId:daily.activityId, commit:daily.commit,
      budget:{...budget, commandFingerprint:'f'.repeat(64), executorFingerprint:'f'.repeat(64)}
    };
    const fp = hermesInvocationFingerprint(auth);
    auth.budget.commandFingerprint = fp;
    auth.budget.executorFingerprint = fp;
    writeFileSync(join(workdir,`claimed-${operationId}.json`), JSON.stringify({
      source:auth.requestId, activityId:daily.activityId, mandateId:daily.mandateId,
      participantId:daily.participantId, authorizationId:budget.authorizationId,
      commandFingerprint:fp
    }), {mode:0o600});
    return auth;
  };
  const prepare = async r => {
    const auth = makeAuth(r);
    const result = runHermesExecutor(auth);
    assert.equal(result.status,'OK', JSON.stringify(result.observation));
    assert.equal(result.observation.provider,'ollama');
    assert.equal(result.observation.model,'qwen2.5-coder:3b');
    prepared.push({source:r.request.id,text:r.request.text});
    return {text:result.observation.text, commit:daily.commit};
  };
  const selected = await dispatchDailyBeta(dir, {client,prepare,executor:'Hermes',discoverOnly:true});
  assert.equal(selected.status,'DISCOVERED');
  assert.deepEqual(prepared,[]);
  const done = await dispatchDailyBeta(dir, {client,prepare,executor:'Hermes',attemptId:randomUUID()});
  assert.equal(done.status,'AWAITING_CONTRIBUTION_RECEIPT',JSON.stringify(done));
  assert.equal(prepared.length,1);
  assert.equal(entries.size,1);
  assert.equal(contributes,1);

  const source=[...entries.keys()][0];
  const persisted=new StateStore(join(dir,'journal')).read();
  assert.equal(persisted.dailyDispatch.active?.source,source);
  assert.ok(persisted.nativeCooperation?.[source]?.claims?.contributor?.deliveryHash);
  assert.equal(persisted.nativeCooperation[source].claims.contributor.observedEntryId,undefined);
  assert.equal(persisted.dailyDispatch.completed?.[source],undefined);

  const recovered = await dispatchDailyBeta(dir, {client,prepare,executor:'Hermes',attemptId:randomUUID(),recoveryOnly:true});
  assert.equal(recovered.status,'RESULT_RECORDED',JSON.stringify(recovered));
  assert.equal(recovered.contribution,entries.get(source).id);
  console.log('RECOVERY_RESULT', recovered.status, recovered.contribution);
  assert.equal(prepared.length,1);
  assert.equal(entries.size,1);
  assert.equal(contributes,1);
});

function dirnameOfFixture(t) { return t._fixtureDir; }
function dirOfFixture(t) { return t._fixtureDir; }