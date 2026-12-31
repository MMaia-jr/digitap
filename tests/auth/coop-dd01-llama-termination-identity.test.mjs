import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { linkedServerGroup, terminationAction } from
  '../../operations/private-community/llama-local-unit.mjs';

test('confirmed observer exit never signals a former PGID; uncertain identity holds', async () => {
  assert.equal(terminationAction(true, 'linked'), 'no-signal');
  assert.equal(terminationAction(false, 'uncertain'), 'hold');
  assert.equal(terminationAction(false, 'linked'), 'signal');
  const foreign = spawn('/bin/sleep', ['10'], { detached: true, stdio: 'ignore' });
  try {
    await new Promise(resolve => setTimeout(resolve, 100));
    assert.equal(linkedServerGroup(foreign.pid, 'unrelated process start',
      '/private/tmp/unit/server.sock', '/private/tmp/unit/model.gguf'), 'uncertain');
    assert.equal(terminationAction(false, 'uncertain'), 'hold');
    assert.doesNotThrow(() => process.kill(foreign.pid, 0));
  } finally {
    try { process.kill(foreign.pid, 'SIGTERM'); } catch {}
  }
});
