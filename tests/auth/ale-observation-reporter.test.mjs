import test from 'node:test';
import assert from 'node:assert/strict';
import { observationReporter } from '../../operations/private-community/ale-observation-reporter.mjs';

for (const lost of [1, 2, 3, 4]) {
  test('replays exact persisted event after lost ACK at sequence '+lost, () => {
    const events = new Map();
    let losses = 0;
    const report = observationReporter(event => {
      if (events.has(event.sequence)) assert.deepEqual(event, events.get(event.sequence));
      else {
        assert.equal(event.sequence, events.size + 1);
        events.set(event.sequence, event);
        if (event.sequence === lost) {
          losses++;
          throw Error('response lost');
        }
      }
      return { status:'REPORTED' };
    }, 'attempt', () => true);
    const phases = ['RECEIVED','PREPARATION_REQUESTED','PREPARED','FINISHED'];
    for (const phase of phases) report(phase,'source');
    assert.equal(losses,1);
    assert.deepEqual([...events.values()].map(event => event.phase),phases);
  });
}

test('holds subsequent phases behind unconfirmed event', () => {
  const sent = [];
  const report = observationReporter(event => {
    sent.push(event);
    if (sent.length < 3) throw Error('response lost');
    return { status:'REPORTED' };
  }, 'attempt', () => true);
  report('RECEIVED','source');
  report('PREPARATION_REQUESTED','source');
  assert.deepEqual(sent.map(x => [x.sequence,x.phase]),
    [[1,'RECEIVED'],[1,'RECEIVED'],[1,'RECEIVED'],[2,'PREPARATION_REQUESTED']]);
});
