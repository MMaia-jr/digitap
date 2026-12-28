import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { inferenceSandbox, runLocalCodex } from '../../operations/private-community/run-local-codex.mjs';

const origin = 'https://beta-homolog.digitap.com.br';
const config = {
  scope: 'private-connect-beta',
  endpoint: origin + '/api/beta/codex',
  approvedOrigin: origin,
  token: 'a'.repeat(64),
  commit: 'b'.repeat(40),
  mandateId: '11111111-1111-4111-8111-111111111111',
  projectId: '22222222-2222-4222-8222-222222222222',
  groupId: '33333333-3333-4333-8333-333333333333',
  activityId: '44444444-4444-4444-8444-444444444444',
  discoverRequest: true,
  startsAt: new Date(Date.now() - 1000).toISOString(),
  expiresAt: new Date(Date.now() + 30_000).toISOString(),
  externalInferenceAuthorized: true,
};

async function run(changes, fetcher, execute = () => { throw Error('INFERENCE_MUST_NOT_RUN'); }, now = Date.now) {
  const dir = mkdtempSync(join(tmpdir(), 'digitap-runner-beta-'));
  const previous = globalThis.fetch;
  try {
    writeFileSync(join(dir, 'connect.json'), JSON.stringify({ ...config, ...changes }), { mode: 0o600 });
    globalThis.fetch = fetcher;
    return await runLocalCodex(dir, execute, now);
  } finally {
    globalThis.fetch = previous;
    rmSync(dir, { recursive: true, force: true });
  }
}

test('the exact Beta origin reaches only the bounded authorized read', async () => {
  let calls = 0;
  const result = await run({}, async (url, options) => {
    calls++;
    assert.equal(url.href, config.endpoint);
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.Origin, origin);
    assert.equal(JSON.parse(options.body).params.name, 'read_team_task');
    return new Response(null, { status: 401 });
  });
  assert.equal(result, null);
  assert.equal(calls, 1);
});

test('macOS inference sandbox denies the actual private config but permits a safe file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'digitap-isolation-'));
  const safe = mkdtempSync(join(tmpdir(), 'digitap-safe-'));
  try {
    writeFileSync(join(dir, 'connect.json'), JSON.stringify(config), { mode: 0o600 });
    writeFileSync(join(safe, 'visible.txt'), 'safe', { mode: 0o600 });
    const profile = inferenceSandbox(dir, safe);
    const denied = spawnSync('/usr/bin/sandbox-exec', ['-p', profile, '/bin/cat', join(dir, 'connect.json')],
      { cwd: safe, encoding: 'utf8' });
    const allowed = spawnSync('/usr/bin/sandbox-exec', ['-p', profile, '/bin/cat', join(safe, 'visible.txt')],
      { cwd: safe, encoding: 'utf8' });
    assert.notEqual(denied.status, 0);
    assert.equal(denied.stdout, '');
    assert.equal(allowed.status, 0);
    assert.equal(allowed.stdout, 'safe');
  } finally { rmSync(dir, { recursive: true, force: true }); rmSync(safe, { recursive: true, force: true }); }
});

test('window expiration blocks the first read and inference', async () => {
  await assert.rejects(run({ startsAt: new Date(Date.now() - 4000).toISOString(),
    expiresAt: new Date(Date.now() - 1000).toISOString(), discoverRequest: false,
    requestId: '55555555-5555-4555-8555-555555555555' },
  () => { throw Error('NETWORK_MUST_NOT_RUN'); }), /WINDOW_EXPIRED/);
});

test('window expiration after read blocks inference and delivery', async () => {
  const requestId = '55555555-5555-4555-8555-555555555555';
  let now = Date.now();
  let calls = 0;
  await assert.rejects(run({ requestId, discoverRequest: false }, async (_url, options) => {
    calls++;
    now += 40_000;
    return Response.json({ jsonrpc: '2.0', id: JSON.parse(options.body).id,
      result: { content: [{ type: 'text', text: JSON.stringify({
        agent: 'Codex', mandateId: config.mandateId, projectId: config.projectId,
        groupId: config.groupId, activityId: config.activityId,
        request: { id: requestId, version: 1, activityId: config.activityId, text: 'Tarefa.' },
      }) }] } });
  }, () => { throw Error('INFERENCE_MUST_NOT_RUN'); }, () => now), /WINDOW_EXPIRED/);
  assert.equal(calls, 1);
});

test('window expiration during inference preserves the claim but blocks delivery', async () => {
  const requestId = '55555555-5555-4555-8555-555555555555';
  let now = Date.now();
  let calls = 0;
  await assert.rejects(run({ requestId, discoverRequest: false }, async (_url, options) => {
    calls++;
    if (calls > 1) throw Error('DELIVERY_MUST_NOT_RUN');
    return Response.json({ jsonrpc: '2.0', id: JSON.parse(options.body).id,
      result: { content: [{ type: 'text', text: JSON.stringify({
        agent: 'Codex', mandateId: config.mandateId, projectId: config.projectId,
        groupId: config.groupId, activityId: config.activityId,
        request: { id: requestId, version: 1, activityId: config.activityId, text: 'Tarefa.' },
      }) }] } });
  }, () => { now += 40_000; return 'Resposta útil.'; }, () => now), /WINDOW_EXPIRED/);
  assert.equal(calls, 1);
});

