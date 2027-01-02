/** Local code editor. The caller owns discovery, mandate and the economic claim. */
import { StateStore } from '../connect-01/ale-001/formation-state.mjs';
import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { authorizationId, coderWindowMs, preparationFingerprint } from './coop-dd01-tick.mjs';

const need = (value, code) => { if (!value) throw Error(code); };
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const sha = value => createHash('sha256').update(value).digest('hex');
const model = 'qwen2.5-coder:3b';
const logoPath = 'public/branding/digitap-horizontal-approved.png';
const nextCli = 'node_modules/next/dist/bin/next';
const run = (command, args, options = {}) => spawnSync(command, args, {
  encoding: 'utf8', maxBuffer: 1024 * 1024, timeout: 30000, ...options,
});
const git = (dir, args, options = {}) => run('/usr/bin/git', ['-C', dir, ...args], options);

function privateJson(path) {
  need(isAbsolute(path), 'CODER_PRIVATE_PATH');
  const stat = lstatSync(path);
  need(stat.isFile() && !stat.isSymbolicLink() && stat.uid === process.getuid() &&
    !(stat.mode & 0o077) && stat.size <= 16384, 'CODER_PRIVATE_FILE');
  return JSON.parse(readFileSync(path, 'utf8'));
}
function scopePath(path) {
  need(typeof path === 'string' && path.length > 0 && path.length <= 240 &&
    !isAbsolute(path) && !path.startsWith('-') && !path.includes('\\') &&
    path.split('/').every(part => part && part !== '.' && part !== '..' && part !== '.git'),
  'CODER_PATH_SCOPE');
  return path;
}
function gitOutput(dir, args) {
  const result = git(dir, args);
  need(result.status === 0 && !result.error, 'CODER_GIT_FAILED');
  return result.stdout.trim();
}
function assertClean(dir) {
  need(gitOutput(dir, ['status', '--porcelain=v1', '--untracked-files=all']) === '', 'CODER_DIRTY_WORKTREE');
}
function changedPaths(dir) {
  const result = git(dir, ['status', '--porcelain=v1', '--untracked-files=all']);
  need(result.status === 0, 'CODER_GIT_FAILED');
  const changed = result.stdout.trimEnd();
  return changed ? changed.split('\n').map(line => line.slice(3).trim()).sort() : [];
}
function safeEnv(home, aider = null) {
  const venv = aider ? dirname(dirname(aider)) : null;
  return { HOME: home, TMPDIR: home, XDG_CONFIG_HOME: home,
    XDG_CACHE_HOME: home, PATH: '/usr/bin:/bin:/usr/local/bin',
    LANG: 'C.UTF-8', NO_PROXY: 'localhost,127.0.0.1',
    no_proxy: 'localhost,127.0.0.1', OLLAMA_HOST: '127.0.0.1:11434',
    OLLAMA_API_BASE: 'http://127.0.0.1:11434',
    AIDER_ANALYTICS: 'false', DO_NOT_TRACK: '1',
    ...(venv ? { VIRTUAL_ENV: venv,
      PYTHONPATH: join(venv, 'lib/python3.12/site-packages') } : {}) };
}
export function jailProfile(root, worktree, aider) {
  const runtime = dirname(dirname(aider));
  const pythonLink = join(dirname(aider), 'python');
  const python = realpathSync(pythonLink);
  const pythonRoot = dirname(dirname(python));
  return '(version 1) (allow default)' +
    ' (deny file-read* (subpath "/Users"))' +
    ' (deny file-read* (subpath "/private/tmp"))' +
    ' (deny file-read* (subpath "/private/var"))' +
    ' (allow file-read-metadata (subpath "/private/var"))' +
    ` (allow file-read* (subpath ${JSON.stringify(runtime)}))` +
    ` (allow file-read* (subpath ${JSON.stringify(pythonRoot)}))` +
    ` (allow file-read* (subpath ${JSON.stringify(root)}))` +
    ` (allow file-read* (subpath ${JSON.stringify(worktree)}))` +
    ' (deny file-write*)' +
    ` (allow file-write* (subpath ${JSON.stringify(root)}))` +
    ` (allow file-write* (subpath ${JSON.stringify(worktree)}))` +
    ' (deny network-outbound)' +
    ' (allow network-outbound (remote ip "localhost:11434"))' +
    ' (deny process-exec)' +
    ` (allow process-exec (literal ${JSON.stringify(aider)}))` +
    ` (allow process-exec (literal ${JSON.stringify(pythonLink)}))` +
    ` (allow process-exec (literal ${JSON.stringify(python)}))`;
}
function buildJailProfile(root, worktree, command) {
  const node = realpathSync(command);
  return '(version 1) (allow default)' +
    ' (deny file-read* (subpath "/Users"))' +
    ' (deny file-read* (subpath "/private/tmp"))' +
    ' (deny file-read* (subpath "/private/var"))' +
    ' (allow file-read-metadata (subpath "/private/var"))' +
    ` (allow file-read* (subpath ${JSON.stringify(root)}))` +
    ` (allow file-read* (subpath ${JSON.stringify(worktree)}))` +
    ' (deny file-write*)' +
    ` (allow file-write* (subpath ${JSON.stringify(root)}))` +
    ` (allow file-write* (subpath ${JSON.stringify(worktree)}))` +
    ' (deny network-outbound) (deny process-exec)' +
    ` (allow process-exec (literal ${JSON.stringify(node)}))`;
}

