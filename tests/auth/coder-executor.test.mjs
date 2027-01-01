import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { linkSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { acknowledgeRevertedBuild, copyAuthorizedPng, preflightCoder, runCoderAttempt, validateCoderPrepared }
  from '../../operations/private-community/coder-executor.mjs';
import { claimPreparationBudget, preparationFingerprint } from '../../operations/private-community/coop-dd01-tick.mjs';
import { dispatchDailyBeta } from '../../operations/private-community/coop46-dispatch-beta.mjs';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';

const aider = realpathSync('/Users/alexandrechagasleaocryptoboy/.local/bin/aider');
const sha = value => createHash('sha256').update(value).digest('hex');
const git = (dir, ...args) => {
  const out = spawnSync('/usr/bin/git', ['-C', dir, ...args], { encoding: 'utf8' });
  assert.equal(out.status, 0, out.stderr);
  return out.stdout.trim();
};
const roots = [];
const preserved = new Set();
function fixture({ claim = true, png = false, pngFail = false } = {}) {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'digitap-coder-test-'));
  roots.push(root);
  const repo = join(root, 'repo'), dailyDir = join(root, 'daily');
  mkdirSync(join(repo, 'src'), { recursive: true, mode: 0o700 });
  mkdirSync(join(dailyDir, 'slots'), { recursive: true, mode: 0o700 });
  writeFileSync(join(repo, 'src/message.js'), "export const message = 'before';\n");
  writeFileSync(join(repo, 'package.json'), JSON.stringify({ scripts: { build: 'node build.mjs' } }));
  writeFileSync(join(repo, 'build.mjs'),
    "import { message } from './src/message.js'; if (message !== 'after') process.exit(1);\n");
  if (png) {
    writeFileSync(join(repo, 'src/logo.png'), 'old');
    writeFileSync(join(repo, 'build.mjs'), pngFail ? "process.exit(1);" : "import { readFileSync } from 'node:fs'; if (readFileSync('src/logo.png')[0] !== 137) process.exit(1);");
  }
  git(repo, 'init', '-q');
  git(repo, 'add', '.');
  git(repo, '-c', 'user.name=Local Fixture', '-c', 'user.email=fixture@invalid.local',
    'commit', '-qm', 'initial');
  const baseCommit = git(repo, 'rev-parse', 'HEAD');
  const source = randomUUID(), activityId = randomUUID(), mandateId = randomUUID();
  const projectId = randomUUID(), groupId = randomUUID();
  const participantId = randomUUID(), requesterId = randomUUID(), attemptId = randomUUID();
  const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
  const coderConfigPath = join(root, 'coder.json');
  writeFileSync(coderConfigPath, JSON.stringify({ model: 'qwen2.5-coder:3b',
    modelDigest: 'f72c60cabf62',
    aiderBinary: aider, aiderSha256: sha(readFileSync(aider)), baseCommit,
    allowedPaths: ['src/message.js'],
    buildCommand: [process.execPath, 'build.mjs'] }), { mode: 0o600 });
  if (png) {
    const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQd8AAAAASUVORK5CYII=', 'base64');
    const bytesFile = join(root, 'owner.png');
    writeFileSync(bytesFile, bytes, { mode: 0o600 });
    writeFileSync(coderConfigPath, JSON.stringify({ source, requesterId, activityId, mandateId,
      expectedSha256: sha(bytes), bytesFile, baseCommit, allowedPaths: ['src/logo.png'],
      buildCommand: [process.execPath, 'build.mjs'] }));
  }
  const dailyDispatchPath = join(dailyDir, 'daily-dispatch.json');
  const daily = { version: 1, origin: 'https://beta-homolog.digitap.com.br',
    agent: 'Aider', model: 'qwen2.5-coder:3b', purpose: 'responder',
    activityId, projectId, groupId, mandateId, participantId, expiresAt,
    startsAt: new Date(Date.now() - 1000).toISOString(),
    externalInferenceAuthorized: true, commit: baseCommit };
  if (png) Object.assign(daily, { agent: 'declarado', model: null, externalInferenceAuthorized: false });
  writeFileSync(dailyDispatchPath, JSON.stringify(daily), { mode: 0o600 });
  const budgetFile = join(root, 'budget.json');
  const config = { ...daily, executorKind: png ? 'PNG' : 'Aider', repoDir: repo,
    coderConfigPath, dailyDispatchPath, budgetFile };
  const tickConfigPath = join(root, 'tick.json');
  const command = [process.execPath,
    new URL('../../operations/private-community/coder-executor.mjs', import.meta.url).pathname,
    tickConfigPath, coderConfigPath];
  config.prepareCommand = command;
  writeFileSync(tickConfigPath, JSON.stringify(config), { mode: 0o600 });
  const fingerprint = preparationFingerprint(command);
  writeFileSync(budgetFile, JSON.stringify({ limit: 1, used: 0, remaining: 1,
    exhausted: false, authorization: { mandateId, participantId,
      additionalCostBRL: 0, evidence: 'local-fixture-authorized',
      expiresAt, commandFingerprint: fingerprint } }), { mode: 0o600 });
  const receipt = { activityId, mandateId, agent: 'Aider',
    participant: { id: participantId, client: 'Aider' },
    request: { id: source, activityId, participant: { id: requesterId },
      text: 'In src/message.js, replace the string before with after. Keep the export.' } };
  if (png) {
    receipt.agent = receipt.participant.client = daily.agent;
    receipt.request.text = `PNG src/logo.png ${sha(readFileSync(join(root, 'owner.png')))} ${baseCommit}`;
  }
  const intent = { source, mandateId, expiresAt: Date.parse(expiresAt), commit: baseCommit };
  process.env.DIGITAP_COMMAND_FINGERPRINT = fingerprint;
  if (claim) assert.equal(claimPreparationBudget(config, daily, source, Date.now(), attemptId), 'CLAIMED');
  return { root, repo, dailyDir, source, attemptId, config, daily, receipt, intent,
    baseCommit, projectId, groupId };
}
test.after(() => roots.filter(root => !preserved.has(root))
  .forEach(root => rmSync(root, { recursive: true, force: true })));

