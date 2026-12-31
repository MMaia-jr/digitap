import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync,
  rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';

const scheduled = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const participantId = '33333333-3333-4333-8333-333333333333';
const mandateId = '44444444-4444-4444-8444-444444444444';
const activityId = '77777777-7777-4777-8777-777777777777';
const projectId = '88888888-8888-4888-8888-888888888888';
const groupId = '99999999-9999-4999-9999-999999999999';
const commit = 'd'.repeat(40);
const text = 'Resposta local determinística do despertar agendado.';
const canonicalOrigin = 'https://beta-homolog.digitap.com.br';
const declaration = { provider: 'Hermes', model: 'solar-mini-4-5', version: 'current', environment: 'local-cli-macos' };

const tickScript = new URL('../../operations/private-community/coop-dd01-tick.mjs', import.meta.url).pathname;
const watcherScript = new URL('../../operations/private-community/dd01_watcher.py', import.meta.url).pathname;
const stubScript = new URL('./coop-daily-port-stub.mjs', import.meta.url).pathname;
const repository = new URL('../../', import.meta.url).pathname;
const head = spawnSync('git', ['-C', repository, 'rev-parse', 'HEAD'], { encoding: 'utf8' });
const dirty = spawnSync('git', ['-C', repository, 'status', '--porcelain'], { encoding: 'utf8' });
if (head.status !== 0 || dirty.status !== 0 || dirty.stdout.trim() ||
    !/^[0-9a-f]{40}$/.test(head.stdout.trim())) throw Error('CHECKPOINT_MISMATCH');
const checkpointCommit = head.stdout.trim();

const proofDir = process.argv[2] || mkdtempSync(join(realpathSync(tmpdir()), 'dd01-scheduler-passage-'));
const base = join(proofDir, 'base');
const dailyDir = join(base, 'daily');
const workdir = join(base, 'hermes');
mkdirSync(base, { recursive: true, mode: 0o700 });
mkdirSync(dailyDir, { recursive: true, mode: 0o700 });
mkdirSync(workdir, { recursive: true, mode: 0o700 });
chmodSync(base, 0o700);
chmodSync(dailyDir, 0o700);
chmodSync(workdir, 0o700);
const tickConfigPath = join(proofDir, 'tick.json');
const resultPath = join(base, 'tick-result.json');
const logPath = join(base, 'tick-log.jsonl');
const budgetPath = join(base, 'budget.json');
const wrapperPath = join(proofDir, 'wrapper.sh');
const readyPath = join(proofDir, 'ready.json');
const cronjobMetaPath = join(proofDir, 'cronjob-meta.json');
const stopPath = join(proofDir, 'stop');
const evidencePath = join(proofDir, 'evidence.json');

const startsAt = new Date(Date.now() - 1000).toISOString();
const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();
const budget = { exhausted: false, remaining: 100 };

const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const readJson = file => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
const readJsonLines = file => existsSync(file)
  ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line))
  : [];
const readText = file => existsSync(file) ? readFileSync(file, 'utf8') : '';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const stubStats = async origin => {
  const response = await fetch(`${origin}/__stats`);
  if (!response.ok) throw new Error(`stub stats ${response.status}`);
  return response.json();
};
const postAdmin = async (origin, path, body) => {
  const response = await fetch(`${origin}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${path} ${response.status}: ${text}`);
  return JSON.parse(text);
};

const stub = spawn(process.execPath, [stubScript], {
  env: { ...process.env, STUB_EXPIRES_AT: expiresAt },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let origin;
try {
  origin = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('stub origin timeout')), 5000);
    stub.stdout.on('data', chunk => {
      const line = chunk.toString();
      if (line.includes('ORIGIN=')) {
        clearTimeout(timer);
        resolve(line.trim().split('ORIGIN=')[1].trim());
      }
    });
    stub.on('error', reject);
  });
} catch (error) {
  stub.kill();
  throw error;
}

