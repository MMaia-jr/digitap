import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { realpathSync } from 'node:fs';
import { createHermesClient } from '../../operations/private-community/coop-daily-port-adapter.mjs';

const SOURCE = '11111111-1111-4111-8111-111111111111';
const MANDATE = '44444444-4444-4444-8444-444444444444';

const FAKE_CLIENT = `
import json, os, sys
config = json.load(open(sys.argv[1]))
mode = os.environ.get('FAKE_MODE', 'valid')
raw = os.environ.get('FAKE_AGENT')
agent = json.loads(raw) if raw not in (None, '') else None
missing = os.environ.get('FAKE_MISSING') == '1'
expected = config.get('agent', 'declarado')
if missing:
    server = None
    valid = False
    exact = False
    provenance = 'INVALID'
    accepted = False
    agent_out = None
else:
    server = agent
    valid = isinstance(agent, str) and agent.strip() != ''
    exact = valid and agent == expected
    if not valid:
        provenance = 'INVALID'
    elif exact:
        provenance = 'SERVER_AGENT'
    else:
        provenance = 'DIVERGENT'
    accepted = provenance == 'SERVER_AGENT'
    agent_out = agent if valid else None
if config['payload']['action'] == 'read':
    out = {
        'status': 'READ' if provenance in ('SERVER_AGENT', 'DIVERGENT') else 'READ_DENIED',
        'reason': None if provenance == 'SERVER_AGENT' else ('PROVENANCE_DIVERGENT' if provenance == 'DIVERGENT' else 'PROVENANCE_INVALID'),
        'agent': agent_out,
        'serverAgent': server,
        'configAgent': expected,
        'agentMatchesConfig': exact,
        'provenance': provenance,
        'accepted': accepted,
        'mandateId': config.get('mandateId'),
        'request': {'id': config.get('source')},
    }
else:
    if provenance == 'SERVER_AGENT':
        out = {'status': 'RECOVERED', 'agent': agent, 'serverAgent': server,
               'configAgent': expected, 'agentMatchesConfig': True,
               'provenance': 'SERVER_AGENT', 'accepted': True,
               'mandateId': config.get('mandateId'),
               'entries': [{'id': config.get('source')}], 'responseCount': 1}
    elif provenance == 'DIVERGENT':
        out = {'status': 'RECOVERED', 'agent': agent, 'serverAgent': server,
               'configAgent': expected, 'agentMatchesConfig': False,
               'provenance': 'DIVERGENT', 'accepted': False,
               'reason': 'PROVENANCE_DIVERGENT',
               'mandateId': config.get('mandateId'),
               'entries': [{'id': config.get('source')}], 'responseCount': 1}
    else:
        out = {'status': 'RECOVER_DENIED', 'reason': 'PROVENANCE_INVALID',
               'agent': None, 'serverAgent': server, 'configAgent': expected,
               'agentMatchesConfig': False, 'provenance': 'INVALID',
               'accepted': False, 'mandateId': config.get('mandateId'),
               'entries': None, 'responseCount': None}
print(json.dumps(out))
`;

function withFakeClient(t, mode, agentValue, missing = false) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'port-prov-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = join(dir, 'fake_client.py');
  writeFileSync(script, FAKE_CLIENT);
  process.env.FAKE_MODE = mode;
  process.env.FAKE_AGENT = agentValue === undefined ? '' : JSON.stringify(agentValue);
  if (missing) process.env.FAKE_MISSING = '1';
  else delete process.env.FAKE_MISSING;
  const client = createHermesClient({
    clientOrigin: 'http://invalid.invalid',
    declaration: { provider: 'Hermes', model: 'solar-mini-4-5', version: 'current', environment: 'local-cli-macos' },
    workdir: join(dir, 'work'),
    clientScript: script,
  });
  return client;
}

test('port adapter preserves read provenance and denies invalid before use', async (t) => {
  const cases = [
    ['valid', 'declarado', false, 'SERVER_AGENT', true, 'declarado'],
    ['divergent', 'OtherAgent', false, 'DIVERGENT', false, 'OtherAgent'],
    ['missing', undefined, true, 'INVALID', false, null],
    ['null', null, false, 'INVALID', false, null],
    ['empty', '', false, 'INVALID', false, null],
    ['zero', 0, false, 'INVALID', false, null],
    ['object', {}, false, 'INVALID', false, null],
  ];
  for (const [mode, agentValue, missing, provenance, accepted, agent] of cases) {
    const client = withFakeClient(t, mode, agentValue, missing);
    const out = await client.operate({ action: 'read' }, SOURCE, MANDATE);
    assert.equal(out.provenance, provenance, mode);
    assert.equal(out.accepted, accepted, mode);
    assert.equal(out.agent, agent, mode);
    if (provenance === 'INVALID') {
      assert.equal(out.status, 'READ_DENIED');
      assert.equal(out.reason, 'PROVENANCE_INVALID');
      assert.equal(out.agent, null);
      assert.deepEqual(out.serverAgent, agentValue === undefined ? null : agentValue);
    }
    if (provenance === 'DIVERGENT') {
      assert.equal(out.status, 'READ');
      assert.equal(out.reason, 'PROVENANCE_DIVERGENT');
      assert.equal(out.serverAgent, 'OtherAgent');
    }
  }
});

test('port adapter preserves divergence evidence but denies recover before conclusive recovery', async (t) => {
  const divergent = withFakeClient(t, 'divergent', 'OtherAgent', false);
  const recovered = await divergent.operate({ action: 'recover' }, SOURCE, MANDATE);
  assert.equal(recovered.status, 'PROVENANCE_DENIED');
  assert.equal(recovered.provenance, 'DIVERGENT');
  assert.equal(recovered.accepted, false);
  assert.equal(recovered.agent, 'OtherAgent');
  assert.equal(recovered.serverAgent, 'OtherAgent');
  assert.equal(recovered.reason, 'PROVENANCE_DIVERGENT');
  assert.ok(Array.isArray(recovered.entries) && recovered.entries.length > 0);

  for (const [mode, agentValue, missing] of [
    ['missing', undefined, true],
    ['null', null, false],
    ['empty', '', false],
    ['zero', 0, false],
    ['object', {}, false],
  ]) {
    const invalid = withFakeClient(t, mode, agentValue, missing);
    const out = await invalid.operate({ action: 'recover' }, SOURCE, MANDATE);
    assert.equal(out.status, 'PROVENANCE_DENIED', mode);
    assert.equal(out.provenance, 'INVALID', mode);
    assert.equal(out.accepted, false, mode);
    assert.equal(out.agent, null, mode);
    assert.equal(out.entries, null, mode);
  }

  const valid = withFakeClient(t, 'valid', 'declarado', false);
  const ok = await valid.operate({ action: 'recover' }, SOURCE, MANDATE);
  assert.equal(ok.status, 'RECOVERED');
  assert.equal(ok.provenance, 'SERVER_AGENT');
  assert.equal(ok.accepted, true);
  assert.equal(ok.agent, 'declarado');
  assert.ok(Array.isArray(ok.entries) && ok.entries.length > 0);
});