import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createHermesClient } from '../../operations/private-community/coop-daily-port-adapter.mjs';

test('daily port passes source and mandate separately and preserves typed confirmation', async t => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'daily-port-adapter-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = join(dir, 'fixture.mjs');
  writeFileSync(script, `
    import { readFileSync } from 'node:fs';
    const config=JSON.parse(readFileSync(process.argv[2],'utf8'));
    const action=config.payload.action;
    if(action!=='list' && (config.source!=='11111111-1111-4111-8111-111111111111' ||
      config.mandateId!=='22222222-2222-4222-8222-222222222222'))process.exit(3);
    if(config.expectedPurpose!=='responder')process.exit(4);
    if(action==='contribute')console.log(JSON.stringify({status:'SENT',
      entryId:'33333333-3333-4333-8333-333333333333',repeated:false}));
    else if(action==='confirm'){
      console.log(JSON.stringify({status:'BLOCKED',reason:'CONFIRM_DIVERGENTE'}));process.exit(1);
    }else if(action==='read')console.log(JSON.stringify({status:'READ',request:{id:config.source}}));
    else console.log(JSON.stringify({status:'LISTED',tasks:[]}));
  `, { mode: 0o600 });
  const client = createHermesClient({ clientOrigin: 'http://127.0.0.1:12345',
    declaration: { provider: 'fixture', model: 'fixture', version: 'v1', environment: 'local' },
    workdir: join(dir, 'client'), clientScript: script, python: process.execPath });
  const source = '11111111-1111-4111-8111-111111111111';
  const mandate = '22222222-2222-4222-8222-222222222222';
  assert.equal((await client.operate({ action: 'read' }, source, mandate)).request.id, source);
  assert.equal((await client.operate({ action: 'contribute', request: { id: source, version: 1 },
    text: 'Resposta.', commit: 'b'.repeat(40) }, source, mandate)).entryId,
  '33333333-3333-4333-8333-333333333333');
  assert.deepEqual(await client.operate({ action: 'confirm', request: { id: source, version: 1 },
    text: 'Resposta.', commit: 'b'.repeat(40) }, source, mandate), { status: 'DIVERGENTE' });
  const config = JSON.parse(readFileSync(join(dir, 'client', 'config.json'), 'utf8'));
  assert.equal(config.source, source);
  assert.equal(config.mandateId, mandate);
});