try {
  await postAdmin(origin, '/__admin/tasks', { clear: true });
  await postAdmin(origin, '/__admin/tasks', { source: scheduled });

  writeFileSync(join(dailyDir, 'daily-dispatch.json'), JSON.stringify({
    version: 1,
    origin: canonicalOrigin,
    activityId, projectId, groupId, mandateId, participantId,
    agent: 'declarado', purpose: 'responder', commit,
    externalInferenceAuthorized: true,
    startsAt, expiresAt,
  }, null, 2), { mode: 0o600 });
  writeFileSync(budgetPath, JSON.stringify(budget, null, 2), { mode: 0o600 });
  writeFileSync(tickConfigPath, JSON.stringify({
    checkpointCommit,
    dailyDispatchPath: join(dailyDir, 'daily-dispatch.json'),
    clientOrigin: origin,
    declaration,
    workdir,
    purpose: 'responder',
    prepareText: text,
    prepareCommit: commit,
    deterministicFixture: true,
    budgetFile: budgetPath,
    resultFile: resultPath,
    logFile: logPath,
  }, null, 2), { mode: 0o600 });

  const wrapper = `#!/usr/bin/env bash
set -euo pipefail
BASE=${JSON.stringify(base)}
CONFIG=${JSON.stringify(tickConfigPath)}
WATCHER=${JSON.stringify(watcherScript)}
CYCLE="$(python3 -c 'import uuid; print(uuid.uuid4())')"
export DD01_BASE="$BASE"
export DD01_CYCLE_ID="$CYCLE"
mkdir -p "$BASE"
printf '%s pid=%s cycle=%s start=%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$$" "$CYCLE" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" >> "$BASE/wrapper.log"
set +e
python3 "$WATCHER" --tick "$CONFIG" --tick-only >> "$BASE/wrapper.stdout" 2>&1
rc=$?
printf '%s pid=%s cycle=%s end=%s rc=%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$$" "$CYCLE" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$rc" >> "$BASE/wrapper.log"
exit "$rc"
`;
  writeFileSync(wrapperPath, wrapper, { mode: 0o755 });

  const ready = {
    proofDir, base, dailyDir, workdir, tickConfigPath, wrapperPath, origin,
    task: scheduled, startsAt, expiresAt, budget,
    createdAt: new Date().toISOString(),
    hashes: {
      watcher: sha256(watcherScript),
      tick: sha256(tickScript),
      stub: sha256(stubScript),
      daily: sha256(join(dailyDir, 'daily-dispatch.json')),
      tickConfig: sha256(tickConfigPath),
      wrapper: sha256(wrapperPath),
    },
  };
  writeFileSync(readyPath, JSON.stringify(ready, null, 2), { mode: 0o600 });
  console.log(`READY ${JSON.stringify({ proofDir, origin, tickConfigPath, wrapperPath, task: scheduled, startsAt, expiresAt, budget })}`);

  const deadline = Date.now() + 15 * 60_000;
  const timeline = [];
  let lastSignature = '';
  const journal = () => new StateStore(join(dailyDir, 'journal')).read();
  const stubSnapshot = async () => {
    try { return await stubStats(origin); } catch { return null; }
  };
  const record = async (reason) => {
    const tickLines = readJsonLines(logPath);
    const result = readJson(resultPath);
    const stats = await stubSnapshot();
    const journalState = journal();
    const signature = JSON.stringify({
      tickLines: tickLines.map(line => [line.cycleId || null, line.status, line.contribution || null, line.entryId || null]),
      counts: stats?.counts || null,
      completed: Object.keys(journalState?.dailyDispatch?.completed || {}),
    });
    if (signature === lastSignature) return;
    lastSignature = signature;
    timeline.push({
      at: new Date().toISOString(),
      reason,
      tickLines: tickLines.map(line => ({
        at: line.at, cycleId: line.cycleId, status: line.status,
        contribution: line.contribution, entryId: line.entryId,
        repeated: line.repeated, observedEntryId: line.observedEntryId,
        writeUncertain: line.writeUncertain, reason: line.reason,
        window: line.window, budget: line.budget,
      })),
      lastResult: result ? {
        at: result.at, cycleId: result.cycleId, status: result.status,
        contribution: result.contribution, entryId: result.entryId,
        window: result.window, budget: result.budget,
      } : null,
      stubCounts: stats?.counts || null,
      stubEntries: stats?.entries || [],
      journalCompleted: journalState?.dailyDispatch?.completed || {},
      journalNative: journalState?.nativeCooperation || {},
    });
  };

  while (Date.now() < deadline && !existsSync(stopPath)) {
    await record('poll');
    const tickLines = readJsonLines(logPath);
    const expected = tickLines.length >= 3
      && tickLines[0]?.status === 'RESULT_RECORDED'
      && tickLines[0]?.contribution
      && tickLines.slice(1).every(line => line.status === 'NO_ELIGIBLE_TASK' && !line.contribution);
    if (expected) break;
    await sleep(500);
  }
  await record('final');

  const finalTickLines = readJsonLines(logPath);
  const finalResult = readJson(resultPath);
  const finalStats = await stubSnapshot();
  const finalJournal = journal();
  const evidence = {
    ...ready,
    finishedAt: new Date().toISOString(),
    cronjob: existsSync(cronjobMetaPath) ? readJson(cronjobMetaPath) : null,
    tickLog: finalTickLines,
    lastResult: finalResult,
    watcherLog: readText(join(base, 'watcher.log')).trim().split('\n').filter(Boolean),
    wrapperLog: readText(join(base, 'wrapper.log')).trim().split('\n').filter(Boolean),
    wrapperStdout: readText(join(base, 'wrapper.stdout')).trim(),
    stubSnapshots: timeline,
    finalStubStats: finalStats,
    finalJournal: {
      completed: finalJournal?.dailyDispatch?.completed || {},
      nativeCooperation: finalJournal?.nativeCooperation || {},
      authorityDenied: finalJournal?.dailyDispatch?.authorityDenied || null,
    },
    conclusion: {
      tickExecutions: finalTickLines.length,
      contributions: finalTickLines.filter(line => line.status === 'RESULT_RECORDED' && line.contribution).length,
      silenceTicks: finalTickLines.filter(line => line.status === 'NO_ELIGIBLE_TASK' && !line.contribution).length,
      stubContributions: Object.values(finalStats?.counts?.contribute || {}).reduce((sum, value) => sum + value, 0),
      modelCalls: 0,
      humanInterventionsDuringTicks: 0,
      rework: 0,
      tokensBilling: null,
      cpuMemory: null,
    },
  };
  writeFileSync(evidencePath, JSON.stringify(evidence, null, 2), { mode: 0o600 });
  console.log(`EVIDENCE ${evidencePath}`);
} finally {
  stub.kill();
  rmSync(base, { recursive: true, force: true });
}
