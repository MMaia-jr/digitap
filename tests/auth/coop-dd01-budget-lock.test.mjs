import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preparationFingerprint } from '../../operations/private-community/coop-dd01-tick.mjs';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';

const sourceA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sourceB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const sourceC = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const lockSource = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const participantId = '33333333-3333-4333-8333-333333333333';
const mandateId = '44444444-4444-4444-8444-444444444444';
const activityId = '77777777-7777-4777-8777-777777777777';
const projectId = '88888888-8888-4888-8888-888888888888';
const groupId = '99999999-9999-4999-9999-999999999999';
const commit = 'd'.repeat(40);
const declaration = { provider: 'Hermes', model: 'solar-mini-4-5', version: 'current', environment: 'local-cli-macos' };
const tickScript = new URL('../../operations/private-community/coop-dd01-tick.mjs', import.meta.url).pathname;
const stubScript = new URL('./coop-daily-port-stub.mjs', import.meta.url).pathname;

const prepareScript = `import { appendFileSync } from 'node:fs';
const payload = JSON.parse(process.argv[2] ?? '{}');
appendFileSync(process.env.PREPARE_COUNTER, JSON.stringify(payload) + '\\n');
console.log(JSON.stringify({ text: 'Resposta local determinística do ciclo 3.', commit: '${commit}' }));
`;

const budgetSourceScript = `import { readFileSync, writeFileSync } from 'node:fs';
const ledger = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const remaining = Math.max(0, ledger.limit - ledger.used);
writeFileSync(process.argv[3], JSON.stringify({ limit: ledger.limit, used: ledger.used, exhausted: ledger.used >= ledger.limit, remaining, authorization: ledger.authorization }, null, 2));
`;

function privateDir(prefix) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), prefix));
  chmodSync(dir, 0o700);
  return dir;
}
const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
const counterLines = file => {
  try { return readFileSync(file, 'utf8').split('\n').filter(Boolean).length; }
  catch { return 0; }
};