test('another host or mismatched approved origin is rejected before transport', async () => {
  const noFetch = () => { throw Error('NETWORK_MUST_NOT_RUN'); };
  await assert.rejects(run({ endpoint: 'https://www.digitap.com.br/api/beta/codex' }, noFetch), /INGRESS_SCOPE/);
  await assert.rejects(run({ approvedOrigin: 'https://www.digitap.com.br' }, noFetch), /PRIVATE_SCOPE/);
  await assert.rejects(run({ endpoint: 'http://beta-homolog.digitap.com.br/api/beta/codex' }, noFetch), /INGRESS_SCOPE/);
});

test('the runner rejects a changed activity on its own second read', async () => {
  const other = '55555555-5555-4555-8555-555555555555';
  await assert.rejects(run({ requestId: other, discoverRequest: false }, async (_url, options) => {
    const id = JSON.parse(options.body).id;
    return Response.json({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify({
      agent: 'Codex', mandateId: config.mandateId, projectId: config.projectId,
      groupId: config.groupId, activityId: other,
      request: { id: other, version: 1, activityId: other, text: 'Pedido alterado.' },
    }) }] } });
  }), /PRIVATE_REQUEST_MISMATCH/);
});

test('an inference failure leaves one sanitised diagnosis and no contribution to resend', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'digitap-runner-failure-'));
  const previous = globalThis.fetch;
  const requestId = '55555555-5555-4555-8555-555555555555';
  let calls = 0;
  try {
    writeFileSync(join(dir, 'connect.json'), JSON.stringify({ ...config, requestId,
      discoverRequest: false }), { mode: 0o600 });
    globalThis.fetch = async (_url, options) => {
      calls++;
      assert.equal(JSON.parse(options.body).params.name, 'read_team_task');
      return Response.json({ jsonrpc: '2.0', id: JSON.parse(options.body).id,
        result: { content: [{ type: 'text', text: JSON.stringify({
          agent: 'Codex', mandateId: config.mandateId, projectId: config.projectId,
          groupId: config.groupId, activityId: config.activityId,
          request: { id: requestId, version: 1, activityId: config.activityId, text: 'Tarefa.' },
        }) }] } });
    };
    await assert.rejects(runLocalCodex(dir, () => { throw Error('CODEX_EXEC'); }), /CODEX_EXEC/);
    assert.equal(calls, 1);
    assert.deepEqual(JSON.parse(readFileSync(join(dir, 'failure.json'), 'utf8')),
      { phase: 'inference', code: 'CODEX_EXEC', source: JSON.parse(readFileSync(join(dir, 'claimed.json'), 'utf8')).source });
    await assert.rejects(runLocalCodex(dir, () => { throw Error('MUST_NOT_REINFER'); }), /EXECUTION_ALREADY_CLAIMED/);
    assert.equal(calls, 2);
  } finally { globalThis.fetch = previous; rmSync(dir, { recursive: true, force: true }); }
});

test('an overlong inferred answer is diagnosed without sending or retrying it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'digitap-result-scope-'));
  const previous = globalThis.fetch;
  const requestId = '55555555-5555-4555-8555-555555555555';
  let calls = 0;
  try {
    writeFileSync(join(dir, 'connect.json'), JSON.stringify({ ...config, requestId,
      discoverRequest: false }), { mode: 0o600 });
    globalThis.fetch = async (_url, options) => {
      calls++;
      assert.equal(JSON.parse(options.body).params.name, 'read_team_task');
      return Response.json({ jsonrpc: '2.0', id: JSON.parse(options.body).id,
        result: { content: [{ type: 'text', text: JSON.stringify({
          agent: 'Codex', mandateId: config.mandateId, projectId: config.projectId,
          groupId: config.groupId, activityId: config.activityId,
          request: { id: requestId, version: 1, activityId: config.activityId, text: 'Tarefa.' },
        }) }] } });
    };
    await assert.rejects(runLocalCodex(dir, () => 'x'.repeat(3801)), /CONTRIBUTION_SCOPE/);
    assert.equal(calls, 1);
    assert.equal(JSON.parse(readFileSync(join(dir, 'failure.json'), 'utf8')).code, 'CONTRIBUTION_SCOPE');
    await assert.rejects(runLocalCodex(dir, () => { throw Error('MUST_NOT_REINFER'); }), /EXECUTION_ALREADY_CLAIMED/);
  } finally { globalThis.fetch = previous; rmSync(dir, { recursive: true, force: true }); }
});
