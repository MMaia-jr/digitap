import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, realpathSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { StateStore } from '../../operations/connect-01/ale-001/formation-state.mjs';
import { extractHermesFinal, prepareCognitiveLocal } from '../../operations/private-community/dd01-cognitive-prepare.mjs';

const id = n => `${String(n).padStart(8, '0')}-1111-4111-8111-111111111111`;
const expiry = new Date(Date.now() + 60000).toISOString();
const commit = 'a'.repeat(40);
function fixture(dir, executor, participantId, mandateId, requestId) {
  const config = { executor, model: 'qwen3:4b', cli: '/usr/bin/true',
    profileDir: join(dir, `profile-${executor}`), journalDir: join(dir, 'journal'),
    resultDir: join(dir, 'results'), budgetFile: join(dir, `budget-${participantId}.json`),
    participantId, mandateId, agent: 'declarado',
    activityId: id(4), projectId: id(5), groupId: id(6), commit, expiresAt: expiry };
  writeFileSync(config.budgetFile, JSON.stringify({ limit: 1, used: 0, remaining: 1,
    exhausted: false, authorization: { additionalCostBRL: 0, evidence: 'local focal',
      participantId, mandateId, expiresAt: expiry } }), { mode: 0o600 });
  const input = { receipt: { agent: 'declarado', mandateId, participant: { id: participantId },
    activityId: id(4), projectId: id(5), groupId: id(6),
    request: { id: requestId, activityId: id(4), text: 'Melhorar a chegada ao DD-01.' } },
  intent: { source: requestId, mandateId, commit, expiresAt: Date.parse(expiry) } };
  return { config, input };
}

test('duas ativações independentes e retomada sem nova inferência', () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'dd01-cognitive-')); chmodSync(dir, 0o700);
  try {
    const hermes = fixture(dir, 'Hermes', id(1), id(2), id(7));
    const codex = fixture(dir, 'Codex', id(8), id(9), id(10));
    let calls = 0;
    const execute = () => { calls++; return `Contribuição ${calls}`; };
    assert.equal(prepareCognitiveLocal(hermes.config, hermes.input, execute).text, 'Contribuição 1');
    assert.equal(prepareCognitiveLocal(hermes.config, hermes.input, execute).text, 'Contribuição 1');
    assert.equal(prepareCognitiveLocal(codex.config, codex.input, execute).text, 'Contribuição 2');
    assert.equal(calls, 2);
    const third = fixture(dir, 'Hermes', id(11), id(12), id(13));
    assert.throws(() => prepareCognitiveLocal(third.config, third.input, execute),
      /COGNITIVE_BUDGET_EXHAUSTED/);
    assert.equal(calls, 2);
    assert.equal(Object.keys(new StateStore(join(dir, 'journal')).read().cognitiveActivations).length, 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('resultado incerto e escopo divergente não autorizam nova chamada', () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'dd01-cognitive-')); chmodSync(dir, 0o700);
  try {
    const { config, input } = fixture(dir, 'Hermes', id(1), id(2), id(7));
    let calls = 0;
    const interrupted = () => { calls++; throw Error('PROCESS_INTERRUPTED'); };
    assert.throws(() => prepareCognitiveLocal(config, input, interrupted), /PROCESS_INTERRUPTED/);
    assert.throws(() => prepareCognitiveLocal(config, input, interrupted),
      /COGNITIVE_RESULT_UNCERTAIN/);
    assert.equal(calls, 1);
    assert.equal(Object.values(new StateStore(join(dir, 'journal')).read().cognitiveActivations)[0].status,
      'claimed');
    input.receipt.mandateId = id(99);
    assert.throws(() => prepareCognitiveLocal(config, input, interrupted), /COGNITIVE_IDENTITY_SCOPE/);
    assert.equal(calls, 1);
    assert.equal(readdirSync(join(dir, 'results')).length, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('perfil Hermes sem rota comprovada não reivindica trabalho nem executa modelo', () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'dd01-cognitive-')); chmodSync(dir, 0o700);
  try {
    const { config, input } = fixture(dir, 'Hermes', id(1), id(2), id(7));
    assert.throws(() => prepareCognitiveLocal(config, input),
      /HERMES_PROFILE_ROUTING_UNVERIFIED/);
    assert.equal(new StateStore(config.journalDir).read().seq, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('extração final do Hermes descarta traço de raciocínio', () => {
  const stdout = 'Reasoning: inutilizável\n\nAssistant: resposta final válida\n\nAssistant: ruído final';
  assert.equal(extractHermesFinal(stdout), 'ruído final');
});
