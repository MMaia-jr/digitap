import test from 'node:test';
import assert from 'node:assert/strict';
import { authorizedSource } from '../../operations/private-community/hermes-discovery.mjs';

const daily = { agent:'declarado', purpose:'responder', mandateId:'m', participantId:'p',
  activityId:'a', groupId:'g', projectId:'project', commit:'a'.repeat(40), expiresAt:'2027-01-01T01:00:00Z' };
const config = { executorKind:'Hermes' };
const now = Date.parse('2027-01-01T00:00:00Z');
const auth = { ...daily, kind:'hermes-executor', version:1, requestVersion:1,
  requestTextSha256:'a'.repeat(64), requestId:'00000000-0000-4000-8000-000000000001' };

test('selection follows the current grant without rewriting the job', () => {
  for (const requestId of [auth.requestId, auth.requestId.slice(0,-1)+'2'])
    assert.equal(authorizedSource(config, daily, { ...auth, requestId }, now), requestId);
});
test('reject expired, conflicting and cross-scope grants', () => {
  for (const change of [{expiresAt:new Date(now).toISOString()}, {activityId:'other'},
    {requestId:null}, {mandateId:'other'}, {participantId:'other'}, {requestVersion:0}])
    assert.throws(() => authorizedSource(config, daily, {...auth,...change}, now), /HERMES_DISCOVERY_SCOPE/);
  assert.throws(() => authorizedSource({...config, allowedSourceId:'other'}, daily, auth, now));
});
test('other executors retain their restrictions', () => {
  assert.equal(authorizedSource({executorKind:'PNG', allowedSourceId:'png'}, daily), 'png');
});
