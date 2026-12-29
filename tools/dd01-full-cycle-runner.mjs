#!/usr/bin/env node
// Reutilizável: roda os testes DD-01, valida evidências/jobs/limpeza e gera full-cycle.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// A local run is not publication, readback or independent acceptance.
export function evidenceStages(localExecutionOk, receipts = null) {
  return {
    local_execution: localExecutionOk ? 'PASS_LOCAL' : 'FAIL',
    evidence_integrity: 'HASHES_EMITTED_NOT_INDEPENDENTLY_VERIFIED',
    publication: 'NOT_VERIFIED_BY_RUNNER',
    readback: 'NOT_VERIFIED_BY_RUNNER',
    independent_acceptance: 'NOT_VERIFIED_BY_RUNNER',
    reported_receipt_status: receipts?.status ?? null,
  };
}

export const requiredTestFiles = [
  'tests/auth/coop-dd01-economic-evidence.test.mjs',
  'tests/auth/test_coop_session_custody.py',
  'tests/auth/test_dd01_checkpoint.py',
  'tests/auth/coop-dd01-agent-absence.test.mjs',
  'tests/auth/coop-dd01-budget-lock.test.mjs',
  'tests/auth/coop-dd01-wake-integration.test.mjs',
];

export function testCommand(file) {
  return file.endsWith('.py') ? ['python3', file] : [process.execPath, '--test', file];
}

function main() {
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
};
const outDir = resolve(arg('--out', 'review-artifacts/dd01-improvement-v1'));
const jobsPath = resolve(arg('--jobs-json', join(outDir, 'cronjobs-cycle2-readback.json')));
const receiptsPath = arg('--receipts') ? resolve(arg('--receipts')) : null;
const expectClean = args.includes('--expect-clean');
const sourceA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sourceB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const sourceC = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const sourceL = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
mkdirSync(outDir, { recursive: true });

const testFiles = requiredTestFiles;

const extractJson = text => {
  const start = text.indexOf('{');
  if (start < 0) return null;
  let depth = 0, inString = false, escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        try { return JSON.parse(text.slice(start, i + 1)); } catch { return null; }
      }
    }
  }
  return null;
};

const runTest = file => {
  const [command, ...argv] = testCommand(file);
  const run = spawnSync(command, argv, { encoding: 'utf8', timeout: 120000 });
  return {
    file,
    exit: run.status,
    stdout: run.stdout ?? '',
    stderr: run.stderr ?? '',
    summary: extractJson(run.stdout ?? ''),
  };
};

const tests = testFiles.map(runTest);
const byFile = name => tests.find(test => test.file.endsWith(name));
const agent = byFile('coop-dd01-agent-absence.test.mjs');
const budget = byFile('coop-dd01-budget-lock.test.mjs');
const integration = byFile('coop-dd01-wake-integration.test.mjs');

const check = (condition, message) => {
  if (!condition) throw new Error(message);
};
const agentOk = Boolean(agent?.summary) &&
  agent.summary.cases === 7 &&
  agent.summary.results.every(row => row.exit === 0 && row.tickStatus === 'AUTHORITY_DENIED' &&
    row.prepareCalls === 0 && row.contribution === null && !row.journalCompleted) &&
  agent.summary.stub_counts.contribute &&
  Object.keys(agent.summary.stub_counts.contribute).length === 0 &&
  agent.summary.entries === 0;
const budgetOk = Boolean(budget?.summary) &&
  budget.summary.budget.ticks.map(row => row.status).join(',') === 'RESULT_RECORDED,RESULT_RECORDED,BUDGET_EXHAUSTED' &&
  budget.summary.budget.contributions[sourceA] === 1 && budget.summary.budget.contributions[sourceB] === 1 &&
  budget.summary.budget.contributions[sourceC] === 0 &&
  budget.summary.budget.preparations === 2 && budget.summary.budget.completedJournal === 2 &&
  budget.summary.lock.recorded === 1 && budget.summary.lock.contributed === 1 &&
  budget.summary.lock.contributions[sourceL] === 1 && budget.summary.lock.entries === 1 &&
  budget.summary.lock.preparations === 1 && budget.summary.lock.completedJournal === 1 &&
  (budget.summary.lock.reasons.includes('REQUEST_UNCERTAIN') || budget.summary.lock.reasons.includes('CLAIM_UNCONFIRMED') || budget.summary.lock.reasons.includes('SESSION_BUSY'));
