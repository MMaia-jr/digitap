/** Focal E7 preflight for the installed llama-server. No inference or claim. */
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const server = '/Applications/Ollama.app/Contents/Resources/llama-server';
const serverSha = '8ce2fe0554b59b5071d72e59d6f91ff28f82011d30e5ab1fa9294e11d2bdbf7b';
const modelSha = '4a188102020e9c9530b687fd6400f775c45e90a0d7baafe65bd0a36963fbb7ba';
const modelBytes = 1929903072;
const templateSha = '55b2f4a26ac9ee719330a61a0c39d9e538b0e9322212f048326318cff4f8674a';
// Deterministic parent-death guard runs outside the model jail so it can signal
// the complete jailed process group. It has no model key or HTTP credentials.
const watcherScript = 'read -r parent_eof <&3\n' +
  'kill -TERM -- "-$1" 2>/dev/null\n' +
  'kill -KILL -- "-$1" 2>/dev/null\n' +
  '/bin/rm -f "$2"/*\n';
const oldNetworkRule = ' (deny network-outbound) (allow network-outbound (remote ip "localhost:11434"))';
const sha = value => createHash('sha256').update(value).digest('hex');
const need = (value, code) => { if (!value) throw Error(code); };
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

/** An HTTP success is not evidence of a complete cognitive result. */
export function parseLlamaCompletion(response, modelId, inputTokenUpperBound) {
  const choice = response?.choices?.[0];
  const usage = response?.usage;
  need(response?.model === modelId && response.choices?.length === 1 &&
    choice?.finish_reason === 'stop' && choice.message?.role === 'assistant' &&
    !choice.message.tool_calls && typeof choice.message.content === 'string' &&
    choice.message.content.trim() && choice.message.content.trim().length <= 3700 &&
    Number.isSafeInteger(usage?.prompt_tokens) && usage.prompt_tokens > 0 &&
    usage.prompt_tokens <= inputTokenUpperBound &&
    Number.isSafeInteger(usage?.completion_tokens) && usage.completion_tokens > 0 &&
    usage.completion_tokens < 384, 'LLAMA_OUTPUT_INCOMPLETE');
  return { text: choice.message.content.trim(), observedModel: response.model,
    finishReason: choice.finish_reason, promptTokens: usage.prompt_tokens,
    completionTokens: usage.completion_tokens };
}

function fileSha(file) {
  const result = spawnSync('/usr/bin/shasum', ['-a', '256', file],
    { encoding: 'utf8', timeout: 30000 });
  need(result.status === 0, 'LLAMA_FILE_HASH');
  return result.stdout.slice(0, 64);
}

export function llamaUnitSandbox(baseProfile, socket) {
  need(baseProfile.endsWith(oldNetworkRule) && socket.startsWith(realpathSync(tmpdir()) + '/') &&
    socket.endsWith('/server.sock'), 'LLAMA_POLICY_SCOPE');
  return baseProfile.slice(0, -oldNetworkRule.length) +
    ' (deny network-outbound) (allow network-outbound (remote unix-socket (path-literal ' +
    JSON.stringify(socket) + ')))' +
    ' (deny process-exec)' +
    ` (allow process-exec (literal ${JSON.stringify(server)}))` +
    ' (allow process-exec (literal "/usr/bin/curl"))';
}