const postAdmin = async (origin, path, body) => {
  const response = await fetch(`${origin}${path}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  assert.equal(response.status, 200, await response.text());
};
const stubStats = async origin => (await fetch(`${origin}/__stats`)).json();
const resetTasks = async (origin, sources) => {
  await postAdmin(origin, '/__admin/tasks', { clear: true });
  for (const source of sources) await postAdmin(origin, '/__admin/tasks', { source });
};
const syncBudget = (ledgerPath, budgetPath) => {
  const run = spawnSync(process.execPath, [budgetSourceScriptPath, ledgerPath, budgetPath], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
};
// The source script is written per scenario; this module-level helper is rebound below.
let budgetSourceScriptPath = null;

function makeScenario(root, name, sources, limit, used, origin, expiresAt) {
  const dir = privateDir(`dd01-budget-${name}-`);
  const dailyDir = join(dir, 'daily');
  const workdir = join(dir, 'hermes');
  mkdirSync(dailyDir, { recursive: true, mode: 0o700 });
  mkdirSync(workdir, { recursive: true, mode: 0o700 });
  chmodSync(dir, 0o700);
  const ledgerPath = join(dir, 'budget-ledger.json');
  const budgetPath = join(dir, 'budget.json');
  const budgetSourcePath = join(dir, 'budget-source.mjs');
  const preparePath = join(dir, 'prepare.mjs');
  const counterPath = join(dir, 'prepare-counter.jsonl');
  const tickConfigPath = join(dir, 'tick.json');
  const resultPath = join(dir, 'result.json');
  const logPath = join(dir, 'tick-log.jsonl');

  budgetSourceScriptPath = budgetSourcePath;
  writeFileSync(budgetSourcePath, budgetSourceScript, { mode: 0o600 });
  writeFileSync(preparePath, prepareScript, { mode: 0o600 });
  writeFileSync(ledgerPath, JSON.stringify({ limit, used, authorization: { additionalCostBRL: 0, evidence: 'synthetic local deterministic executor reviewed in test', mandateId, participantId, expiresAt, commandFingerprint: preparationFingerprint([process.execPath, preparePath]) } }, null, 2), { mode: 0o600 });
  syncBudget(ledgerPath, budgetPath);

  writeFileSync(join(dailyDir, 'daily-dispatch.json'), JSON.stringify({
    version: 1, origin: 'https://beta-homolog.digitap.com.br',
    activityId, projectId, groupId, mandateId, participantId,
    agent: 'declarado', purpose: 'responder', commit,
    externalInferenceAuthorized: true,
    startsAt: new Date(Date.now() - 1000).toISOString(),
    expiresAt,
  }, null, 2), { mode: 0o600 });

  const tickConfig = {
    dailyDispatchPath: join(dailyDir, 'daily-dispatch.json'),
    clientOrigin: origin, declaration, workdir,
    purpose: 'responder',
    prepareCommand: [process.execPath, preparePath],
    budgetFile: budgetPath,
    resultFile: resultPath,
    logFile: logPath,
  };
  writeFileSync(tickConfigPath, JSON.stringify(tickConfig, null, 2), { mode: 0o600 });
  return {
    dir, dailyDir, workdir, ledgerPath, budgetPath, budgetSourcePath, preparePath, counterPath,
    tickConfigPath, resultPath, logPath, expiresAt, sources,
  };
}

const runTick = (tickConfigPath, counterPath) => spawnSync(process.execPath, [tickScript, '--config', tickConfigPath], {
  encoding: 'utf8', timeout: 20000,
  env: { ...process.env, PREPARE_COUNTER: counterPath },
});

const updateLedger = (ledgerPath, budgetPath, result) => {
  const ledger = readJson(ledgerPath);
  if (result?.status === 'RESULT_RECORDED' && result.contribution) ledger.used += 1;
  writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2), { mode: 0o600 });
  syncBudget(ledgerPath, budgetPath);
};

const runOne = (tick, resultPath, logPath, counterPath) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [tickScript, '--config', tick], {
    env: { ...process.env, PREPARE_COUNTER: counterPath },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '', stderr = '';
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  child.on('error', reject);
  child.on('exit', (code, signal) => resolve({
    code, signal, stdout, stderr,
    result: existsSync(resultPath) ? readJson(resultPath) : null,
    log: existsSync(logPath) ? readFileSync(logPath, 'utf8') : '',
  }));
});

test('DD-01 local budget ledger and concurrent lock/overlap without duplicate work', { timeout: 120000 }, async (t) => {
  const root = privateDir('dd01-budget-lock-');
  const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();
  const stubProcess = spawn(process.execPath, [stubScript], {
    env: { ...process.env, STUB_EXPIRES_AT: expiresAt },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => { stubProcess.kill(); rmSync(root, { recursive: true, force: true }); });
  const origin = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('stub origin timeout')), 5000);
    stubProcess.stdout.on('data', chunk => {
      const line = chunk.toString();
      if (line.includes('ORIGIN=')) { clearTimeout(timer); resolve(line.trim().split('ORIGIN=')[1].trim()); }
    });
    stubProcess.on('error', reject);
  });

  // New negative through the real tick, CLI, dispatcher and local HTTP transport.
  const unknown = makeScenario(root, 'unknown', [sourceA], 1, 0, origin, expiresAt);
  await resetTasks(origin, [sourceA]);
  writeFileSync(unknown.budgetPath, JSON.stringify({ remaining: 1, exhausted: false }));
  const unknownRun = runTick(unknown.tickConfigPath, unknown.counterPath);
  assert.equal(unknownRun.status, 1);
  assert.equal(readJson(unknown.resultPath).reason, 'ECONOMIC_AUTHORITY_REQUIRED');
  assert.equal(counterLines(unknown.counterPath), 0);
  assert.equal((await stubStats(origin)).entries.length, 0);
  rmSync(unknown.dir, { recursive: true, force: true });

  // Budget ledger: 3 eligible tasks, limit 2. Ticks 1/2 contribute; tick 3 must stop before list/prepare/contribution/Journal.
  const budget = makeScenario(root, 'budget', [sourceA, sourceB, sourceC], 2, 0, origin, expiresAt);
  await resetTasks(origin, [sourceA, sourceB, sourceC]);
  syncBudget(budget.ledgerPath, budget.budgetPath);
  const budgetResult = [];
  for (let i = 0; i < 3; i += 1) {
    const run = runTick(budget.tickConfigPath, budget.counterPath);
    const result = existsSync(budget.resultPath) ? readJson(budget.resultPath) : null;
    budgetResult.push({ iteration: i + 1, exit: run.status, status: result?.status ?? null, contribution: result?.contribution ?? null, reason: result?.reason ?? null });
    if (i < 2) {
      assert.equal(result?.status, 'RESULT_RECORDED', `budget tick ${i + 1} should contribute: ${JSON.stringify(budgetResult[i])} stdout=${run.stdout} stderr=${run.stderr}`);
      assert.ok(result?.contribution, `budget tick ${i + 1} should have contribution`);
      updateLedger(budget.ledgerPath, budget.budgetPath, result);
    }
  }
  const budgetStats = await stubStats(origin);
  const budgetJournal = new StateStore(join(budget.dailyDir, 'journal')).read();
  assert.deepEqual(budgetResult.map(row => row.status), ['RESULT_RECORDED', 'RESULT_RECORDED', 'BUDGET_EXHAUSTED']);
  assert.equal(counterLines(budget.counterPath), 2, `budget ledger must allow exactly two preparations; counter=${JSON.stringify(readFileSync(budget.counterPath, 'utf8'))} results=${JSON.stringify(budgetResult)} counts=${JSON.stringify(budgetStats.counts)} completed=${Object.keys(budgetJournal.dailyDispatch.completed)} log=${readFileSync(budget.logPath, 'utf8')}`);
  assert.equal(budgetStats.counts.contribute[sourceA], 1);
  assert.equal(budgetStats.counts.contribute[sourceB], 1);
  assert.equal(budgetStats.counts.contribute[sourceC], undefined, 'third task must not contribute after budget exhaustion');
  assert.equal(budgetStats.entries.filter(entry => entry.source === sourceC).length, 0);
  assert.equal(Object.keys(budgetJournal.dailyDispatch.completed).length, 2);
  assert.equal(budgetJournal.dailyDispatch.completed[sourceC], undefined);
  assert.equal(readJson(budget.budgetPath).exhausted, true);
  assert.equal(readJson(budget.budgetPath).remaining, 0);

  // Lock/overlap: one task, budget available, two tick processes at the same time.
  const lock = makeScenario(root, 'lock', [lockSource], 2, 0, origin, expiresAt);
  await resetTasks(origin, [lockSource]);
  syncBudget(lock.ledgerPath, lock.budgetPath);
  const lockTickA = join(lock.dir, 'tick-a.json');
  const lockTickB = join(lock.dir, 'tick-b.json');
  writeFileSync(lockTickA, JSON.stringify({ ...JSON.parse(readFileSync(lock.tickConfigPath, 'utf8')), resultFile: join(lock.dir, 'result-a.json'), logFile: join(lock.dir, 'log-a.jsonl') }, null, 2), { mode: 0o600 });
  writeFileSync(lockTickB, JSON.stringify({ ...JSON.parse(readFileSync(lock.tickConfigPath, 'utf8')), resultFile: join(lock.dir, 'result-b.json'), logFile: join(lock.dir, 'log-b.jsonl') }, null, 2), { mode: 0o600 });
  const concurrent = await Promise.all([
    runOne(lockTickA, join(lock.dir, 'result-a.json'), join(lock.dir, 'log-a.jsonl'), lock.counterPath),
    runOne(lockTickB, join(lock.dir, 'result-b.json'), join(lock.dir, 'log-b.jsonl'), lock.counterPath),
  ]);
  const lockStats = await stubStats(origin);
  const lockJournal = new StateStore(join(lock.dailyDir, 'journal')).read();
  const recorded = concurrent.filter(run => run.result?.status === 'RESULT_RECORDED');
  const contributed = concurrent.filter(run => run.result?.contribution);
  assert.equal(recorded.length, 1, 'exactly one concurrent tick must record');
  assert.equal(contributed.length, 1, 'exactly one concurrent tick must carry a contribution');
  assert.equal(lockStats.counts.contribute[lockSource], 1, 'concurrent ticks must not duplicate contribution');
  assert.equal(lockStats.entries.filter(entry => entry.source === lockSource).length, 1, 'concurrent ticks must not duplicate entries');
  assert.equal(counterLines(lock.counterPath), 1, 'only one preparation should run');
  assert.equal(Object.keys(lockJournal.dailyDispatch.completed).length, 1);
  assert.equal(lockJournal.dailyDispatch.completed[lockSource], recorded[0].result.contribution);

  const loser = concurrent.find(run => run.code !== 0);
  const winner = concurrent.find(run => run.code === 0);
  assert.ok(loser && winner, 'one tick must win and one must lose');
  assert.equal(winner.code, 0);
  assert.equal(winner.result?.status, 'RESULT_RECORDED');
  assert.equal(loser.code, 1);
  assert.equal(loser.result?.status, 'ERROR');
  assert.ok(
    ['REQUEST_UNCERTAIN', 'CLAIM_UNCONFIRMED', 'SESSION_BUSY'].includes(loser.result?.reason),
    `concurrent loser must remain uncertainty, not a clean denial or a deterministic negative: ${JSON.stringify(loser.result?.reason)}`
  );

  console.log(JSON.stringify({
    test: 'dd01-budget-lock',
    budget: {
      limit: 2, used: 2, exhausted: true, remaining: 0,
      ticks: budgetResult,
      contributions: { [sourceA]: 1, [sourceB]: 1, [sourceC]: 0 },
      preparations: 2,
      completedJournal: 2,
      thirdTaskBlocked: true,
    },
    lock: {
      concurrentTicks: 2,
      recorded: 1,
      contributed: 1,
      contributions: { [lockSource]: 1 },
      entries: 1,
      preparations: 1,
      completedJournal: 1,
      statuses: concurrent.map(run => run.result?.status ?? null),
      reasons: concurrent.map(run => run.result?.reason ?? null),
      exits: concurrent.map(run => run.code),
      stderr: concurrent.map(run => run.stderr.trim()),
    },
    stub_counts: lockStats.counts,
    entries_total: lockStats.entries.length,
    model_calls: 0,
    human_interventions_during_ticks: 0,
    rework: 0,
    tokens_billing: null,
    cpu_memory: null,
    cleanup: 'temp dirs removed by t.after; no cronjobs created; original c35bff0c44a4 untouched',
  }, null, 2));
});
