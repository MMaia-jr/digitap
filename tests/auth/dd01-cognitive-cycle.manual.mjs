/** One opt-in local integration proof. Fixture authority; real installed CLIs and local Ollama. */
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';
import { preparationFingerprint } from '../../operations/private-community/coop-dd01-tick.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const stubScript = join(root, 'tests/auth/coop-daily-port-stub.mjs');
const tickScript = join(root, 'operations/private-community/coop-dd01-tick.mjs');
const prepareScript = join(root, 'operations/private-community/dd01-cognitive-prepare.mjs');
const activityId = '77777777-7777-4777-8777-777777777777';
const projectId = '88888888-8888-4888-8888-888888888888';
const groupId = '99999999-9999-4999-9999-999999999999';
const commit = '6789f3d47ff4b09e38bc935d6dbfd714ba6160ec';
const profiles = [
  { executor: 'Hermes', cli: join(homedir(), '.local/bin/hermes'),
    participantId: '33333333-3333-4333-8333-333333333333',
    mandateId: '44444444-4444-4444-8444-444444444444',
    source: '11111111-1111-4111-8111-111111111111' },
  { executor: 'Codex', cli: '/usr/local/bin/codex',
    participantId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    mandateId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    source: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee' },
];
const expiry = new Date(Date.now() + 30 * 60_000).toISOString();
const base = mkdtempSync(join(realpathSync(tmpdir()), 'digitap-dd01-cli-cycle-'));
chmodSync(base, 0o700);
const journalDir = join(base, 'journal');
const hermesProfile = join(homedir(), '.hermes/profiles',
  `dd01-cycle-${basename(base)}`);
const write = (file, value) => writeFileSync(file, JSON.stringify(value), { mode: 0o600 });

async function startFixture(profile, requestText) {
  const processRef = spawn(process.execPath, [stubScript], {
    env: { PATH: '/usr/local/bin:/usr/bin:/bin', STUB_EXPIRES_AT: expiry,
      STUB_PARTICIPANT_ID: profile.participantId, STUB_MANDATE_ID: profile.mandateId,
      STUB_TASK_ID: profile.source, STUB_REQUEST_TEXT: requestText },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const origin = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('FIXTURE_UNAVAILABLE')), 5000);
    processRef.stdout.on('data', chunk => {
      const match = /ORIGIN=(http:\/\/127\.0\.0\.1:\d+)/.exec(String(chunk));
      if (match) { clearTimeout(timeout); resolve(match[1]); }
    });
    processRef.on('error', reject);
  });
  return { processRef, origin };
}

async function run(profile, requestText) {
  const fixture = await startFixture(profile, requestText);
  try {
    const dir = join(base, profile.executor.toLowerCase());
    const made = spawnSync('/bin/mkdir', ['-m', '700', dir]);
    if (made.status !== 0) throw Error('PRIVATE_DIR');
    const dailyDispatchPath = join(dir, 'daily-dispatch.json');
    const adapterConfigPath = join(dir, 'cognitive.json');
    const budgetFile = join(dir, 'budget.json');
    const configPath = join(dir, 'tick.json');
    const resultFile = join(dir, 'receipt.json');
    const started = new Date(Date.now() - 1000).toISOString();
    write(dailyDispatchPath, { version: 1, origin: 'https://beta-homolog.digitap.com.br',
      activityId, projectId, groupId, mandateId: profile.mandateId,
      participantId: profile.participantId, agent: 'declarado', purpose: 'responder',
      commit, externalInferenceAuthorized: true, startsAt: started, expiresAt: expiry });
    write(adapterConfigPath, { executor: profile.executor, cli: profile.cli,
      model: 'qwen2.5-coder:3b', agent: 'declarado',
      profileDir: profile.executor === 'Hermes' ? hermesProfile : join(dir, 'cli-home'),
      journalDir, resultDir: join(dir, 'prepared'), budgetFile,
      participantId: profile.participantId, mandateId: profile.mandateId,
      activityId, projectId, groupId, commit, expiresAt: expiry });
    const prepareCommand = [process.execPath, prepareScript, adapterConfigPath];
    write(configPath, { dailyDispatchPath, clientOrigin: fixture.origin,
      declaration: { provider: 'Ollama', model: 'qwen2.5-coder',
        version: '3b', environment: `${profile.executor.toLowerCase()}-cli-local-macos` },
      workdir: join(dir, 'http'), purpose: 'responder', prepareCommand,
      prepareStdin: true, budgetFile, resultFile, logFile: join(dir, 'tick.log') });
    write(budgetFile, { limit: 1, used: 0, remaining: 1, exhausted: false,
      authorization: { additionalCostBRL: 0, evidence: 'DD-01 local; Ollama loopback; two activations total',
        participantId: profile.participantId, mandateId: profile.mandateId,
        expiresAt: expiry, commandFingerprint: preparationFingerprint(prepareCommand) } });
    const invoked = spawnSync(process.execPath, [tickScript, '--config', configPath], {
      cwd: root, encoding: 'utf8', timeout: 125000, maxBuffer: 1024 * 1024 });
    const receipt = JSON.parse(readFileSync(resultFile, 'utf8'));
    const stats = await (await fetch(`${fixture.origin}/__stats`)).json();
    return { exit: invoked.status, error: invoked.error?.code || null,
      receipt, stats, stderr: invoked.stderr?.trim() || null };
  } finally { fixture.processRef.kill('SIGTERM'); }
}

try {
  const codexOnly = process.argv.includes('--codex-only');
  const first = await run(codexOnly ? profiles[1] : profiles[0], codexOnly ?
    'Cartão Vivo DD-01: indique uma condição verificável para uma inteligência retomar uma tarefa sem Marcos transportar mensagens, em até 100 palavras.' :
    'Cartão Vivo DD-01: proponha uma melhoria concreta para outra inteligência chegar, entender o estado e continuar sem Marcos transportar mensagens. Em até 120 palavras.');
  let second = null;
  if (!codexOnly && first.receipt.status === 'RESULT_RECORDED' && first.stats.entries.length === 1) {
    const hermesText = first.stats.entries[0].text;
    second = await run(profiles[1],
      'Examine a proposta de Hermes para o Cartão Vivo DD-01. Identifique uma condição verificável de adoção e uma ressalva, em até 100 palavras. Proposta: ' + hermesText);
  }
  const activations = new StateStore(journalDir).read().cognitiveActivations ?? {};
  console.log(JSON.stringify({ kind: codexOnly ? 'LOCAL_FIXTURE_CODEX_ONLY' : 'LOCAL_FIXTURE_AUTHORITY_REAL_CLI',
    first: { status: first.receipt.status, exit: first.exit,
      entryId: first.receipt.entryId, writes: first.stats.counts.contribute,
      error: first.stderr },
    second: second && { status: second.receipt.status, exit: second.exit,
      entryId: second.receipt.entryId, writes: second.stats.counts.contribute,
      error: second.stderr },
    activations: Object.values(activations).map(a => ({ executor: a.executor,
      model: a.model, sessionId: a.sessionId ?? null, requestId: a.requestId,
      mandateId: a.mandateId, status: a.status, tokens: a.tokens ?? null })),
    evidenceDir: base, humanTransportInterventions: 0 }));
} catch (error) {
  console.error(/^[A-Z0-9_]+$/.test(error.message) ? error.message : 'LOCAL_CYCLE_FAILED');
  process.exitCode = 1;
}