test('PNG recovery archives a reverted build and keeps its unit consumed', () => {
  const f = fixture({ png: true, pngFail: true });
  assert.throws(() => runCoderAttempt(f.config, f.receipt, f.intent, {
    attemptId: f.attemptId, invoke: () => assert.fail('unexpected inference'),
  }), /CODER_BUILD_FAILED/);
  assert.throws(() => acknowledgeRevertedBuild({ ...f.config, executorKind: 'Aider' },
    f.source, f.attemptId), /CODER_RECOVERY_UNPROVEN/);
  acknowledgeRevertedBuild(f.config, f.source, f.attemptId);
  assert.throws(() => claimPreparationBudget(f.config, f.daily, f.source, Date.now(),
    randomUUID()), /COGNITIVE_BUDGET_EXHAUSTED/);
});

test('the DigItap logo cannot be approved by a fixture build', () => {
  const f = fixture({ png: true, claim: false });
  const target = 'public/branding/digitap-horizontal-approved.png';
  const coder = JSON.parse(readFileSync(f.config.coderConfigPath, 'utf8'));
  writeFileSync(f.config.coderConfigPath, JSON.stringify({ ...coder, allowedPaths: [target] }));
  f.receipt.request.text = `PNG ${target} ${coder.expectedSha256} ${coder.baseCommit}`;
  assert.throws(() => preflightCoder(f.config, f.receipt, f.intent), /CODER_TASK_SCOPE/);
});

test('PNG binds the HTTPS request and recovers the built commit without inference', () => {
  const f = fixture({ png: true });
  const opts = { attemptId: f.attemptId, invoke: () => assert.fail('unexpected inference') };
  assert.throws(() => runCoderAttempt(f.config, { ...f.receipt, request: { ...f.receipt.request,
    text: 'different' } }, f.intent, opts), /PNG_OPERATION_SCOPE/);
  const result = runCoderAttempt(f.config, f.receipt, f.intent, opts);
  assert.equal(result.executor, 'PNG');
  assert.equal(result.model, null);
  assert.equal(validateCoderPrepared(f.config, join(f.dailyDir, 'slots', f.source, 'prepared.json')).commit,
    result.commit);
  assert.equal(git(f.repo, 'rev-parse', 'HEAD'), f.baseCommit);
});