/** The supplied PNG is copied byte-for-byte; it is never sent to the model. */
export function copyAuthorizedPng({ bytesFile, expectedSha256, worktree, targetPath, allowedPaths }) {
  need(isAbsolute(bytesFile) && isAbsolute(worktree) &&
    /^[a-f0-9]{64}$/.test(expectedSha256) && Array.isArray(allowedPaths) &&
    allowedPaths.includes(scopePath(targetPath)), 'CODER_PNG_SCOPE');
  const source = lstatSync(bytesFile);
  need(source.isFile() && !source.isSymbolicLink() && source.uid === process.getuid() &&
    !(source.mode & 0o077) && source.size > 45 && source.size <= 10 * 1024 * 1024,
  'CODER_PNG_SOURCE');
  const data = readFileSync(bytesFile);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  need(data.subarray(0, 8).equals(signature) &&
    data.toString('ascii', 12, 16) === 'IHDR' &&
    data.readUInt32BE(16) > 0 && data.readUInt32BE(20) > 0 &&
    data.toString('ascii', data.length - 8, data.length - 4) === 'IEND' &&
    sha(data) === expectedSha256, 'CODER_PNG_INTEGRITY');
  const root = realpathSync(worktree);
  const target = join(root, targetPath);
  need(realpathSync(dirname(target)).startsWith(root + sep) &&
    (!existsSync(target) || (lstatSync(target).isFile() &&
      !lstatSync(target).isSymbolicLink())), 'CODER_PNG_SCOPE');
  // Replace the directory entry without mutating another hard link to the old inode.
  const staged = join(dirname(target), '.digitap-' + randomUUID());
  writeFileSync(staged, data, { flag: 'wx', mode: 0o600 });
  try {
    need(sha(readFileSync(staged)) === expectedSha256, 'CODER_PNG_INTEGRITY');
    renameSync(staged, target);
  } finally {
    rmSync(staged, { force: true });
  }
  return { targetPath, sha256: expectedSha256, bytes: data.length };
}