/** Server, model and HTTP client run in one ephemeral AI Jail profile. */
export async function probeLlamaUnit({ baseProfile, safeDir, rootDir, binding,
  startupMaxMs = 15000, generation = null, onStaticVerified = null }) {
  need(typeof binding === 'string' && /^[a-f0-9]{64}$/.test(binding), 'LLAMA_BINDING');
  need(Number.isSafeInteger(startupMaxMs) && startupMaxMs >= 0 && startupMaxMs <= 15000,
    'LLAMA_STARTUP_LIMIT');
  const root = realpathSync(rootDir), safe = realpathSync(safeDir);
  need(safe.startsWith(root + '/') && root.startsWith(realpathSync(tmpdir()) + '/'), 'LLAMA_SCRATCH_SCOPE');
  const socket = join(safe, 'server.sock');
  const profile = llamaUnitSandbox(baseProfile, socket);
  const source = join(homedir(), '.ollama/models/blobs/sha256-' + modelSha);
  const model = join(safe, 'model.gguf');
  need(statSync(source).size === modelBytes && fileSha(server) === serverSha,
    'LLAMA_BINARY_OR_MODEL_CHANGED');
  const copy = spawnSync('/bin/cp', ['-c', source, model], { timeout: 30000 });
  need(copy.status === 0 && statSync(model).size === modelBytes &&
    fileSha(model) === modelSha, 'LLAMA_MODEL_CLONE');
  const key = randomBytes(24).toString('hex');
  const env = { HOME: safe, TMPDIR: safe, PATH: '/usr/bin:/bin',
    NO_PROXY: 'localhost', no_proxy: 'localhost' };
  let child, watcher, startError = null;
  const sandboxCurl = (args, output, input = undefined, maxSeconds = 2) => spawnSync('/usr/bin/sandbox-exec',
    ['-p', profile, '/usr/bin/curl', '-q', '-sS', '--noproxy', '*', '--unix-socket', socket,
      '--max-time', String(maxSeconds), '-o', join(safe, output), '-w', '%{http_code}', ...args],
    { cwd: safe, env, input, encoding: 'utf8', timeout: maxSeconds * 1000 + 1000 });
  try {
    child = spawn('/usr/bin/sandbox-exec', ['-p', profile, server,
      '--host', socket, '--model', model, '--api-key-file', '/dev/fd/3',
      '--no-warmup', '--no-webui', '--no-slots', '--ctx-size', '4096',
      '--threads', '2', '--parallel', '1'],
    { cwd: safe, env, detached: true, stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
    need(Number.isSafeInteger(child.pid) && child.pid > 0, 'LLAMA_SERVER_START');
    watcher = spawn('/bin/bash', ['-c', watcherScript, 'llama-watch', String(child.pid), safe],
      { cwd: safe, env, stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
    need(Number.isSafeInteger(watcher.pid) && watcher.pid > 0, 'LLAMA_WATCHER_START');
    writeFileSync(join(root, 'unit-owner.json'), JSON.stringify({ pid: child.pid,
      watcherPid: watcher.pid, binding }),
      { flag: 'wx', mode: 0o600 });
    child.on('error', error => { startError = error; });
    watcher.on('error', error => { startError = error; });
    child.stdio[3].end(key + '\n');
    let ready = false;
    const startupDeadline = Date.now() + startupMaxMs;
    while (Date.now() < startupDeadline) {
      await delay(200);
      need(!startError && child.exitCode === null && watcher.exitCode === null,
        'LLAMA_SERVER_START');
      const health = sandboxCurl(['http://localhost/health'], 'health.json');
      if (health.status === 0 && health.stdout.trim() === '200') { ready = true; break; }
    }
    need(ready, 'LLAMA_SERVER_TIMEOUT');
    const config = `header = "Authorization: Bearer ${key}"\n`;
    const authorized = sandboxCurl(['--config', '-', 'http://localhost/v1/models'],
      'models.json', config);
    const props = sandboxCurl(['--config', '-', 'http://localhost/props'], 'props.json', config);
    const untrusted = spawnSync('/usr/bin/curl', ['-q', '-sS', '--noproxy', '*',
      '--unix-socket', socket, '--max-time', '2', '-o', join(safe, 'untrusted.json'),
      '-w', '%{http_code}', 'http://localhost/v1/models'],
    { cwd: safe, env, encoding: 'utf8', timeout: 3000 });
    need(authorized.status === 0 && authorized.stdout.trim() === '200' &&
      props.status === 0 && props.stdout.trim() === '200' &&
      untrusted.status === 0 && untrusted.stdout.trim() === '401', 'LLAMA_ENDPOINT_AUTH');
    const models = JSON.parse(readFileSync(join(safe, 'models.json'), 'utf8'));
    const properties = JSON.parse(readFileSync(join(safe, 'props.json'), 'utf8'));
    need(models.data?.length === 1 && sha(properties.chat_template) === templateSha &&
      properties.model_path === model, 'LLAMA_MODEL_PROVENANCE');
    const sharedBaseline = spawnSync('/usr/bin/curl', ['-q', '-fsS', '--noproxy', '*',
      '--max-time', '2', 'http://127.0.0.1:11434/api/version'],
    { cwd: safe, env, encoding: 'utf8', timeout: 3000 });
    need(sharedBaseline.status === 0, 'LLAMA_SHARED_BASELINE');
    const tcp = spawnSync('/usr/bin/sandbox-exec', ['-p', profile, '/usr/bin/curl',
      '-q', '-sS', '--noproxy', '*', '--max-time', '2', '-o', join(safe, 'shared.json'),
      'http://127.0.0.1:11434/api/version'],
    { cwd: safe, env, encoding: 'utf8', timeout: 3000 });
    need(tcp.status === 7, 'LLAMA_SHARED_TCP_DENIAL');
    const tcpListeners = spawnSync('/usr/sbin/lsof', ['-nP', '-a', '-p', String(child.pid), '-iTCP'],
      { encoding: 'utf8', timeout: 3000 });
    need([0, 1].includes(tcpListeners.status) &&
      !tcpListeners.stdout.includes('LISTEN'), 'LLAMA_TCP_LISTENER');
    const children = spawnSync('/usr/bin/pgrep', ['-P', String(child.pid)],
      { encoding: 'utf8', timeout: 3000 });
    const directServer = children.status === 1;
    const serverPids = directServer ? [String(child.pid)] : children.stdout.trim().split('\n').filter(Boolean);
    need([0, 1].includes(children.status) && serverPids.length === 1, 'LLAMA_TREE_OBSERVATION');
    const serverCommand = spawnSync('/bin/ps', ['-p', serverPids[0], '-o', 'command='],
      { encoding: 'utf8', timeout: 3000 });
    need(serverCommand.status === 0 && serverCommand.stdout.includes(server) &&
      serverCommand.stdout.includes(socket) && serverCommand.stdout.includes(model),
    'LLAMA_SERVER_IDENTITY');
    const serverTcp = spawnSync('/usr/sbin/lsof', ['-nP', '-a', '-p', serverPids[0], '-iTCP'],
      { encoding: 'utf8', timeout: 3000 });
    need([0, 1].includes(serverTcp.status) &&
      !serverTcp.stdout.includes('LISTEN'), 'LLAMA_TCP_LISTENER');
    const grandchildren = spawnSync('/usr/bin/pgrep', ['-P', serverPids[0]],
      { encoding: 'utf8', timeout: 3000 });
    need(grandchildren.status === 1, 'LLAMA_TREE_OBSERVATION');
    if (onStaticVerified !== null) await onStaticVerified({ safeDir, serverPid: serverPids[0] });
    let completion = null;
    if (generation !== null) {
      need(typeof generation.text === 'string' && generation.text.trim() &&
        typeof generation.system === 'string' && generation.system.trim() &&
        Number.isSafeInteger(generation.deadline) && generation.deadline - Date.now() > 2000,
      'LLAMA_GENERATION_SCOPE');
      const inputTokenUpperBound = Buffer.byteLength(properties.chat_template) +
        Buffer.byteLength(generation.system) + Buffer.byteLength(generation.text) + 128;
      need(inputTokenUpperBound + 384 <= 4096 &&
        inputTokenUpperBound <= generation.inputTokenUpperBound, 'LOCAL_CONTEXT_BUDGET');
      const modelId = models.data[0]?.id;
      need(typeof modelId === 'string' && modelId.length > 0 && modelId.length < 512,
        'LLAMA_MODEL_ID');
      const payload = { model: modelId, stream: false, temperature: 0, max_tokens: 384,
        messages: [{ role: 'system', content: generation.system },
          { role: 'user', content: generation.text }] };
      writeFileSync(join(safe, 'input.json'), JSON.stringify(payload), { flag: 'wx', mode: 0o600 });
      const maxSeconds = Math.min(90, Math.floor((generation.deadline - Date.now() - 500) / 1000));
      need(maxSeconds >= 2, 'LLAMA_GENERATION_DEADLINE');
      const generated = sandboxCurl(['--config', '-', '-H', 'Content-Type: application/json',
        '--data-binary', '@' + join(safe, 'input.json'), 'http://localhost/v1/chat/completions'],
      'response.json', config, maxSeconds);
      need(generated.status === 0 && generated.stdout.trim() === '200', 'LLAMA_GENERATION_TRANSPORT');
      need(statSync(join(safe, 'response.json')).size <= 65536, 'LLAMA_RESPONSE_SIZE');
      completion = parseLlamaCompletion(JSON.parse(readFileSync(join(safe, 'response.json'), 'utf8')),
        modelId, inputTokenUpperBound);
    }
    return { binding, serverSha256: serverSha, modelSha256: modelSha,
      templateSha256: templateSha, templateBytes: Buffer.byteLength(properties.chat_template),
      profileTemplateSha256: sha(profile.replaceAll(root, '<SCRATCH>')),
      serverContainment: 'STATIC_UDS_PROBES_NO_INFERENCE',
      sameUidClientWithoutKey: 'HTTP_401', sharedTcp: 'CURL_7_WITH_SHARED_LISTENER_PRESENT',
      tcpListener: false, childCountAtRest: directServer ? 0 : 1, modelDescendantsAtRest: 0,
      inferenceCalls: generation === null ? 0 : 1, economicClaims: 0, completion };
  } finally {
    let orphan = false;
    watcher?.stdio[3]?.end();
    if (child?.pid) {
      try { process.kill(-child.pid, 'SIGTERM'); } catch {}
      await delay(500);
      let remaining = spawnSync('/usr/bin/pgrep', ['-g', String(child.pid)],
        { encoding: 'utf8', timeout: 3000 });
      if (remaining.status !== 1) {
        try { process.kill(-child.pid, 'SIGKILL'); } catch {}
        await delay(100);
        remaining = spawnSync('/usr/bin/pgrep', ['-g', String(child.pid)],
          { encoding: 'utf8', timeout: 3000 });
      }
      orphan = remaining.status !== 1;
    }
    if (!orphan) rmSync(root, { recursive: true, force: true });
    need(!orphan, 'LLAMA_ORPHAN_PROCESS');
    need(!existsSync(root), 'LLAMA_SCRATCH_REMAINS');
  }
}

/** Caller owns the private scratch and always removes it after the probe. */
export function llamaUnitScratch() {
  recoverLlamaUnitScratch();
  const rootDir = mkdtempSync(join(tmpdir(), 'digitap-llama-unit-'));
  const safeDir = join(rootDir, 'work');
  mkdirSync(safeDir, 0o700);
  return { rootDir, safeDir };
}

/** After parent death the jailed watcher removes private files; reclaim only verified empty roots. */
export function recoverLlamaUnitScratch(now = Date.now()) {
  let reclaimed = 0, retained = 0;
  for (const entry of readdirSync(tmpdir(), { withFileTypes: true })) {
    if (!entry.name.startsWith('digitap-llama-unit-') || !entry.isDirectory()) continue;
    const root = join(tmpdir(), entry.name), work = join(root, 'work');
    try {
      const rs = lstatSync(root), ws = lstatSync(work);
      if (!rs.isDirectory() || rs.isSymbolicLink() || rs.uid !== process.getuid() ||
          rs.mode & 0o077 || !ws.isDirectory() || ws.isSymbolicLink() ||
          ws.uid !== process.getuid() || ws.mode & 0o077 ||
          now - rs.mtimeMs < 120000 ||
          readdirSync(root).some(name => !['work', 'unit-owner.json'].includes(name))) {
        retained++; continue;
      }
      const ownerPath = join(root, 'unit-owner.json');
      if (existsSync(ownerPath)) {
        const ownerStat = lstatSync(ownerPath);
        if (!ownerStat.isFile() || ownerStat.isSymbolicLink() ||
            ownerStat.uid !== process.getuid() || ownerStat.mode & 0o077 ||
            ownerStat.size > 256) { retained++; continue; }
        const owner = JSON.parse(readFileSync(ownerPath, 'utf8'));
        if (!Number.isSafeInteger(owner.pid) || owner.pid <= 0 ||
            !/^[a-f0-9]{64}$/.test(owner.binding)) { retained++; continue; }
        let live = false;
        try { process.kill(owner.pid, 0); live = true; } catch (error) {
          if (error.code !== 'ESRCH') live = true;
        }
        const group = spawnSync('/usr/bin/pgrep', ['-g', String(owner.pid)],
          { encoding: 'utf8', timeout: 3000 });
        if (live || group.status !== 1) { retained++; continue; }
        const permitted = new Set(['model.gguf', 'server.sock', 'health.json', 'models.json',
          'props.json', 'untrusted.json', 'shared.json', 'input.json', 'response.json']);
        if (readdirSync(work).some(name => !permitted.has(name) ||
            lstatSync(join(work, name)).isSymbolicLink())) { retained++; continue; }
        rmSync(root, { recursive: true, force: true }); reclaimed++; continue;
      }
      if (readdirSync(work).length) { retained++; continue; }
      rmdirSync(work); rmdirSync(root); reclaimed++;
    } catch { retained++; }
  }
  return { reclaimed, retained };
}