test('one authorized local edit builds before commit and remains recoverable', () => {
  const f = fixture();
  process.env.SUPABASE_SECRET_KEY = 'must-not-enter-model';
  const result = runCoderAttempt(f.config, f.receipt, f.intent, {
    attemptId: f.attemptId,
    invoke: ({ worktree, env }) => {
      assert.equal(env.SUPABASE_SECRET_KEY, undefined);
      writeFileSync(join(worktree, 'src/message.js'), "export const message = 'after';\n");
      assert.equal(git(worktree, 'status', '--porcelain=v1', '--untracked-files=all'),
        'M src/message.js');
      return { status: 0 };
    },
  });
  assert.match(result.commit, /^[a-f0-9]{40}$/);
  assert.notEqual(result.commit, f.baseCommit);
  assert.equal(git(f.repo, 'rev-parse', 'refs/digitap-coder/' + f.source), result.commit);
  assert.equal(git(f.repo, 'show', result.commit + ':src/message.js'),
    "export const message = 'after';");
  assert.equal(git(f.repo, 'rev-parse', 'HEAD'), f.baseCommit);
  assert.equal(validateCoderPrepared(f.config, join(f.dailyDir, 'slots', f.source, 'prepared.json')).commit,
    result.commit);
  delete process.env.SUPABASE_SECRET_KEY;
});

test('failed build produces no commit and reverts only the attempt worktree', () => {
  const f = fixture();
  assert.throws(() => runCoderAttempt(f.config, f.receipt, f.intent, {
    attemptId: f.attemptId,
    invoke: ({ worktree }) => {
      writeFileSync(join(worktree, 'src/message.js'), "export const message = 'broken';\n");
      return { status: 0 };
    },
  }), /CODER_BUILD_FAILED/);
  assert.equal(git(f.repo, 'rev-parse', 'HEAD'), f.baseCommit);
  assert.equal(existsSync(join(f.dailyDir, 'slots', f.source, 'prepared.json')), false);
  assert.match(readFileSync(join(f.dailyDir, 'slots', f.source, 'coder-observation.json'), 'utf8'),
    /FAILED_REVERTED/);
});

test('explicit recovery preserves spent unit and refuses a mismatched attempt', () => {
  const f = fixture();
  assert.throws(() => runCoderAttempt(f.config, f.receipt, f.intent, {
    attemptId: f.attemptId,
    invoke: ({ worktree }) => {
      writeFileSync(join(worktree, 'src/message.js'), "export const message = 'invalid';\n");
      return { status: 0 };
    },
  }), /CODER_BUILD_FAILED/);
  assert.throws(() => acknowledgeRevertedBuild(f.config, f.source, randomUUID()), /RECOVERY_UNPROVEN/);
  acknowledgeRevertedBuild(f.config, f.source, f.attemptId);
  assert.throws(() => claimPreparationBudget(f.config, f.daily, f.source, Date.now(), randomUUID()),
    /COGNITIVE_BUDGET_EXHAUSTED/);
});

test('out of scope edit is rejected before build and commit', () => {
  const f = fixture();
  assert.throws(() => runCoderAttempt(f.config, f.receipt, f.intent, {
    attemptId: f.attemptId,
    invoke: ({ worktree }) => {
      writeFileSync(join(worktree, 'src/message.js'), "export const message = 'after';\n");
      writeFileSync(join(worktree, 'src/other.js'), 'export const other = true;\n');
      return { status: 0 };
    },
  }), /CODER_DIFF_SCOPE/);
  assert.equal(git(f.repo, 'rev-parse', 'HEAD'), f.baseCommit);
  assert.equal(existsSync(join(f.dailyDir, 'slots', f.source, 'prepared.json')), false);
});

