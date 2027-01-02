import assert from 'node:assert/strict';
import test from 'node:test';
import { answerCommand, localResponse } from '../../src/lib/discussions/ale-response.ts';

test('qualified response identifiers select only their own grant', async () => {
  const commit = 'a'.repeat(40);
  const hash = 'b'.repeat(64);
  const attempt = '00000000-0000-4000-8000-000000000001';
  const mandate = {id:'mandate',participant:{id:'participant'},agent:'declarado',purpose:'responder'};
  const source = {id:'source',text:'synthetic task',created:new Date(0)};
  const executors = ['response:hermes','response:third-client'];
  for (const executor of executors) {
    const grant = {id:'grant',source_id:source.id,source_sha:hash,attempt_id:attempt,executor};
    const db = { async query(sql, parameters) {
      if (sql.includes('pg_advisory_xact_lock')) return {rows:[]};
      assert.deepEqual(parameters.slice(0,3),[mandate.id,mandate.participant.id,commit]);
      return {rows:parameters.at(-1)===executor?[grant]:[]};
    }};
    const call = (input, scope=mandate) =>
      localResponse(db, scope, [source], answerCommand(input), () => hash);
    const list = await call({action:'aleList',commit,executor});
    assert.equal(list.tasks[0].grantId,grant.id);
    const check = {action:'aleCheck',commit,executor,hash,attempt};
    assert.equal((await call(check)).executor,executor);
    assert.equal(await call({...check,executor:'response:other'}),null);
    assert.equal(await call(check,{...mandate,purpose:'cooperar'}),null);
  }
  assert.equal(answerCommand({action:'aleList',commit}).executor,'llama-uds');
  assert.equal(answerCommand({action:'aleList',commit,executor:'png'}),null);
});
