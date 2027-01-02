import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';
import { dispatchDailyPng } from '../../operations/private-community/coop46-dispatch-beta.mjs';

const evidence = { runId: '53173951605', buildIdSha256: 'c'.repeat(64) };

function fixture(t, build, hosted = true, { empty = false } = {}) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'png-hosted-recovery-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const origin = hosted ? 'https://beta-homolog.digitap.com.br' : 'https://127.0.0.1:3215';
  // Simulate workflow identity only, with an in-process HTTPS port stub and no runner.
  if (hosted) {
    t.mock.property(process, 'platform', 'linux');
    t.mock.property(process, 'env', { ...process.env,
      GITHUB_ACTIONS: 'true', GITHUB_EVENT_NAME: 'workflow_dispatch',
      DIGITAP_HOSTED_RUNNER: '1', GITHUB_REPOSITORY: 'MMaia-jr/digitap',
      DIGITAP_PNG_HOSTED_ORIGIN: origin,
    });
  }
  const daily = {
    origin, agent: 'declarado', purpose: 'responder', externalInferenceAuthorized: false,
    commit: 'a'.repeat(40),
    operationAuthority: 'ale-png-v1', mandateId: randomUUID(), participantId: randomUUID(),
    startsAt: new Date(Date.now() - 1000).toISOString(),
    expiresAt: new Date(Date.now() + 600000).toISOString(),
  };
  const store = new StateStore(join(dir, 'journal'));
  const task = {
    source: randomUUID(), attemptId: randomUUID(), mandateId: daily.mandateId,
    baseCommit: 'a'.repeat(40), sha256: 'b'.repeat(64), commit: 'd'.repeat(40),
    status: 'sending', buildEvidence: build,
  };
  if (!empty) store.commit({ ...store.read(), pngDaily: task }, 'PNG_DELIVERY_INTENT');
  const entryId = randomUUID();
  const run = (readback, inspectLease = () => {}) => {
    const actions = [];
    const pending = dispatchDailyPng(dir, {
      daily, attemptId: randomUUID(), recoveryOnly: true,
      config: {
        executorKind: 'PNGDaily', hostedPng: hosted, allowedSourceId: task.source,
        clientOrigin: origin, declaration: { provider: 'digitap-png' },
      },
      client: { async authority(op, source, mandate) {
        actions.push(op.action);
        assert.equal(op.action, 'pngRecover');
        assert.equal(source, task.source);
        assert.equal(mandate, task.mandateId);
        assert.equal(op.attempt, task.attemptId);
        await new Promise(resolve => setImmediate(resolve));
        inspectLease();
        return { ...task, status: 'CONFIRMADA', entryId, buildEvidence: readback };
      }},
    });
    return { pending, actions };
  };
  return { store, entryId, run, dir, daily, task };
}

test('hosted recovery retains the lease through asynchronous readback and durable confirmation', async t => {
  const { store, entryId, run } = fixture(t, evidence);
  const { pending, actions } = run(evidence, () => assert.throws(() => store.lease(), /BUSY/));
  assert.equal((await pending).status, 'RESULT_RECORDED');
  assert.deepEqual(actions, ['pngRecover', 'pngRecover']);
  assert.equal(store.read().pngDaily.entryId, entryId);
  store.lease()();
});

for (const [name, task, readback] of [
  ['absent on both sides', undefined, undefined],
  ['malformed on both sides', { ...evidence, runId: 53173951605 }, { ...evidence, runId: 53173951605 }],
  ['different run', evidence, { ...evidence, runId: '2' }],
  ['different build hash', evidence, { ...evidence, buildIdSha256: 'e'.repeat(64) }],
]) {
  test('hosted recovery retains intent with evidence ' + name, async t => {
    const { store, run } = fixture(t, task);
    const seq = store.read().seq;
    const {pending, actions} = run(readback);
    await assert.rejects(pending, /PNG_HOSTED_RECEIPT_UNVERIFIED/);
    assert.equal(store.read().seq, seq);
    assert.equal(store.read().pngDaily.status, 'sending');
    assert.ok(actions.length && actions.every(action => action === 'pngRecover'));
    store.lease()();
  });
}

test('loopback recovery still confirms without hosted build evidence', async t => {
  const { store, run } = fixture(t, undefined, false);
  const { pending, actions } = run(undefined);
  assert.equal((await pending).status, 'RESULT_RECORDED');
  assert.deepEqual(actions, ['pngRecover']);
  assert.equal(store.read().pngDaily.status, 'confirmed');
});