test('PNG replacement leaves a hard-linked file outside scope untouched', () => {
  const f = fixture();
  const bytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQd8AAAAASUVORK5CYII=',
    'base64');
  const outside = join(f.root, 'other');
  writeFileSync(outside, 'original');
  linkSync(outside, join(f.repo, 'src/logo.png'));
  const bytesFile = join(f.root, 'authorized.png');
  writeFileSync(bytesFile, bytes, { mode: 0o600 });
  copyAuthorizedPng({ bytesFile, expectedSha256: sha(bytes), worktree: f.repo,
    targetPath: 'src/logo.png', allowedPaths: ['src/logo.png'] });
  assert.equal(readFileSync(outside, 'utf8'), 'original');
  assert.deepEqual(readFileSync(join(f.repo, 'src/logo.png')), bytes);
});

test('provided PNG bytes are pinned and copied without model access', () => {
  const f = fixture();
  const bytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQd8AAAAASUVORK5CYII=',
    'base64');
  const source = join(f.root, 'owner-image.png');
  writeFileSync(source, bytes, { mode: 0o600 });
  const targetPath = 'src/logo.png';
  const result = copyAuthorizedPng({ bytesFile: source, expectedSha256: sha(bytes),
    worktree: f.repo, targetPath, allowedPaths: [targetPath] });
  assert.equal(result.sha256, sha(readFileSync(join(f.repo, targetPath))));
  assert.throws(() => copyAuthorizedPng({ bytesFile: source, expectedSha256: '0'.repeat(64),
    worktree: f.repo, targetPath, allowedPaths: [targetPath] }), /CODER_PNG_INTEGRITY/);
  assert.throws(() => copyAuthorizedPng({ bytesFile: source, expectedSha256: sha(bytes),
    worktree: f.repo, targetPath: '../outside.png', allowedPaths: ['../outside.png'] }),
  /CODER_PATH_SCOPE/);
});

test('changed coder configuration cannot reuse an economic claim', () => {
  const f = fixture();
  const current = JSON.parse(readFileSync(f.config.coderConfigPath, 'utf8'));
  writeFileSync(f.config.coderConfigPath, JSON.stringify({ ...current, timeoutMs: 60000 }),
    { mode: 0o600 });
  assert.throws(() => runCoderAttempt(f.config, f.receipt, f.intent, {
    attemptId: f.attemptId, invoke: () => assert.fail('must not invoke') }),
  /CODER_ECONOMIC_SCOPE/);
  assert.equal(existsSync(join(f.dailyDir, 'slots', f.source, 'coder-observation.json')), false);
});

test('economic window must cover inference, build, and termination before claim', () => {
  const f = fixture({ claim: false });
  const nearExpiry = Date.parse(f.daily.expiresAt) - 120000;
  assert.throws(() => claimPreparationBudget(f.config, f.daily, f.source,
    nearExpiry, f.attemptId), /ECONOMIC_WINDOW_TOO_SHORT/);
  assert.equal(existsSync(join(f.dailyDir, 'slots', f.source, 'economic-claimed.json')), false);
});

test('real Aider and local Qwen edit, build, and commit in one isolated attempt',
  { skip: process.env.CODER_REAL !== '1' }, () => {
    const f = fixture();
    const result = runCoderAttempt(f.config, f.receipt, f.intent, { attemptId: f.attemptId });
    assert.match(result.commit, /^[a-f0-9]{40}$/);
    assert.equal(git(f.repo, 'show', result.commit + ':src/message.js'),
      "export const message = 'after';");
    assert.equal(git(f.repo, 'rev-parse', 'HEAD'), f.baseCommit);
    assert.equal(validateCoderPrepared(f.config,
      join(f.dailyDir, 'slots', f.source, 'prepared.json')).commit, result.commit);
  });

