import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runLocalCodex } from '../../operations/private-community/run-local-codex.mjs';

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
  discoverRequest: true,
  expiresAt: new Date(Date.now() + 30_000).toISOString(),
  externalInferenceAuthorized: true,
};

async function run(changes, fetcher) {
  const dir = mkdtempSync(join(tmpdir(), 'digitap-runner-beta-'));
  const previous = globalThis.fetch;
  try {
    writeFileSync(join(dir, 'connect.json'), JSON.stringify({ ...config, ...changes }), { mode: 0o600 });
    globalThis.fetch = fetcher;
    return await runLocalCodex(dir, () => { throw Error('INFERENCE_MUST_NOT_RUN'); });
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

test('another host or mismatched approved origin is rejected before transport', async () => {
  const noFetch = () => { throw Error('NETWORK_MUST_NOT_RUN'); };
  await assert.rejects(run({ endpoint: 'https://www.digitap.com.br/api/beta/codex' }, noFetch), /INGRESS_SCOPE/);
  await assert.rejects(run({ approvedOrigin: 'https://www.digitap.com.br' }, noFetch), /PRIVATE_SCOPE/);
  await assert.rejects(run({ endpoint: 'http://beta-homolog.digitap.com.br/api/beta/codex' }, noFetch), /INGRESS_SCOPE/);
});