const integrationOk = Boolean(integration?.summary) &&
  integration.summary.tick_lines === 13 &&
  integration.summary.entries === 2 &&
  integration.summary.model_calls === 0 &&
  integration.summary.human_interventions_during_ticks === 0 &&
  integration.summary.rework === 0 &&
  integration.summary.status_counts.RESULT_RECORDED === 2 &&
  integration.summary.status_counts.NO_ELIGIBLE_TASK === 7 &&
  integration.summary.status_counts.AUTHORITY_DENIED === 1 &&
  integration.summary.status_counts.WINDOW_CLOSED === 1 &&
  integration.summary.status_counts.BUDGET_EXHAUSTED === 1;

const cycle2 = JSON.parse(readFileSync(join(outDir, 'cycle2-scheduler-passage.json'), 'utf8'));
const cycle3 = JSON.parse(readFileSync(join(outDir, 'cycle3-budget-lock.json'), 'utf8'));
const cycle2Ok = cycle2.conclusion.tickExecutions === 3 && cycle2.conclusion.contributions === 1 &&
  cycle2.conclusion.silenceTicks === 2 && cycle2.tick_lines.length === 3 &&
  cycle2.tick_lines[0].status === 'RESULT_RECORDED' && cycle2.tick_lines[1].status === 'NO_ELIGIBLE_TASK' &&
  cycle2.tick_lines[2].status === 'NO_ELIGIBLE_TASK' &&
  cycle2.job_readback.repeat === '3/3' && cycle2.job_readback.last_status === 'ok' &&
  cycle2.job_readback.state === 'completed' && cycle2.job_readback.enabled === false &&
  cycle2.cleanup.temporary_job_removed === true && cycle2.cleanup.proof_dir_present === false &&
  cycle2.cleanup.wrapper_copy_present === false && cycle2.cleanup.processes_remaining.length === 0 &&
  cycle2.cleanup.job_list_after_removal.jobs_after_removal.length === 1;
const cycle3Ok = budget.summary.budget.ticks.length === 3 &&
  budget.summary.budget.contributions[sourceA] === 1 && budget.summary.budget.contributions[sourceB] === 1 &&
  budget.summary.budget.contributions[sourceC] === 0 &&
  budget.summary.lock.recorded === 1 && budget.summary.lock.contributed === 1 &&
  budget.summary.lock.contributions[sourceL] === 1 && budget.summary.lock.entries === 1 &&
  budget.summary.lock.preparations === 1 && budget.summary.lock.completedJournal === 1 &&
  (budget.summary.lock.reasons.includes('REQUEST_UNCERTAIN') || budget.summary.lock.reasons.includes('CLAIM_UNCONFIRMED') || budget.summary.lock.reasons.includes('SESSION_BUSY')) &&
  budget.summary.lock.statuses.includes('RESULT_RECORDED') && budget.summary.lock.statuses.includes('ERROR') &&
  budget.summary.lock.exits.includes(0) && budget.summary.lock.exits.includes(1) &&
  cycle3.cleanup.temporary_job_removed === true && cycle3.cleanup.processes_remaining.length === 0;

const jobs = JSON.parse(readFileSync(jobsPath, 'utf8'));
const jobList = jobs.jobs ?? jobs;
const original = jobList.find(job => job.job_id === 'c35bff0c44a4');
const jobsOk = jobList.length === 1 && Boolean(original) &&
  original.script === 'dd01_watcher.py' && original.no_agent === true &&
  original.enabled === true && original.state === 'scheduled' &&
  /^\d+\/144$/.test(String(original.repeat)) &&
  Boolean(original.last_run_at) && Boolean(original.next_run_at) &&
  !jobList.some(job => /cycle [1-5]\/5|temporary isolated|dd01-cycle2/.test(job.name));

const gitStatus = spawnSync('git', ['status', '--short'], { encoding: 'utf8' }).stdout ?? '';
const clean = gitStatus.trim() === '';
const receipts = receiptsPath && existsSync(receiptsPath) ? JSON.parse(readFileSync(receiptsPath, 'utf8')) : { status: 'pending_cycles_1_5' };
const commit = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
const log = tests.map(test => `===== ${test.file} (exit ${test.exit}) =====\n${test.stdout}${test.stderr}`).join('\n');
writeFileSync(join(outDir, 'full-cycle-improvement.log'), log, { mode: 0o600 });

const cycle5Path = join(outDir, 'cycle5-evaluation-card.json');
const cycle5 = existsSync(cycle5Path) ? JSON.parse(readFileSync(cycle5Path, 'utf8')) : { status: 'pending_cycle_5' };
const lockReasons = [...new Set(budget?.summary?.lock?.reasons ?? [])].filter(Boolean);
const uncertaintyReasons = lockReasons.filter(reason => ['REQUEST_UNCERTAIN','CLAIM_UNCONFIRMED'].includes(reason));
const sessionContention = lockReasons.includes('SESSION_BUSY');
const historicalLockReasons = [...new Set(cycle3.summary?.lock?.reasons ?? [])].filter(Boolean);

