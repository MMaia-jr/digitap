import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';
import { dispatchDailyPng } from '../../operations/private-community/coop46-dispatch-beta.mjs';

const evidence = { runId: '53173951605', buildIdSha256: 'c'.repeat(64) };

function fixture(t, build, hosted = true) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'png-hosted-recovery-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const origin = hosted ? 'https://digitap-png-fixture.vercel.app' : 'https://127.0.0.1:3215';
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
  store.commit({ ...store.read(), pngDaily: task }, 'PNG_DELIVERY_INTENT');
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
  return { store, entryId, run };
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