/** Static scope check. A shared Ollama daemon is deliberately not promoted to full E7. */
export function preflightCoder(config, receipt, intent) {
  const png = config?.executorKind === 'PNG';
  need((png ? config.agent === 'declarado' && !config.inferenceMode && !config.model &&
    config.externalInferenceAuthorized === false : config?.executorKind === 'Aider' &&
    config.model === model && config.agent === 'Aider') && config.purpose === 'responder' &&
    uuid.test(config.activityId) && uuid.test(config.mandateId) &&
    uuid.test(config.participantId) && uuid.test(intent.source) &&
    intent.source === receipt?.request?.id &&
    receipt.activityId === config.activityId && receipt.mandateId === config.mandateId &&
    receipt.agent === config.agent && receipt.participant?.id === config.participantId &&
    receipt.request?.activityId === config.activityId &&
    uuid.test(receipt.request.participant?.id) &&
    receipt.request.participant.id !== config.participantId &&
    intent.mandateId === config.mandateId &&
    Date.parse(config.expiresAt) > Date.now(),
  'CODER_AUTHORITY_SCOPE');
  need(isAbsolute(config.repoDir) && isAbsolute(config.coderConfigPath), 'CODER_REPO_SCOPE');
  const coder = privateJson(config.coderConfigPath);
  need(intent.commit === coder.baseCommit && (png || (coder.model === model &&
    /^[a-f0-9]{12}$/.test(coder.modelDigest) &&
    isAbsolute(coder.aiderBinary) &&
    /^[a-f0-9]{64}$/.test(coder.aiderSha256))) &&
    /^[a-f0-9]{40}$/.test(coder.baseCommit) &&
    Array.isArray(coder.allowedPaths) && coder.allowedPaths.length > 0 &&
    coder.allowedPaths.length <= 12 && coder.allowedPaths.every(scopePath) &&
    new Set(coder.allowedPaths).size === coder.allowedPaths.length &&
    Array.isArray(coder.buildCommand) && coder.buildCommand.length > 0 &&
    coder.buildCommand.every(x => typeof x === 'string' && x.length <= 120) &&
    realpathSync(coder.buildCommand[0]) === realpathSync(process.execPath) &&
    (coder.allowedPaths.includes(logoPath)
      ? png && coder.buildCommand.length === 4 && coder.buildCommand[1] === nextCli &&
        coder.buildCommand[2] === 'build' && coder.buildCommand[3] === '--webpack'
      : coder.buildCommand.length === 2 && scopePath(coder.buildCommand[1])) &&
    !coder.allowedPaths.includes(coder.buildCommand[1]) &&
    typeof receipt.request.text === 'string' && receipt.request.text.length <= 1800,
  'CODER_TASK_SCOPE');
  const repo = realpathSync(config.repoDir);
  need(gitOutput(repo, ['rev-parse', 'HEAD']) === coder.baseCommit, 'CODER_BASE_CHANGED');
  assertClean(repo);
  for (const path of coder.allowedPaths) {
    const candidate = join(repo, path);
    need(existsSync(candidate) && lstatSync(candidate).isFile() &&
      !lstatSync(candidate).isSymbolicLink() &&
      realpathSync(candidate).startsWith(repo + sep), 'CODER_PATH_SCOPE');
  }
  if (coder.allowedPaths.includes(logoPath)) {
    const lock = JSON.parse(readFileSync(join(repo, 'package-lock.json'), 'utf8'));
    const modules = join(repo, 'node_modules');
    need(realpathSync(modules) === modules &&
      realpathSync(join(repo, nextCli)).startsWith(modules + sep) &&
      JSON.parse(readFileSync(join(modules, 'next/package.json'), 'utf8')).version ===
        lock.packages?.['node_modules/next']?.version, 'LOGO_BUILD_DEPENDENCIES');
  } else {
    need(gitOutput(repo, ['ls-files', '--error-unmatch', '--', coder.buildCommand[1]]) ===
      coder.buildCommand[1], 'CODER_BUILD_SCOPE');
  }
  if (png) {
    const target = coder.allowedPaths[0];
    need(coder.allowedPaths.length === 1 && target.endsWith('.png') &&
      coder.source === intent.source && coder.requesterId === receipt.request.participant.id &&
      coder.activityId === config.activityId && coder.mandateId === config.mandateId &&
      receipt.request.text === `PNG ${target} ${coder.expectedSha256} ${coder.baseCommit}` &&
      /^[a-f0-9]{64}$/.test(coder.expectedSha256) && isAbsolute(coder.bytesFile) &&
      sha(readFileSync(coder.bytesFile)) === coder.expectedSha256 &&
      sha(readFileSync(join(repo, target))) !== coder.expectedSha256, 'PNG_OPERATION_SCOPE');
    return { executor: 'PNG', model: null, source: intent.source, baseCommit: coder.baseCommit,
      allowedPaths: coder.allowedPaths, sha256: coder.expectedSha256, isolation: 'DETERMINISTIC_BUILD_JAIL' };
  }
  const aider = realpathSync(coder.aiderBinary);
  need(sha(readFileSync(aider)) === coder.aiderSha256, 'CODER_AIDER_CHANGED');
  const version = run(aider, ['--version'], { env: safeEnv(tmpdir()), timeout: 5000 });
  need(version.status === 0 && /^aider 0\.86\.2/.test(version.stdout.trim()), 'CODER_AIDER_CHANGED');
  const tags = run('/usr/local/bin/ollama', ['list'],
    { timeout: 5000, env: safeEnv(tmpdir()) });
  need(tags.status === 0 && tags.stdout.split('\n').some(line => {
    const fields = line.trim().split(/\s+/);
    return fields[0] === model && fields[1] === coder.modelDigest;
  }),
    'CODER_MODEL_UNAVAILABLE');
  return { executor: 'Aider', model, source: intent.source, mandateId: config.mandateId,
    allowedPaths: coder.allowedPaths, baseCommit: coder.baseCommit,
    modelDigest: coder.modelDigest,
    aiderSha256: coder.aiderSha256, serverContainment: 'SHARED_OLLAMA_UNVERIFIED' };
}