function emptyRunner(t, { existing = false, recoveryOnly = true, inspection, readback } = {}) {
  const { dir, daily, task, store, entryId } = fixture(t, evidence, true, { empty: !existing });
  const receipt = { status: 'CONFIRMADA', source: task.source, attempt: task.attemptId,
    baseCommit: daily.commit, sha256: task.sha256, entryId, commit: task.commit, buildEvidence: evidence };
  const actions = [];
  const pending = dispatchDailyPng(dir, {
    daily, attemptId: randomUUID(), recoveryOnly,
    config: {
      executorKind: 'PNGDaily', hostedPng: true, allowedSourceId: existing ? randomUUID() : task.source,
      clientOrigin: daily.origin, declaration: { provider: 'digitap-png' },
    },
    client: { async authority(op, source, mandate) {
      actions.push(op.action);
      assert.equal(source, task.source);
      assert.equal(mandate, task.mandateId);
      assert.throws(() => store.lease(), /BUSY/);
      if (op.action === 'pngInspect') {
        assert.deepEqual(op, { action: 'pngInspect' });
        return { ...receipt, ...inspection };
      }
      assert.deepEqual(op, { action: 'pngRecover', attempt: task.attemptId,
        baseCommit: daily.commit, sha256: task.sha256 });
      return { ...receipt, ...readback };
    }},
  });
  return { pending, actions, store, receipt };
}

test('empty hosted Journal restores only the original PostgreSQL receipt', async t => {
  const { pending, actions, store, receipt } = emptyRunner(t);
  assert.equal((await pending).entryId, receipt.entryId);
  assert.deepEqual(actions, ['pngInspect', 'pngRecover']);
  assert.equal(store.read().pngDaily.attemptId, receipt.attempt);
  assert.equal(store.read().pngDaily.commit, receipt.commit);
});

for (const [name, options, status] of [
  ['reserved without receipt', { recoveryOnly: false, inspection: { status: 'TICK_UNCERTAIN' } }, 'TICK_UNCERTAIN'],
  ['unreserved in recovery mode', { inspection: { status: 'UNRESERVED', attempt: undefined } }, 'RECOVERY_NOT_ELIGIBLE'],
  ['inspection from a different source', { inspection: { source: randomUUID() } }, 'TICK_UNCERTAIN'],
  ['malformed attempt', { inspection: { attempt: '' } }, 'TICK_UNCERTAIN'],
  ['wrong base', { inspection: { baseCommit: 'f'.repeat(40) } }, 'TICK_UNCERTAIN'],
  ['missing build proof', { inspection: { buildEvidence: undefined } }, 'TICK_UNCERTAIN'],
]) {
  test('empty hosted Journal denies creation after ' + name, async t => {
    const { pending, actions, store } = emptyRunner(t, options);
    assert.equal((await pending).status, status);
    assert.deepEqual(actions, ['pngInspect']);
    assert.ok(!store.read().pngDaily);
  });
}

test('empty hosted Journal stays empty if durable readback disagrees', async t => {
  const { pending, actions, store } = emptyRunner(t, { readback: { entryId: randomUUID() } });
  await assert.rejects(pending, /PNG_HOSTED_RECEIPT_UNVERIFIED/);
  assert.deepEqual(actions, ['pngInspect', 'pngRecover']);
  assert.ok(!store.read().pngDaily);
});

test('hosted runner denies a Journal bound to another source before network I/O', async t => {
  const { pending, actions, store } = emptyRunner(t, { existing: true });
  assert.equal((await pending).status, 'AUTHORITY_DENIED');
  assert.deepEqual(actions, []);
  assert.equal(store.read().pngDaily.status, 'sending');
});

test('canonical Beta preflight accepts only the exact alias before custody', async () => {
  const { spawnSync } = await import('node:child_process');
  const { readFileSync } = await import('node:fs');
  const canonical = readFileSync(new URL('../../operations/private-community/coop46-dispatch-beta.mjs', import.meta.url), 'utf8')
    .match(/const origin = '([^']+)'/)[1];
  for (const url of [canonical, canonical + '.invalid', canonical + '/', 'https://test.vercel.app']) {
    const result = spawnSync(process.execPath, ['operations/private-community/preflight-hosted-logo.mjs'], {
      encoding: 'utf8', env: {
        GITHUB_ACTIONS: 'true', GITHUB_EVENT_NAME: 'workflow_dispatch', DIGITAP_HOSTED_RUNNER: '1',
        GITHUB_REPOSITORY: 'MMaia-jr/digitap', GITHUB_SHA: 'a'.repeat(40), DIGITAP_LOGO_APPROVED_SHA: 'a'.repeat(40),
        GITHUB_RUN_ATTEMPT: '1', DIGITAP_LOGO_SOURCE: randomUUID(), DIGITAP_PNG_HOSTED_ORIGIN: url,
      }
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, url === canonical ? /PNG_HOSTED_ATTEMPT_NEEDS_RECONCILIATION/ : /Error: PNG_HOSTED_SCOPE/);
  }
});
