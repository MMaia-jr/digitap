/** Single authorized request. Only the development fixture may activate this runner. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, fsyncSync, lstatSync, openSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const need = (ok, code) => { if (!ok) throw Error(code); };
const hash = value => createHash('sha256').update(value).digest('hex');
const load = file => {
  const stat = lstatSync(file);
  need(stat.isFile() && stat.uid === process.getuid() && !(stat.mode & 0o077) && stat.size <= 16384, 'PRIVATE_FILE');
  return JSON.parse(readFileSync(file, 'utf8'));
};
function save(path, payload) {
  const fd = openSync(path, 'wx', 0o600);
  try { writeFileSync(fd, JSON.stringify(payload)); fsyncSync(fd); } finally { closeSync(fd); }
}
function optional(file) {
  try { return load(file); } catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function infer(request, dir) {
  const env = { HOME: process.env.HOME, PATH: '/usr/local/bin:/usr/bin:/bin' };
  const login = spawnSync('/usr/local/bin/codex', ['login', 'status'], { env, cwd: dir, encoding: 'utf8', timeout: 12000 });
  need(login.status === 0 && /Logged in using ChatGPT/.test(login.stdout + login.stderr), 'SUBSCRIPTION_LOGIN');
  const output = spawnSync('/usr/local/bin/codex', [
    'exec', '--ignore-user-config', '--disable', 'apps', '--disable', 'plugins', '--disable', 'hooks',
    '--sandbox', 'read-only', '--ephemeral', '--skip-git-repo-check', '--json', '-',
  ], {
    cwd: dir, env, encoding: 'utf8', timeout: 90000, maxBuffer: 1024 * 1024,
    input: 'Tarefa sintética autorizada do DigItap. Use apenas os dados abaixo, sem ferramentas, e responda em português.\n' +
      JSON.stringify({ request: request.text }),
  });
  need(output.status === 0, 'CODEX_EXEC');
  const events = output.stdout.trim().split('\n').map(line => JSON.parse(line));
  need(events.some(event => event.type === 'turn.completed'), 'CODEX_INCOMPLETE');
  return events.filter(event => event.type === 'item.completed' && event.item?.type === 'agent_message').at(-1)?.item.text;
}

export async function runLocalCodex(dir, execute = infer) {
  const stat = lstatSync(dir);
  need(isAbsolute(dir) && stat.isDirectory() && stat.uid === process.getuid() && !(stat.mode & 0o077), 'PRIVATE_DIR');
  const config = load(join(dir, 'fixture.json'));
  const endpoint = new URL(config.endpoint);
  need(config.scope === 'synthetic-loopback-only' && endpoint.protocol === 'http:' &&
    endpoint.hostname === '127.0.0.1' && endpoint.port && endpoint.pathname === '/api/beta/codex' &&
    !endpoint.username && !endpoint.password && !endpoint.search && !endpoint.hash &&
    /^[0-9a-f]{64}$/.test(config.token) && /^[0-9a-f]{40}$/.test(config.commit) &&
    uuid.test(config.mandateId), 'FIXTURE_SCOPE');
  const call = async operation => {
    const response = await fetch(endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { 'Content-Type': 'application/json', Origin: endpoint.origin, Authorization: 'Bearer ' + config.token },
      body: JSON.stringify(operation) });
    need(response.ok, 'DIGITAP_' + response.status);
    const body = await response.text();
    need(body.length <= 16384, 'DIGITAP_RESPONSE_SIZE');
    return JSON.parse(body);
  };
  const record = join(dir, 'contribution.json');
  const receipt = join(dir, 'receipt.json');
  const claimed = join(dir, 'claimed.json');
  const done = optional(receipt);
  if (done) return done;
  const { request, mandateId, agent } = await call({ action: 'read' });
  need(mandateId === config.mandateId && agent === 'Codex' && uuid.test(request?.id) && request.version === 1 &&
    typeof request.text === 'string' && request.text.length <= 4000, 'REQUEST_SCOPE');
  const source = hash(JSON.stringify({ mandateId, request }));
  let saved = optional(record);
  if (!saved) {
    // A failed/interrupted model turn needs operator review, never a silent second invocation.
    try { save(claimed, { source, launchedBy: process.ppid, startedAt: new Date().toISOString() }); }
    catch (error) { if (error.code === 'EEXIST') throw Error('EXECUTION_ALREADY_CLAIMED'); throw error; }
    const text = await execute(request, dir);
    need(typeof text === 'string' && text.trim() && text.length <= 3800, 'CONTRIBUTION_SCOPE');
    saved = { source, payload: { action: 'contribute', request: { id: request.id, version: request.version },
      text, commit: config.commit } };
    const pending = record + '.pending';
    save(pending, saved);
    renameSync(pending, record);
  }
  need(saved.source === source && saved.payload.commit === config.commit, 'SOURCE_CHANGED');
  const delivery = await call(saved.payload);
  need(uuid.test(delivery.entryId) && typeof delivery.repeated === 'boolean', 'RECEIPT_SCOPE');
  const result = { entryId: delivery.entryId, repeated: delivery.repeated, source };
  try { save(receipt, result); }
  catch (error) { if (error.code !== 'EEXIST') throw error; return load(receipt); }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runLocalCodex(process.argv[2]).then(() => console.log('COOP_LOCAL_RECEIPT')).catch(error => {
    console.error(/^[A-Z0-9_]+$/.test(error.message) ? error.message : 'LOCAL_EXECUTION_BLOCKED');
    process.exitCode = 1;
  });
}