/** One claimed attempt. Unknown model effects keep the worktree and block retry. */
export function validateCoderPrepared(config, path) {
  const prepared = privateJson(path);
  const claim = privateJson(join(dirname(path), 'economic-claimed.json'));
  need(prepared.source === claim.source && prepared.activityId === claim.activityId &&
    prepared.mandateId === claim.mandateId &&
    prepared.participantId === claim.participantId &&
    prepared.attemptId === claim.attemptId &&
    prepared.authorizationId === claim.authorizationId &&
    /^[a-f0-9]{40}$/.test(prepared.commit) &&
    typeof prepared.text === 'string' && prepared.text.length > 0 &&
    prepared.executor === config.executorKind &&
    prepared.model === (config.executorKind === 'PNG' ? null : model) &&
    gitOutput(config.repoDir, ['rev-parse', 'refs/digitap-coder/' + claim.source]) === prepared.commit,
  'CODER_PREPARED_PROVENANCE');
  return prepared;
}

export function runCoderAttempt(config, receipt, intent, options = {}) {
  const technical = preflightCoder(config, receipt, intent);
  const coder = privateJson(config.coderConfigPath);
  const { executor, model: usedModel } = technical;
  const dispatch = dirname(config.dailyDispatchPath);
  const claim = privateJson(join(dispatch, 'slots', intent.source, 'economic-claimed.json'));
  const budget = privateJson(config.budgetFile);
  const attemptId = options.attemptId ?? process.env.DIGITAP_ATTEMPT_ID;
  need(uuid.test(attemptId) && claim.source === intent.source &&
    claim.activityId === config.activityId && claim.mandateId === config.mandateId &&
    claim.participantId === config.participantId &&
    claim.attemptId === attemptId &&
    claim.authorizationId === authorizationId(budget.authorization) &&
    claim.commandFingerprint === process.env.DIGITAP_COMMAND_FINGERPRINT &&
    claim.commandFingerprint === budget.authorization?.commandFingerprint &&
    config.prepareCommand?.includes(config.coderConfigPath) &&
    claim.commandFingerprint === preparationFingerprint(config.prepareCommand) &&
    budget.authorization?.additionalCostBRL === 0 &&
    Math.min(Date.parse(budget.authorization.expiresAt), Date.parse(config.expiresAt)) -
      Date.now() >= coderWindowMs(config), 'CODER_ECONOMIC_SCOPE');
  const slot = join(dispatch, 'slots', intent.source);
  const observationPath = join(slot, 'coder-observation.json');
  need(!existsSync(observationPath), 'CODER_ATTEMPT_ALREADY_STARTED');
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'digitap-coder-')));
  chmodSync(root, 0o700);
  const worktree = join(root, 'worktree');
  const home = join(root, 'home');
  mkdirSync(home, { mode: 0o700 });
  const observation = { source: intent.source, attemptId, mandateId: config.mandateId,
    authorizationId: claim.authorizationId, worktree, model: usedModel, executor,
    startedAt: new Date().toISOString(), status: 'STARTED' };
  writeFileSync(observationPath, JSON.stringify(observation), { flag: 'wx', mode: 0o600 });
  let uncertain = false;
  let committed = false;
  try {
    const add = git(config.repoDir, ['worktree', 'add', '--detach', worktree, coder.baseCommit]);
    need(add.status === 0, 'CODER_WORKTREE_FAILED');
    let edited = { status: 0 };
    if (executor === 'PNG') {
      copyAuthorizedPng({ ...coder, worktree, targetPath: coder.allowedPaths[0] });
    } else {
      const aider = realpathSync(coder.aiderBinary);
      const prompt = join(root, 'request.txt');
      writeFileSync(prompt,
        'Edite diretamente somente o arquivo indicado. Responda com a edição completa do arquivo; não apenas explique. Não execute comandos nem crie arquivos.\n' +
        receipt.request.text + '\n', { flag: 'wx', mode: 0o600 });
      const empty = join(root, 'empty');
      writeFileSync(empty, '', { flag: 'wx', mode: 0o600 });
      const emptyConfig = join(root, 'aider.yml');
      writeFileSync(emptyConfig, '{}\n', { flag: 'wx', mode: 0o600 });
      const profile = jailProfile(root, worktree, aider);
      const python = realpathSync(join(dirname(aider), 'python'));
      const childEnv = safeEnv(home, aider);
      const positive = run('/usr/bin/sandbox-exec', ['-p', profile, python, '-c',
        'import pathlib,sys; pathlib.Path(sys.argv[1]).read_bytes()',
        join(worktree, coder.allowedPaths[0])], { cwd: worktree, env: childEnv, timeout: 5000 });
      const negative = run('/usr/bin/sandbox-exec', ['-p', profile, python, '-c',
        'import pathlib,sys; pathlib.Path(sys.argv[1]).read_bytes()',
        join(process.env.HOME || '/Users', '.config/digitap/secrets.env')],
      { cwd: worktree, env: childEnv, timeout: 5000 });
      need(positive.status === 0, 'CODER_JAIL_POSITIVE_FAILED');
      need(negative.status !== 0 && !negative.stdout, 'CODER_JAIL_NEGATIVE_FAILED');
      const args = ['-p', profile, python, aider,
        '--model', 'ollama_chat/' + model, '--no-git', '--no-auto-commits',
        '--no-gitignore', '--no-auto-lint', '--no-auto-test', '--no-analytics',
        '--no-check-update', '--no-show-release-notes',
        '--no-suggest-shell-commands', '--no-stream',
        '--no-pretty', '--no-restore-chat-history', '--no-browser',
        '--edit-format', 'whole',
        '--no-fancy-input', '--map-tokens', '0', '--yes-always',
        '--env-file', empty, '--config', emptyConfig,
        '--input-history-file', join(root, 'input.history'),
        '--chat-history-file', join(root, 'chat.history'),
        '--llm-history-file', join(root, 'llm.history'),
        '--message-file', prompt, ...coder.allowedPaths];
      const invoke = options.invoke ?? (() => run('/usr/bin/sandbox-exec', args, {
        cwd: worktree, env: childEnv, timeout: coder.timeoutMs ?? 90000 }));
      uncertain = true;
      edited = invoke({ worktree, args, env: childEnv });
      if (edited.error?.code === 'ETIMEDOUT' || edited.signal) throw Error('CODER_INFERENCE_UNCERTAIN');
      uncertain = false;
      need(edited.status === 0, 'CODER_AIDER_FAILED');
    }
    const changed = changedPaths(worktree);
    writeFileSync(observationPath, JSON.stringify({ ...observation,
      status: 'EDIT_RETURNED', aiderExitCode: edited.status,
      stdoutBytes: Buffer.byteLength(edited.stdout ?? ''),
      stderrBytes: Buffer.byteLength(edited.stderr ?? ''), changedPaths: changed }));
    need(changed.length > 0, 'CODER_NO_EDIT');
    need(changed.every(path => coder.allowedPaths.includes(path)), 'CODER_DIFF_SCOPE');
    const logo = changed.includes(logoPath);
    if (logo) {
      need(!existsSync(join(worktree, '.next-mvp01')), 'LOGO_BUILD_OUTPUT_SCOPE');
      // Clone the installed dependencies into the isolated attempt. Do not install
      // packages or grant the build access to the operator's checkout.
      const modules = run('/bin/cp', [process.platform === 'linux' ? '-a' : '-cR', join(config.repoDir, 'node_modules'),
        join(worktree, 'node_modules')], { timeout: 30000 });
      need(modules.status === 0 && !modules.error, 'LOGO_BUILD_DEPENDENCIES');
    }
    const hosted = config.hostedPng === true && process.platform === 'linux' &&
      process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_EVENT_NAME === 'workflow_dispatch' &&
      process.env.DIGITAP_HOSTED_RUNNER === '1' && process.env.GITHUB_REPOSITORY === 'MMaia-jr/digitap';
    need(!config.hostedPng || (hosted && logo && executor === 'PNG'), 'PNG_HOSTED_SCOPE');
    const container = 'digitap-png-' + attemptId;
    let build;
    if (hosted) {
      try {
        build = run('/usr/bin/docker', ['run','--rm','--name',container,'--network','none','--cap-drop','ALL',
        '--security-opt','no-new-privileges','--user',`${process.getuid()}:${process.getgid()}`,
        '--mount',`type=bind,src=${worktree},dst=/work`,'--workdir','/work',
        '--env','HOME=/tmp','--env','NEXT_TELEMETRY_DISABLED=1','--env','DIGITAP_MVP01=1',
        'node:22.23.2-bookworm@sha256:dd5847a04b0deee391fa145f1f4c6d214196668b6bcc7988ebed67249f226844',
        'node',...coder.buildCommand.slice(1)], { timeout: coder.buildTimeoutMs ?? 120000 });
      } finally {
        // docker CLI timeout does not itself prove that the container stopped.
        if (build?.error || build?.signal) {
          run('/usr/bin/docker', ['rm','-f',container], { timeout: 10000 });
          const remaining = run('/usr/bin/docker', ['container','ls','-aq','--filter','name=^/'+container+'$'],
            { timeout: 10000 });
          if (remaining.status !== 0 || remaining.stdout.trim()) {
            uncertain = true;
            throw Error('PNG_BUILD_TERMINATION_UNCERTAIN');
          }
        }
      }
    } else {
      build = run('/usr/bin/sandbox-exec', ['-p', buildJailProfile(root, worktree, coder.buildCommand[0]),
        ...coder.buildCommand], {
        cwd: worktree, env: { ...safeEnv(home), NEXT_TELEMETRY_DISABLED: '1',
          ...(logo ? { DIGITAP_MVP01: '1' } : {}) }, timeout: coder.buildTimeoutMs ?? 120000 });
    }
    need(!build.error && build.status === 0 &&
      (!logo || existsSync(join(worktree, '.next-mvp01/BUILD_ID'))), 'CODER_BUILD_FAILED');
    const buildEvidence = hosted ? {
      runId: process.env.GITHUB_RUN_ID,
      buildIdSha256: sha(readFileSync(join(worktree, '.next-mvp01/BUILD_ID'))),
    } : null;
    if (hosted) need(/^[0-9]{1,24}$/.test(buildEvidence.runId ?? ''), 'PNG_BUILD_RUN_ID');
    if (logo) rmSync(join(worktree, '.next-mvp01'), { recursive: true });
    need(changedPaths(worktree).every(path => coder.allowedPaths.includes(path)),
      'CODER_DIFF_SCOPE');
    if (executor === 'PNG') {
      const target = join(worktree, coder.allowedPaths[0]);
      need(lstatSync(target).isFile() && sha(readFileSync(target)) === technical.sha256,
        'PNG_BUILD_MUTATION');
    }
    const addFiles = git(worktree, ['add', '--', ...changed]);
    need(addFiles.status === 0, 'CODER_STAGE_FAILED');
    const commit = git(worktree, ['-c', 'user.name=DigItap Local Coder',
      '-c', 'user.email=local-coder@digitap.invalid', 'commit', '-m',
      'chore(coder): fulfill local authorized request']);
    need(commit.status === 0, 'CODER_COMMIT_FAILED');
    const commitSha = gitOutput(worktree, ['rev-parse', 'HEAD']);
    committed = true;
    const ref = 'refs/digitap-coder/' + intent.source;
    need(git(config.repoDir, ['update-ref', ref, commitSha, '0'.repeat(40)]).status === 0,
      'CODER_REF_UNCERTAIN');
    const result = { text: `Executor local ${executor} concluiu alteração em ${changed.join(', ')}; build aprovado; commit ${commitSha}.`,
      commit: commitSha, changedPaths: changed, executor, model: usedModel,
      source: intent.source, attemptId, technical, buildEvidence };
    writeFileSync(join(slot, 'coder-result.json'), JSON.stringify(result),
      { flag: 'wx', mode: 0o600 });
    writeFileSync(join(slot, 'prepared.json'), JSON.stringify({
      source: intent.source, activityId: config.activityId, mandateId: config.mandateId,
      participantId: config.participantId, attemptId, authorizationId: claim.authorizationId,
      text: result.text, commit: commitSha, executor, model: usedModel, buildEvidence,
    }), { flag: 'wx', mode: 0o600 });
    writeFileSync(observationPath, JSON.stringify({ ...observation, status: 'COMMITTED', commit: commitSha }));
    return result;
  } catch (error) {
    writeFileSync(observationPath, JSON.stringify({ ...observation,
      status: uncertain || committed ? 'UNCERTAIN' : 'CLEANUP_PENDING',
      failure: /^[A-Z0-9_]+$/.test(error.message) ? error.message : 'CODER_FAILED' }));
    throw error;
  } finally {
    const final = JSON.parse(readFileSync(observationPath, 'utf8'));
    if (final.status !== 'UNCERTAIN') {
      git(config.repoDir, ['worktree', 'remove', '--force', worktree]);
      rmSync(root, { recursive: true, force: true });
      if (final.status === 'CLEANUP_PENDING' && final.failure === 'CODER_BUILD_FAILED' &&
          !existsSync(root) && !gitOutput(config.repoDir, ['worktree', 'list', '--porcelain']).includes(worktree)) {
        writeFileSync(observationPath, JSON.stringify({ ...final, status: 'FAILED_REVERTED',
          baseCommit: coder.baseCommit, cleanedAt: new Date().toISOString() }));
      }
    }
  }
}

