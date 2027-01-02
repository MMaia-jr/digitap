import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { StateStore, digest } from '../../operations/connect-01/ale-001/formation-state.mjs';
import { reserveWakeSignal, confirmWakeSignal, confirmRecipientWake, readWakeSignal }
  from '../../operations/private-community/coop-dd01-supervisor.mjs';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ale-wake-receipt-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const store = new StateStore(dir);
  const scope = { activityId: randomUUID(), sourceId: randomUUID(), recipientId: randomUUID(),
    receiptId: randomUUID(), intent: 'review', generation: 1 };
  const key = digest([scope.activityId, scope.sourceId, scope.recipientId, scope.intent, scope.generation]);
  return { store, key, scope };
}

test('publication alone does not confirm a recipient, including after restart', t => {
  const { store, scope, key } = fixture(t);
  assert.equal(readWakeSignal(store, key).status, 'UNKNOWN');
  assert.equal(reserveWakeSignal(store, scope).status, 'RESERVED');
  assert.equal(confirmWakeSignal(store, key, 123), 'PUBLISHED');
  const reopened = new StateStore(store.dir);
  assert.equal(reserveWakeSignal(reopened, scope).status, 'PUBLISHED');
  assert.deepEqual(readWakeSignal(reopened, key), { key, status: 'PUBLISHED',
    commentId: 123, recipientReceipt: null });
  assert.throws(() => confirmWakeSignal(reopened, key, 124), /WAKE_SIGNAL_CONFLICT/);
});

test('historical delivered journal migrates scope without fabricating ACK or re-publication', t => {
  const { store, scope, key } = fixture(t);
  store.commit({ ...store.read(), wakeSignals: { [key]: { sourceId: scope.sourceId,
    recipientId: scope.recipientId, receiptId: scope.receiptId, commentId: 123 } } },
    'WAKE_SIGNAL_DELIVERED');
  assert.equal(readWakeSignal(store, key).status, 'PUBLISHED');
  const seq = store.read().seq;
  assert.equal(reserveWakeSignal(store, scope).status, 'PUBLISHED');
  assert.equal(store.read().seq, seq + 1);
  assert.equal(store.read().wakeSignals[key].generation, scope.generation);
  assert.throws(() => reserveWakeSignal(store, { ...scope, receiptId: randomUUID() }), /WAKE_SIGNAL_CONFLICT/);
  assert.equal(readWakeSignal(store, key).recipientReceipt, null);
});

test('receipt requires a trusted read port and exact correlation; silence never means received', async t => {
  const { store, scope, key } = fixture(t);
  reserveWakeSignal(store, scope);
  const at = new Date().toISOString();
  const attemptId = randomUUID();
  await assert.rejects(confirmRecipientWake(store, key, async expected => ({ ...expected,
    attemptId, observedAt: at })), /WAKE_PUBLICATION_SCOPE_REQUIRED/);
  confirmWakeSignal(store, key, 123);
  const seq = store.read().seq;
  await assert.rejects(confirmRecipientWake(store, key, { attemptId }), /WAKE_RECIPIENT_VERIFIER_REQUIRED/);
  await assert.rejects(confirmRecipientWake(store, key, async () => null), /WAKE_RECIPIENT_RECEIPT_MISMATCH/);
  for (const mutation of [{ recipientId: randomUUID() }, { sourceId: randomUUID() },
    { activityId: randomUUID() }, { receiptId: randomUUID() }, { generation: 2 },
    { intent: 'other' }, { commentId: 124 }, { signalKey: 'a'.repeat(64) },
    { attemptId: 'invented' }, { observedAt: 'invalid' },
    { observedAt: new Date(Date.now() + 60000).toISOString() }]) {
    await assert.rejects(confirmRecipientWake(store, key, async expected => ({
      ...expected, attemptId, observedAt: at, ...mutation })), /WAKE_RECIPIENT_RECEIPT_MISMATCH/);
  }
  assert.equal(store.read().seq, seq);
  assert.equal(readWakeSignal(store, key).status, 'PUBLISHED');
});

test('verified correlation persists a historical ACK idempotently without authorizing work', async t => {
  const { store, scope, key } = fixture(t);
  reserveWakeSignal(store, scope);
  confirmWakeSignal(store, key, 123);
  const attemptId = randomUUID(), observedAt = new Date().toISOString();
  // Synthetic adapter fixture only; real recipient authentication is external.
  const port = async expected => ({ ...expected, attemptId, observedAt, secret: 'not persisted' });
  assert.equal(await confirmRecipientWake(store, key, port), 'RECEIVED');
  const seq = store.read().seq;
  assert.equal(await confirmRecipientWake(store, key, port), 'RECEIVED');
  assert.equal(store.read().seq, seq);
  assert.deepEqual(readWakeSignal(new StateStore(store.dir), key), {
    key, status: 'RECEIVED', commentId: 123, recipientReceipt: { attemptId, observedAt } });
  assert.equal(reserveWakeSignal(store, scope).status, 'RECEIVED');
  assert.equal(confirmWakeSignal(store, key, 123), 'PUBLISHED');
  await assert.rejects(confirmRecipientWake(store, key, async expected => ({
    ...expected, attemptId: randomUUID(), observedAt })), /WAKE_SIGNAL_CONFLICT/);
  assert.equal(store.read().inFlight, null);
  assert.deepEqual(store.read().attempts, []);
  assert.equal(store.read().cognitiveActivations, undefined);
  assert.equal(JSON.stringify(store.read()).includes('not persisted'), false);
});