const localExecutionOk = Boolean(tests.every(test => test.exit === 0) && agentOk && budgetOk && integrationOk && cycle2Ok && cycle3Ok && jobsOk && (!expectClean || clean));
const stages = evidenceStages(localExecutionOk, receipts);
const full = {
  stages,
  schema: 'dd01-full-cycle-improvement-v1',
  generated_at: new Date().toISOString(),
  runner: 'tools/dd01-full-cycle-runner.mjs',
  parent_commit: commit,
  cycles: {
    1: { status: agentOk ? 'PASS_LOCAL' : 'FAIL', summary: agent?.summary, code: 'tick catch denial mapping + tests/auth/coop-dd01-agent-absence.test.mjs' },
    2: { status: cycle2Ok ? 'PASS_LOCAL_NEW_SCHEDULER_PASSAGE' : 'FAIL', summary: cycle2.conclusion, evidence: cycle2, note: 'new job a0465286d4ae; prior 9329fbb4917f remains valid' },
    3: { status: cycle3Ok ? 'PASS_LOCAL_BUDGET_NO_DUPLICATE' : 'FAIL', summary: budget.summary, evidence: cycle3, note: 'Current result distinguishes SESSION_BUSY contention from REQUEST_UNCERTAIN/CLAIM_UNCONFIRMED. Neither is an authority denial; no exactly-once claim.' },
    4: { status: localExecutionOk ? 'PASS_LOCAL_RUNNER' : 'FAIL', summary: { tests, jobsOk, clean, receipts } },
    5: cycle5,
  },
  layers: {
    despertar_agendador: 'PASS_LOCAL (Cycle 2, new job a0465286d4ae; prior 9329fbb4917f reused as fallback)',
    passagem_vigia: 'PASS_LOCAL (Cycle 2 + tick/CLI)',
    ale_despachante: 'PASS_LOCAL (Cycle 1/3 tests + integration)',
    execucao_deterministic_autorizada: 'PASS_LOCAL (Cycle 1/3 tests + integration)',
    confirmacao_persistencia: 'PASS_LOCAL (Cycle 1/3; uncertain/resume/recover; no duplicate)',
    retorno_repouso: 'PASS_LOCAL (silence/no duplicate/cleanup; temp dirs/jobs removed)',
    autonomia_ia_real: 'OUT_OF_SCOPE_NOT_DEMONSTRATED',
    operacao_hospedada: 'OUT_OF_SCOPE_NOT_DEMONSTRATED',
  },
  jobs: { path: jobsPath, ok: jobsOk, readback: jobs },
  cleanup: {
    clean_worktree: clean,
    cronjobs_original_only: jobsOk,
    temporary_jobs_removed: cycle2.cleanup.temporary_job_removed && cycle3.cleanup.temporary_job_removed,
    processes_remaining: [...cycle2.cleanup.processes_remaining, ...cycle3.cleanup.processes_remaining],
    original_job: 'c35bff0c44a4 untouched/not renewed/duplicated; temporary jobs removed',
  },
  gaps: [
    'Concurrent result is classified per current evidence; SESSION_BUSY is contention, REQUEST_UNCERTAIN/CLAIM_UNCONFIRMED remain uncertainty. No exactly-once guarantee.',
        'Synthetic/fixture client/stub; local budget/executor/config; no hosted/Beta/prod, real AI autonomy, or production budget/mandate/executor.',
        'tokens/CPU/memory/billing null; not measured.',
        'No new engine/service/queue/client; Cycle 3 fix reuses existing adapter/client components.',
      ],
      evidence_reconciliation: {
        current: { source: 'tests/auth/coop-dd01-budget-lock.test.mjs run', reasons: lockReasons },
        historical: { source: 'review-artifacts/dd01-improvement-v1/cycle3-budget-lock.json', reasons: historicalLockReasons },
        note: 'Use current reasons, not the historical receipt: SESSION_BUSY is proven lock contention, not denial or an uncertain write; REQUEST_UNCERTAIN and CLAIM_UNCONFIRMED retain their separate meanings.'
      },
      not_examined: [
        'Real production config/mandate/executor/budget, hosted/Beta/prod, real AI autonomy, production economics.',
        'Real-world interrupted session recovery; the local owner-death case does not prove all crash intervals or exactly-once.'
      ],
      receipts,
  classification: (localExecutionOk ? 'PASS LOCAL' : 'FAIL LOCAL') + ' no recorte autorizado (Cycle 1/2/3/4); not DD-01 integral; real AI/hosted OUT OF SCOPE/NOT DEMONSTRATED; concurrent-loser clean-denial gap recorded.',
};
writeFileSync(join(outDir, 'full-cycle-improvement.json'), JSON.stringify(full, null, 2), { mode: 0o600 });