// Offline recovery under the existing dispatch lease. Move the claim last so interruption
// leaves the source blocked. Archived claims still count against their original budget.
export function acknowledgeRevertedBuild(config, source, expectedAttempt) {
  need(['Aider', 'PNG'].includes(config.executorKind) && uuid.test(source) && uuid.test(expectedAttempt),
    'CODER_RECOVERY_SCOPE');
  const store = new StateStore(join(dirname(config.dailyDispatchPath), 'journal'));
  const unlock = store.lock('supervisor.lock');
  try {
    archiveRevertedBuild(config, source, expectedAttempt);
  } finally { unlock(); }
}

function archiveRevertedBuild(config, source, expectedAttempt) {
  const slots = join(dirname(config.dailyDispatchPath), 'slots');
  const slot = join(slots, source);
  const observation = privateJson(join(slot, 'coder-observation.json'));
  const claim = privateJson(join(slot, 'economic-claimed.json'));
  need(observation.status === 'FAILED_REVERTED' && observation.failure === 'CODER_BUILD_FAILED' &&
    observation.executor === config.executorKind &&
    observation.source === source && claim.source === source && observation.attemptId === expectedAttempt &&
    claim.attemptId === expectedAttempt && observation.authorizationId === claim.authorizationId &&
    observation.mandateId === claim.mandateId && claim.mandateId === config.mandateId &&
    claim.participantId === config.participantId && claim.activityId === config.activityId &&
    !existsSync(observation.worktree) && !existsSync(join(slot, 'prepared.json')) &&
    !existsSync(join(slot, 'claimed.json')) &&
    gitOutput(config.repoDir, ['rev-parse', 'HEAD']) === observation.baseCommit &&
    git(config.repoDir, ['show-ref', '--verify', '--quiet', 'refs/digitap-coder/' + source]).status === 1,
    'CODER_RECOVERY_UNPROVEN');
  assertClean(config.repoDir);
  const archive = join(slots, 'reverted-' + expectedAttempt);
  mkdirSync(archive, { mode: 0o700 });
  for (const name of ['coder-observation.json', 'economic-claimed.json'])
    renameSync(join(slot, name), join(archive, name));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[2] === '--acknowledge-reverted-build') {
      need(process.argv.length === 6, 'CODER_RECOVERY_SCOPE');
      acknowledgeRevertedBuild(privateJson(process.argv[3]), process.argv[4], process.argv[5]);
      process.stdout.write('FAILED_REVERTED_ACKNOWLEDGED\n');
    } else {
      const config = privateJson(process.argv[2]);
      need(process.argv[3] === config.coderConfigPath, 'CODER_CONFIG_FINGERPRINT');
      const input = JSON.parse(readFileSync(0, 'utf8'));
      const result = runCoderAttempt(config, input.receipt, input.intent);
      process.stdout.write(JSON.stringify({ text: result.text, commit: result.commit }) + '\n');
    }
  } catch (error) {
    console.error(/^[A-Z0-9_]+$/.test(error.message) ? error.message : 'CODER_BLOCKED');
    process.exitCode = 1;
  }
}
