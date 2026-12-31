/** Focal E7 preflight for the installed llama-server. No inference or claim. */
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const server = '/Applications/Ollama.app/Contents/Resources/llama-server';
const serverSha = '8ce2fe0554b59b5071d72e59d6f91ff28f82011d30e5ab1fa9294e11d2bdbf7b';
const modelSha = '4a188102020e9c9530b687fd6400f775c45e90a0d7baafe65bd0a36963fbb7ba';
const modelBytes = 1929903072;
const templateSha = '55b2f4a26ac9ee719330a61a0c39d9e538b0e9322212f048326318cff4f8674a';
const unitScript = '"' + server + '" --host "$1" --model "$2" ' +
  '--api-key-file /dev/fd/3 --no-warmup --no-webui --no-slots ' +
  '--ctx-size 4096 --threads 2 --parallel 1 4<&- 4>&- &\n' +
  'unit_server=$!\nread -r unit_eof <&4\n' +
  'kill -TERM "$unit_server"\nwait "$unit_server"\n' +
  '/bin/rm -f "$2" "$1"\n';
const oldNetworkRule = ' (deny network-outbound) (allow network-outbound (remote ip "localhost:11434"))';
const sha = value => createHash('sha256').update(value).digest('hex');
const need = (value, code) => { if (!value) throw Error(code); };
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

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
    ' (allow process-exec (literal "/bin/bash"))' +
    ' (allow process-exec (literal "/bin/rm"))' +
    ` (allow process-exec (literal ${JSON.stringify(server)}))` +
    ' (allow process-exec (literal "/usr/bin/curl"))';
}

/** Server, model and HTTP client run in one ephemeral AI Jail profile. */
export async function probeLlamaUnit({ baseProfile, safeDir, rootDir, binding,
  startupMaxMs = 15000 }) {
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
  let child, startError = null;
  const sandboxCurl = (args, output, input = undefined) => spawnSync('/usr/bin/sandbox-exec',
    ['-p', profile, '/usr/bin/curl', '-q', '-sS', '--noproxy', '*', '--unix-socket', socket,
      '--max-time', '2', '-o', join(safe, output), '-w', '%{http_code}', ...args],
    { cwd: safe, env, input, encoding: 'utf8', timeout: 3000 });
  try {
    child = spawn('/usr/bin/sandbox-exec', ['-p', profile, '/bin/bash', '-c', unitScript,
      'llama-unit', socket, model],
    { cwd: safe, env, detached: true, stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
    child.on('error', error => { startError = error; });
    child.stdio[3].end(key + '\n');
    let ready = false;
    const startupDeadline = Date.now() + startupMaxMs;
    while (Date.now() < startupDeadline) {
      await delay(200);
      need(!startError && child.exitCode === null, 'LLAMA_SERVER_START');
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
    const serverPids = children.stdout.trim().split('\n').filter(Boolean);
    need(children.status === 0 && serverPids.length === 1, 'LLAMA_TREE_OBSERVATION');
    const serverTcp = spawnSync('/usr/sbin/lsof', ['-nP', '-a', '-p', serverPids[0], '-iTCP'],
      { encoding: 'utf8', timeout: 3000 });
    need([0, 1].includes(serverTcp.status) &&
      !serverTcp.stdout.includes('LISTEN'), 'LLAMA_TCP_LISTENER');
    const grandchildren = spawnSync('/usr/bin/pgrep', ['-P', serverPids[0]],
      { encoding: 'utf8', timeout: 3000 });
    need(grandchildren.status === 1, 'LLAMA_TREE_OBSERVATION');
    return { binding, serverSha256: serverSha, modelSha256: modelSha,
      templateSha256: templateSha, templateBytes: Buffer.byteLength(properties.chat_template),
      profileTemplateSha256: sha(profile.replaceAll(root, '<SCRATCH>')),
      serverContainment: 'STATIC_UDS_PROBES_NO_INFERENCE',
      sameUidClientWithoutKey: 'HTTP_401', sharedTcp: 'CURL_7_WITH_SHARED_LISTENER_PRESENT',
      tcpListener: false, childCountAtRest: 1, modelDescendantsAtRest: 0,
      inferenceCalls: 0, economicClaims: 0 };
  } finally {
    let orphan = false;
    if (child?.pid) {
      child.stdio[4]?.end();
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
  const rootDir = mkdtempSync(join(tmpdir(), 'digitap-llama-unit-'));
  const safeDir = join(rootDir, 'work');
  mkdirSync(safeDir, 0o700);
  return { rootDir, safeDir };
}