test('ALE dispatches a new local demand to real Aider and journals one confirmed result',
  { skip: process.env.CODER_ALE_REAL !== '1' }, async () => {
    const f = fixture({ claim: false });
    const entryId = randomUUID(), entries = [];
    const participant = { id: f.daily.participantId, client: 'Aider' };
    const client = {
      async list() {
        return { agent: 'Aider', participant, mandateId: f.daily.mandateId,
          projectId: f.projectId, groupId: f.groupId, activityId: f.daily.activityId,
          purpose: 'responder', expiresAt: f.daily.expiresAt,
          tasks: [{ id: f.source, createdAt: new Date().toISOString() }] };
      },
      async operate(action, source, mandate) {
        assert.equal(source, f.source);
        assert.equal(mandate, f.daily.mandateId);
        if (action.action === 'read') return { ...f.receipt, projectId: f.projectId,
          groupId: f.groupId, request: { ...f.receipt.request, version: 1 } };
        if (action.action === 'contribute') {
          entries.push({ id: entryId, source, activityId: f.daily.activityId,
            mandateId: mandate, author: 'Aider', participant,
            text: action.text, commit: action.commit });
          return { entryId, repeated: false };
        }
        if (action.action === 'recover') return { agent: 'Aider', mandateId: mandate,
          entries };
        if (action.action === 'confirm') return { status: 'CONFIRMADA', entryId };
        assert.fail('unexpected local port action');
      },
    };
    const result = await dispatchDailyBeta(f.dailyDir, { client,
      attemptId: f.attemptId,
      prepare: async (receipt, intent) => {
        assert.equal(claimPreparationBudget(f.config, f.daily, intent.source,
          Date.now(), f.attemptId), 'CLAIMED');
        return runCoderAttempt(f.config, receipt, intent, { attemptId: f.attemptId });
      } });
    assert.equal(result.status, 'RESULT_RECORDED');
    assert.equal(result.contribution, entryId);
    assert.equal(entries.length, 1);
    assert.match(entries[0].commit, /^[a-f0-9]{40}$/);
    assert.equal(git(f.repo, 'show', entries[0].commit + ':src/message.js'),
      "export const message = 'after';");
    assert.equal(new StateStore(join(f.dailyDir, 'journal'))
      .read().dailyDispatch.completed[f.source], entryId);
    preserved.add(f.root);
    console.log(JSON.stringify({ localProof: true, root: f.root, source: f.source,
      entryId, commit: entries[0].commit, executor: 'Aider',
      model: 'qwen2.5-coder:3b', backend: 'local-fixture' }));
  });

test('PNG dispatch confirms one local contribution with inference disabled', async () => {
    const f = fixture({ png: true, claim: false });
    const entryId = randomUUID(), entries = [];
    const participant = { id: f.daily.participantId, client: 'declarado' };
    const client = {
      async list() {
        return { agent: 'declarado', participant, mandateId: f.daily.mandateId,
          projectId: f.projectId, groupId: f.groupId, activityId: f.daily.activityId,
          purpose: 'responder', expiresAt: f.daily.expiresAt,
          tasks: [{ id: f.source, createdAt: new Date().toISOString() }] };
      },
      async operate(action, source, mandate) {
        assert.equal(source, f.source);
        assert.equal(mandate, f.daily.mandateId);
        if (action.action === 'read') return { ...f.receipt, projectId: f.projectId,
          groupId: f.groupId, request: { ...f.receipt.request, version: 1 } };
        if (action.action === 'contribute') {
          entries.push({ id: entryId, source, activityId: f.daily.activityId,
            mandateId: mandate, author: 'declarado', participant,
            text: action.text, commit: action.commit });
          return { entryId, repeated: false };
        }
        if (action.action === 'recover') return { agent: 'declarado', mandateId: mandate,
          entries };
        if (action.action === 'confirm') return { status: 'CONFIRMADA', entryId };
        assert.fail('unexpected local port action');
      },
    };
    const result = await dispatchDailyBeta(f.dailyDir, { client, deterministicPng: true, allowedSourceId: f.source,
      attemptId: f.attemptId,
      prepare: async (receipt, intent) => {
        assert.equal(claimPreparationBudget(f.config, f.daily, intent.source,
          Date.now(), f.attemptId), 'CLAIMED');
        return runCoderAttempt(f.config, receipt, intent, { attemptId: f.attemptId });
      } });
    assert.equal(result.status, 'RESULT_RECORDED');
    assert.equal(result.contribution, entryId);
    assert.equal(entries.length, 1);
    assert.match(entries[0].commit, /^[a-f0-9]{40}$/);
    assert.equal(git(f.repo, 'rev-parse', 'refs/digitap-coder/' + f.source), entries[0].commit);
});
