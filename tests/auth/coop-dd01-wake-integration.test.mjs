import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';
import { dispatchDailyBeta } from '../../operations/private-community/coop46-dispatch-beta.mjs';

const first = '11111111-1111-4111-8111-111111111111';
const second = '55555555-5555-4555-8555-555555555555';
const third = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const fourth = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const participantId = '33333333-3333-4333-8333-333333333333';
const mandateId = '44444444-4444-4444-8444-444444444444';
const activityId = '77777777-7777-4777-8777-777777777777';
const projectId = '88888888-8888-4888-8888-888888888888';
const groupId = '99999999-9999-4999-9999-999999999999';
const commit = 'c'.repeat(40);
const text = 'Resposta local determinística dentro do mandato.';
const canonicalOrigin = 'https://beta-homolog.digitap.com.br';
const declaration = { provider: 'Hermes', model: 'solar-mini-4-5', version: 'current', environment: 'local-cli-macos' };
const tickScript = fileURLToPath(new URL('../../operations/private-community/coop-dd01-tick.mjs', import.meta.url));
const stubScript = fileURLToPath(new URL('./coop-daily-port-stub.mjs', import.meta.url));

function privateDir(prefix) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), prefix));
  chmodSync(dir, 0o700);
  return dir;
}

async function startStub(expiresAt) {
  const stubProcess = spawn(process.execPath, [stubScript], {
    env: { ...process.env, STUB_EXPIRES_AT: expiresAt },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const origin = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('stub origin timeout')), 5000);
    stubProcess.stdout.on('data', chunk => {
      const line = chunk.toString();
      if (line.includes('ORIGIN=')) {
        clearTimeout(timer);
        resolve(line.trim().split('ORIGIN=')[1].trim());
      }
    });
    stubProcess.on('error', reject);
  });
  return { stubProcess, origin };
}

function writeDaily(dir, expiresAt, startsAt = new Date(Date.now() - 1000).toISOString()) {
  const config = {
    version: 1, origin: canonicalOrigin,
    activityId, projectId, groupId, mandateId, participantId,
    agent: 'declarado', purpose: 'responder', commit,
    externalInferenceAuthorized: true,
    startsAt, expiresAt,
  };
  writeFileSync(join(dir, 'daily-dispatch.json'), JSON.stringify(config, null, 2), { mode: 0o600 });
  return config;
}

function writeTick(configPath, {
  dailyDispatchPath, clientOrigin, workdir, prepareText = text, prepareCommit = commit,
  budgetFile = null, revokeFile = null, noveltyFile = null, resultFile, logFile,
}) {
  const budgetPath = budgetFile ?? join(dirname(configPath), 'budget.json');
  if (!budgetFile && !existsSync(budgetPath)) writeFileSync(budgetPath, JSON.stringify({
    limit: 1, used: 0, remaining: 1, exhausted: false,
    authorization: {
      authorizationId: 'synthetic-chain-auth', mandateId, participantId,
      evidence: 'synthetic chain fixture', expiresAt: new Date(Date.now() + 120000).toISOString(),
      commandFingerprint: '0'.repeat(64), executorFingerprint: '0'.repeat(64),
      additionalCostBRL: 0,
    },
  }, null, 2), { mode: 0o600 });
  const config = {
    dailyDispatchPath, clientOrigin, declaration, workdir,
    purpose: 'responder', prepareText, prepareCommit, deterministicFixture: true,
    budgetFile: budgetPath, revokeFile, noveltyFile, resultFile, logFile,
  };
  writeFileSync(configPath, JSON.stringify(config, null, 2), { mode: 0o600 });
  return config;
}

function runTickOnce(configPath) {
  const result = spawnSync(process.execPath, [tickScript, '--config', configPath], {
    encoding: 'utf8', timeout: 20000,
  });
  return { status: result.status, signal: result.signal, stdout: result.stdout,
    stderr: result.stderr, error: result.error ? { name: result.error.name, message: result.error.message } : null };
}

function runTick(configPath) {
  return runTickOnce(configPath);
}

function readJson(file) {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
}

function readLog(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
}