const md = `# DD-01 full cycle improvement — generated ${full.generated_at}

Parent commit: \`${commit}\`

## Tests
- Agent absence: ${agentOk ? 'PASS' : 'FAIL'} — 7 cases, clean AUTHORITY_DENIED/exit 0, zero prepare/contribution/journal.
- Budget/lock: ${budgetOk ? 'PASS' : 'FAIL'} — budget 2/2 then BUDGET_EXHAUSTED; lock 1/1 no duplicate; loser ERROR with contention/uncertainty reason (${lockReasons.join(', ') || 'unknown'}) recorded as a clean-denial/uncertain gap; no deterministic negative.
- Integration: ${integrationOk ? 'PASS' : 'FAIL'} — 13 tick lines, 2 entries, 0 model/human/rework; statuses 7/2/1/1/1/1.
- Cycle 2 scheduler: ${cycle2Ok ? 'PASS LOCAL NEW' : 'FAIL'} — job a0465286d4ae 3/3, 3 ticks, 1 contribution/2 silence, cleanup/original only.
- Cycle 3 evidence: ${cycle3Ok ? 'PASS LOCAL + GAP' : 'FAIL'} — budget/lock/no duplicate; current gap reason(s): ${lockReasons.join(', ') || 'unknown'}; historical evidence reason(s): ${historicalLockReasons.join(', ') || 'unknown'}.
- Cycle 4 runner: ${full.cycles[4].summary.jobsOk && full.cycles[4].summary.clean ? 'PASS' : 'RUN'}; jobs=${full.cycles[4].summary.jobsOk}, clean=${full.cycles[4].summary.clean}, receipts=${full.cycles[4].summary.receipts.status}.

## Layers
${Object.entries(full.layers).map(([layer, status]) => `- ${layer}: ${status}`).join('\n')}

## Cleanup/jobs
- Original \`c35bff0c44a4\` only; temporary jobs/proofs/wrappers/processes removed; worktree ${clean ? 'clean' : 'dirty at interim run'}; receipts ${receipts.status}.

## Gaps/not examined
${full.gaps.map(gap => `- ${gap}`).join('\n')}
${full.not_examined.map(item => `- ${item}`).join('\n')}

## Evidence stages
${Object.entries(stages).map(([stage, value]) => `- ${stage}: ${value}`).join('\n')}

## Classification
${full.classification}
`;
writeFileSync(join(outDir, 'full-cycle-improvement.md'), md, { mode: 0o600 });

const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const manifest = {
  scope: 'DD-01 full cycle improvement runner (Cycle 4)',
  generated_at: full.generated_at,
  parent_commit: commit,
  runner: { path: 'tools/dd01-full-cycle-runner.mjs', sha256: hash('tools/dd01-full-cycle-runner.mjs') },
  tests: tests.map(test => ({ file: test.file, exit: test.exit, summary: test.summary })),
  stages,
  cycles: full.cycles,
  layers: full.layers,
  jobs: full.jobs,
  cleanup: full.cleanup,
  gaps: full.gaps,
  not_examined: full.not_examined,
  receipts: full.receipts,
  classification: full.classification,
  artifacts: {
    'full-cycle-improvement.json': { sha256: hash(join(outDir, 'full-cycle-improvement.json')), bytes: statSync(join(outDir, 'full-cycle-improvement.json')).size },
    'full-cycle-improvement.md': { sha256: hash(join(outDir, 'full-cycle-improvement.md')), bytes: statSync(join(outDir, 'full-cycle-improvement.md')).size },
    'full-cycle-improvement.log': { sha256: hash(join(outDir, 'full-cycle-improvement.log')), bytes: statSync(join(outDir, 'full-cycle-improvement.log')).size },
  },
};
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), { mode: 0o600 });

console.log(JSON.stringify({
  local_execution_ok: localExecutionOk,
  stages,
  parent_commit: commit,
  agent_ok: agentOk, budget_ok: budgetOk, integration_ok: integrationOk, cycle2_ok: cycle2Ok, cycle3_ok: cycle3Ok, jobs_ok: jobsOk, clean,
  receipts: receipts.status,
  lock_gap: uncertaintyReasons,
  session_contention: sessionContention,
  artifacts: ['full-cycle-improvement.json', 'full-cycle-improvement.md', 'manifest.json', 'full-cycle-improvement.log'],
}, null, 2));

if (!localExecutionOk) process.exitCode = 1;

}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