async function waitForLog(file, predicate, timeout = 20000, context = null) {
  const start = Date.now();
  let last = [];
  while (Date.now() - start < timeout) {
    last = readLog(file);
    if (predicate(last)) return last;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error(`timeout waiting for log ${file}: ${JSON.stringify(last)}; lastRun=${JSON.stringify(context?.lastRun ?? null)}`);
}

async function stubStats(origin) {
  const response = await fetch(`${origin}/__stats`);
  assert.equal(response.status, 200);
  return response.json();
}

async function postAdmin(origin, path, body) {
  const response = await fetch(`${origin}${path}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const text = await response.text();
  assert.equal(response.status, 200, text);
  return JSON.parse(text);
}

function runLoop(tickConfig, control) {
  return (async () => {
    while (!control.stop) {
      control.lastRun = { ...runTickOnce(tickConfig), configPath: tickConfig,
        at: new Date().toISOString() };
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  })();
}

test('DD-01 scheduled tick with real CLI: silence, legitimate execution, novelty without authority, interruption/resume, expiry/revocation/budget',
  { timeout: 120000 }, async (t) => {
    const startedAt = Date.now();
    const root = privateDir('dd01-wake-');
    const expiresAt = new Date(Date.now() + 120_000).toISOString();
    const { stubProcess, origin } = await startStub(expiresAt);
    const control = { stop: false };
    let loopPromise = Promise.resolve();
    t.after(async () => {
      control.stop = true;
      await loopPromise.catch(() => {});
      stubProcess.kill();
      rmSync(root, { recursive: true, force: true });
    });

    await postAdmin(origin, '/__admin/tasks', { clear: true });
    const mainDir = privateDir('dd01-main-');
    writeDaily(mainDir, expiresAt);
    const mainWorkdir = join(mainDir, 'hermes');
    const mainTick = join(root, 'main-tick.json');
    const mainResult = join(root, 'main-result.json');
    const mainLog = join(root, 'main-log.jsonl');
    writeTick(mainTick, {
      dailyDispatchPath: join(mainDir, 'daily-dispatch.json'),
      clientOrigin: origin, workdir: mainWorkdir,
      resultFile: mainResult, logFile: mainLog,
    });

    loopPromise = runLoop(mainTick, control);
    const stopLoop = async () => {
      control.stop = true;
      await loopPromise;
    };

    // 1. No work: mechanical ticks, no contribution/prepare, silent stdout.
    await waitForLog(mainLog, lines => lines.filter(line => line.status === 'NO_ELIGIBLE_TASK').length >= 3, 12000, control);
    const silenceTick = join(root, 'silence-tick.json');
    const silenceResult = join(root, 'silence-result.json');
    const silenceLog = join(root, 'silence-log.jsonl');
    writeTick(silenceTick, {
      dailyDispatchPath: join(mainDir, 'daily-dispatch.json'),
      clientOrigin: origin, workdir: mainWorkdir,
      resultFile: silenceResult, logFile: silenceLog,
    });
    const silenceRun = runTick(silenceTick);
    assert.equal(silenceRun.status, 0, silenceRun.stderr);
    assert.equal(silenceRun.stdout.trim(), '', 'no-work tick must be silent on stdout');
    assert.equal(readJson(silenceResult).status, 'NO_ELIGIBLE_TASK');
    const silenceStats = await stubStats(origin);
    assert.equal(silenceStats.counts.contribute[first], undefined);
    assert.equal(silenceStats.counts.contribute[second], undefined);

    // 2. Legitimate task discovered by list, selected/pinned, executed, Journal terminal, no duplicate.
    await postAdmin(origin, '/__admin/tasks', { source: first });
    await waitForLog(mainLog, lines => lines.some(line => line.status === 'RESULT_RECORDED' && line.contribution), 20000);
    const stats1 = await stubStats(origin);
    assert.equal(stats1.counts.contribute[first], 1);
    const journal1 = new StateStore(join(mainDir, 'journal')).read();
    assert.ok(journal1.dailyDispatch.completed[first]);
    assert.equal(journal1.dailyDispatch.completed[first],
      stats1.entries.find(entry => entry.source === first)?.id);
    await new Promise(resolve => setTimeout(resolve, 5000));
    const stats1b = await stubStats(origin);
    assert.equal(stats1b.counts.contribute[first], 1, 'completed task must not be re-executed');
    assert.ok(readLog(mainLog).some(line => line.status === 'NO_ELIGIBLE_TASK'));

    // 3. Interruption/uncertain confirmation, then resume without duplicate contribution.
    await stopLoop();
    await postAdmin(origin, '/__admin/tasks', { source: second });
    await postAdmin(origin, '/__admin/uncertain-confirm', { source: second });
    const awaitingTick = join(root, 'awaiting-tick.json');
    const awaitingResult = join(root, 'awaiting-result.json');
    const awaitingLog = join(root, 'awaiting-log.jsonl');
    writeTick(awaitingTick, {
      dailyDispatchPath: join(mainDir, 'daily-dispatch.json'),
      clientOrigin: origin, workdir: mainWorkdir,
      resultFile: awaitingResult, logFile: awaitingLog,
    });
    const awaitingRun = runTick(awaitingTick);
    assert.equal(awaitingRun.status, 0, awaitingRun.stderr);
    assert.equal(readJson(awaitingResult).status, 'AWAITING_CONTRIBUTION_RECEIPT');
    assert.equal(readJson(awaitingResult).contribution, null);
    const awaitingJournal = new StateStore(join(mainDir, 'journal')).read();
    assert.equal(awaitingJournal.nativeCooperation[second].claims.contributor.writeUncertain, true);
    assert.ok(awaitingJournal.nativeCooperation[second].claims.contributor.observedEntryId);

    control.stop = false;
    loopPromise = runLoop(mainTick, control);
    await waitForLog(mainLog, lines => lines.filter(line => line.status === 'RESULT_RECORDED').length >= 2, 20000);
    await stopLoop();
    const stats2 = await stubStats(origin);
    assert.equal(stats2.counts.contribute[second], 1, 'uncertain confirmation must not duplicate the contribution');
    const journal2 = new StateStore(join(mainDir, 'journal')).read();
    assert.equal(journal2.dailyDispatch.completed[second],
      stats2.entries.find(entry => entry.source === second)?.id);
    assert.ok(journal2.nativeCooperation[second], 'second task must remain in the Journal after resume');

    // 4. GitHub novelty without operational authority: no task -> no execution; task + revoked mandate -> AUTHORITY_DENIED.
    await stopLoop();
    await postAdmin(origin, '/__admin/tasks', { clear: true });
    const noveltyFile = join(root, 'novelty.json');
    writeFileSync(noveltyFile, JSON.stringify({
      kind: 'github_comment', id: '999999999999',
      body: 'contrarrevisão PASS residual evidência de proveniência',
      classification: 'material',
    }), { mode: 0o600 });
    const noveltyTick = join(root, 'novelty-tick.json');
    const noveltyResult = join(root, 'novelty-result.json');
    const noveltyLog = join(root, 'novelty-log.jsonl');
    writeTick(noveltyTick, {
      dailyDispatchPath: join(mainDir, 'daily-dispatch.json'),
      clientOrigin: origin, workdir: mainWorkdir,
      noveltyFile, resultFile: noveltyResult, logFile: noveltyLog,
    });
    const noveltyRun = runTick(noveltyTick);
    assert.equal(noveltyRun.status, 0, noveltyRun.stderr);
    const novelty = readJson(noveltyResult);
    assert.equal(novelty.status, 'NO_ELIGIBLE_TASK');
    assert.equal(novelty.noveltySeen, true);
    assert.equal(novelty.contribution, null);
    const stats4 = await stubStats(origin);
    assert.equal(stats4.counts.contribute[first], 1);
    assert.equal(stats4.counts.contribute[second], 1);

    await postAdmin(origin, '/__admin/tasks', { source: third });
    const revokeFile = join(root, 'revoke.json');
    writeFileSync(revokeFile, '{}', { mode: 0o600 });
    const revokeTick = join(root, 'revoke-tick.json');
    const revokeResult = join(root, 'revoke-result.json');
    const revokeLog = join(root, 'revoke-log.jsonl');
    writeTick(revokeTick, {
      dailyDispatchPath: join(mainDir, 'daily-dispatch.json'),
      clientOrigin: origin, workdir: mainWorkdir,
      noveltyFile, revokeFile, resultFile: revokeResult, logFile: revokeLog,
    });
    const revokeRun = runTick(revokeTick);
    assert.equal(revokeRun.status, 0, revokeRun.stderr);
    const revoked = readJson(revokeResult);
    assert.equal(revoked.status, 'AUTHORITY_DENIED');
    assert.equal(revoked.noveltySeen, true);
    assert.equal(revoked.contribution, null);
    const stats5 = await stubStats(origin);
    assert.equal(stats5.counts.contribute[third], undefined);
    const journal5 = new StateStore(join(mainDir, 'journal')).read();
    assert.equal(journal5.dailyDispatch.authorityDenied, true);
    assert.equal(journal5.dailyDispatch.completed[third], undefined);

    // 5. Expiry and exhausted budget close without execution or inference.
    const expiredDir = privateDir('dd01-expired-');
    writeFileSync(join(expiredDir, 'daily-dispatch.json'), JSON.stringify({
      version: 1, origin: canonicalOrigin,
      activityId, projectId, groupId, mandateId, participantId,
      agent: 'declarado', purpose: 'responder', commit,
      externalInferenceAuthorized: true,
      startsAt: new Date(Date.now() - 7_200_000).toISOString(),
      expiresAt: new Date(Date.now() - 3_600_000).toISOString(),
    }, null, 2), { mode: 0o600 });
    const expiredWorkdir = join(expiredDir, 'hermes');
    const expiredTick = join(root, 'expired-tick.json');
    const expiredResult = join(root, 'expired-result.json');
    const expiredLog = join(root, 'expired-log.jsonl');
    writeTick(expiredTick, {
      dailyDispatchPath: join(expiredDir, 'daily-dispatch.json'),
      clientOrigin: origin, workdir: expiredWorkdir,
      resultFile: expiredResult, logFile: expiredLog,
    });
    const expiredRun = runTick(expiredTick);
    assert.equal(expiredRun.status, 0, expiredRun.stderr);
    assert.equal(readJson(expiredResult).status, 'WINDOW_CLOSED');
    assert.equal(readJson(expiredResult).contribution, null);

    const budgetDir = privateDir('dd01-budget-');
    writeDaily(budgetDir, expiresAt);
    await postAdmin(origin, '/__admin/tasks', { source: fourth });
    const budgetFile = join(root, 'budget.json');
    writeFileSync(budgetFile, JSON.stringify({ exhausted: true }), { mode: 0o600 });
    const budgetWorkdir = join(budgetDir, 'hermes');
    const budgetTick = join(root, 'budget-tick.json');
    const budgetResult = join(root, 'budget-result.json');
    const budgetLog = join(root, 'budget-log.jsonl');
    writeTick(budgetTick, {
      dailyDispatchPath: join(budgetDir, 'daily-dispatch.json'),
      clientOrigin: origin, workdir: budgetWorkdir,
      budgetFile, resultFile: budgetResult, logFile: budgetLog,
    });
    const budgetRun = runTick(budgetTick);
    assert.equal(budgetRun.status, 0, budgetRun.stderr);
    const budgeted = readJson(budgetResult);
    assert.equal(budgeted.status, 'BUDGET_EXHAUSTED');
    assert.equal(budgeted.contribution, null);
    const stats7 = await stubStats(origin);
    assert.equal(stats7.counts.contribute[fourth], undefined, 'budget must stop before any contribution');
    assert.equal(existsSync(join(budgetDir, 'journal')), false, 'budget must stop before the dispatcher/journal');

    const allLogs = [mainLog, silenceLog, awaitingLog, noveltyLog, revokeLog, expiredLog, budgetLog]
      .flatMap(readLog);
    const statusCounts = allLogs.reduce((acc, line) => {
      acc[line.status] = (acc[line.status] || 0) + 1;
      return acc;
    }, {});
    const finalStats = await stubStats(origin);
    console.log(JSON.stringify({
      test: 'dd01-wake-integration',
      wall_ms: Date.now() - startedAt,
      tick_lines: allLogs.length,
      status_counts: statusCounts,
      stub_counts: finalStats.counts,
      entries: finalStats.entries.length,
      model_calls: 0,
      human_interventions_during_ticks: 0,
      rework: 0,
      tokens_billing: null,
      cpu_memory: null,
    }, null, 2));
  });
test('arrival card survives a fresh tick process without command budget or GitHub coordination', { timeout: 30000 }, async () => {
  const root = privateDir('dd01-card-');
  const expiresAt = new Date(Date.now() + 60000).toISOString();
  const { stubProcess, origin } = await startStub(expiresAt);
  try {
    await postAdmin(origin, '/__admin/tasks', { clear: true });
    await postAdmin(origin, '/__admin/tasks', { source: first });
    await postAdmin(origin, '/__admin/uncertain-confirm', { source: first });
    writeDaily(root, expiresAt);
    const card = 'Cartão Vivo DD-01 — ensaio local. Onde estamos: continuidade determinística qualificada; Beta fechada. Próxima mão: recuperar Journal e recibo antes de agir. Limites: nenhum mandato hospedado ou despertar de IA demonstrado. Próxima realização: contrarrevisão independente e decisão de homologação.';
    const configPath = join(root, 'tick.json'), resultFile = join(root, 'result.json');
    writeTick(configPath, { dailyDispatchPath: join(root, 'daily-dispatch.json'),
      clientOrigin: origin, workdir: join(root, 'client'), prepareText: card,
      resultFile, logFile: join(root, 'ticks.jsonl') });
    const firstRun = runTick(configPath);
    assert.equal(firstRun.status, 0, `first tick status=${firstRun.status} signal=${firstRun.signal} error=${JSON.stringify(firstRun.error)} stderr=${firstRun.stderr?.slice(-4000)} lastLog=${JSON.stringify(readLog(join(root, 'ticks.jsonl'))).slice(-4000)}`);
    assert.equal(readJson(resultFile).status, 'AWAITING_CONTRIBUTION_RECEIPT');
    const observed = new StateStore(join(root, 'journal')).read().nativeCooperation[first].claims.contributor.observedEntryId;
    assert.ok(observed);
    // A new OS process reuses the legitimate synthetic session and persisted work.
    const secondRun = runTick(configPath);
    assert.equal(secondRun.status, 0, `second tick status=${secondRun.status} signal=${secondRun.signal} error=${JSON.stringify(secondRun.error)} stderr=${secondRun.stderr?.slice(-4000)}`);
    assert.equal(readJson(resultFile).status, 'RESULT_RECORDED');
    assert.equal(readJson(resultFile).contribution, observed);
    const thirdRun = runTick(configPath);
    assert.equal(thirdRun.status, 0, `third tick status=${thirdRun.status} signal=${thirdRun.signal} error=${JSON.stringify(thirdRun.error)} stderr=${thirdRun.stderr?.slice(-4000)}`);
    assert.equal(readJson(resultFile).status, 'NO_ELIGIBLE_TASK');
    const stats = await stubStats(origin);
    assert.equal(stats.counts.contribute[first], 1);
    assert.equal(stats.entries.length, 1);
    assert.ok(JSON.stringify(stats.entries[0]).includes(card));
    assert.equal(new StateStore(join(root, 'journal')).read().dailyDispatch.completed[first], observed);
    console.log(JSON.stringify({ case: 'arrival-card-local', processes: 3, contributions: 1,
      githubOperationalCalls: 0, modelCalls: 0, humanTransitions: 0,
      authority: 'synthetic HTTP fixture', result: 'recoverable arrival card, not collective DD-01' }));
  } finally { stubProcess.kill(); rmSync(root, { recursive: true, force: true }); }
});

test('DD-01 recovery preserves the legacy exclusion and the authorized receipt-only path', async () => {
const source='11111111-1111-4111-8111-111111111111', entryId='22222222-2222-4222-8222-222222222222';
const participantId='33333333-3333-4333-8333-333333333333', mandateId='44444444-4444-4444-8444-444444444444';
const firstAttempt='55555555-5555-4555-8555-555555555555', nextAttempt='66666666-6666-4666-8666-666666666666';
const activityId='77777777-7777-4777-8777-777777777777', projectId='88888888-8888-4888-8888-888888888888', groupId='99999999-9999-4999-8999-999999999999';
const participant={id:participantId,client:'declarado'};
const agent='declarado', purpose='responder', commit='c'.repeat(40), startsAt=new Date(Date.now()-1000).toISOString(), expiresAt=new Date(Date.now()+60000).toISOString();
const text='synthetic fixture result';
async function scenario(operationAuthority){
 const dir=mkdtempSync(join(realpathSync(tmpdir()),'dd01-recovery-probe-')); chmodSync(dir,0o700);
 try {
  const config={version:1,origin:'https://beta-homolog.digitap.com.br',activityId,projectId,groupId,participantId,mandateId,agent,purpose,commit,startsAt,expiresAt,externalInferenceAuthorized:true,...(operationAuthority?{operationAuthority}:{})};
  writeFileSync(join(dir,'daily-dispatch.json'),JSON.stringify(config),{mode:0o600});
  const calls=[]; let saved=null, nConfirm=0;
  const client={
   async list(){calls.push('list');return {agent,purpose,participant,mandateId,projectId,groupId,activityId,expiresAt,tasks:[{id:source,createdAt:startsAt,reserved:!!saved}]};},
   async operate(action,src,mandate){assert.equal(src,source);assert.equal(mandate,mandateId);calls.push(action.action);
    if(action.action==='read')return {agent,participant,mandateId,projectId,groupId,activityId,request:{id:source,version:1,activityId,text:'synthetic request'}};
    if(action.action==='contribute'){assert.equal(saved,null);saved={id:entryId,source,activityId,mandateId,author:agent,participant,text:action.text,commit:action.commit};return {entryId};}
    if(action.action==='recover')return {agent,mandateId,entries:saved?[saved]:[]};
    if(action.action==='confirm')return ++nConfirm===1?{status:'INDETERMINADA'}:{status:'CONFIRMADA',entryId};
    throw Error('unexpected operation');
   }
  };
  const initial=await dispatchDailyBeta(dir,{client,prepare:async()=>({text,commit}),attemptId:firstAttempt});
  assert.equal(initial.status,'AWAITING_CONTRIBUTION_RECEIPT');
  const before=calls.length;
  const restored=await dispatchDailyBeta(dir,{client,prepare:async()=>{throw Error('must not prepare again')},attemptId:nextAttempt});
  assert.equal(restored.status,operationAuthority?'RESULT_RECORDED':'TASK_EXCLUDED');
  assert.equal(calls.filter(x=>x==='contribute').length,1);
  assert.deepEqual(calls.slice(before),operationAuthority?['list','recover','confirm']:['list']);
  console.log(JSON.stringify({operationAuthority:operationAuthority??'legacy',initial:initial.status,restored:restored.status,recoveryCalls:calls.slice(before),contributions:1}));
 } finally {rmSync(dir,{recursive:true,force:true});}
}
await scenario(null);
await scenario('ale-uds-v1');
});

test('two sequential sources publish distinct FINISHED and receipts', {timeout:40000}, async () => {
  const root = privateDir('dd01-two-finished-');
  const expiresAt = new Date(Date.now()+120000).toISOString();
  const {stubProcess,origin}=await startStub(expiresAt);
  try {
    await postAdmin(origin,'/__admin/tasks',{clear:true});
    writeDaily(root,expiresAt);
    const configPath=join(root,'tick.json'), resultFile=join(root,'result.json');
    const cfg=writeTick(configPath,{dailyDispatchPath:join(root,'daily-dispatch.json'),clientOrigin:origin,workdir:join(root,'client'),resultFile,logFile:join(root,'tick.jsonl')});
    writeFileSync(configPath,JSON.stringify({...cfg,remoteObservability:true}),{mode:0o600});
    const results=[];
    for(const source of [first,second]){
      await postAdmin(origin,'/__admin/tasks',{source});
      const run=runTick(configPath);
      assert.equal(run.status,0,JSON.stringify(run));
      const result=readJson(resultFile);
      assert.equal(result.status,'RESULT_RECORDED',JSON.stringify(result));
      assert.equal(result.source,source);
      assert.ok(result.entryId);
      results.push(result);
    }
    assert.notEqual(results[0].entryId,results[1].entryId);
    const stats=await stubStats(origin);
    assert.deepEqual(stats.observations.filter(e=>e.phase==='FINISHED').map(e=>e.source),[first,second]);
    assert.deepEqual(stats.entries.map(e=>e.id),results.map(e=>e.entryId));
    assert.equal(stats.counts.contribute[first],1);
    assert.equal(stats.counts.contribute[second],1);
    const journal=new StateStore(join(root,'journal')).read();
    assert.equal(journal.dailyDispatch.active,null);
    for(const item of results) assert.equal(journal.dailyDispatch.completed[item.source],item.entryId);
    console.log(JSON.stringify({result:'TWO_SEQUENTIAL_FINISHED_PASS',results:results.map(r=>({source:r.source,entryId:r.entryId})),observations:stats.observations,counts:stats.counts}));
  } finally {stubProcess.kill();rmSync(root,{recursive:true,force:true});}
});

test('DD-01 fixture preserves explicitly exhausted budget', () => {
  const root = privateDir('dd01-budget-fixture-');
  try {
    const budgetFile = join(root, 'budget.json');
    const exhausted = JSON.stringify({ exhausted: true });
    writeFileSync(budgetFile, exhausted, { mode: 0o600 });
    const configPath = join(root, 'tick.json');
    writeTick(configPath, {
      dailyDispatchPath: join(root, 'daily-dispatch.json'),
      clientOrigin: 'http://127.0.0.1:1', workdir: join(root, 'client'),
      budgetFile, resultFile: join(root, 'result.json'), logFile: join(root, 'ticks.jsonl'),
    });
    assert.equal(readFileSync(budgetFile, 'utf8'), exhausted);
    assert.equal(readJson(configPath).budgetFile, budgetFile);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
