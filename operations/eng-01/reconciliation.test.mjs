import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const start = '<!-- cons01:current:start -->';
const end = '<!-- cons01:current:end -->';

async function load(path) {
  const text = await readFile(new URL(path, import.meta.url), 'utf8');
  assert.equal(text.split(start).length - 1, 1, `${path}: exactly one start marker`);
  assert.ok(text.indexOf(end) > text.indexOf(start), `${path}: first end marker follows start`);
  const current = text.slice(text.indexOf(start) + start.length, text.indexOf(end));
  const history = text.slice(text.indexOf(end) + end.length);
  assert.ok(current.trim().length > 0 && history.trim().length > 0);
  assert.match(history, /CONS-01/, 'the historical baseline must remain recoverable');
  return current;
}

const status = await load('../../sitrep/STATUS_REPORT.md');
const handoff = await load('../../sitrep/HANDOFF.md');

test('ENG-01: shared state distinguishes verified remote from unverified local', () => {
  for (const text of [status, handoff]) {
    assert.match(text, /Remoto verificado/);
    assert.match(text, /Local relatado — NÃO VERIFICADO/);
    assert.match(text, /BETA INTEGRADA 01/);
    assert.match(text, /homologação física pendente/i);
    assert.match(text, /sem acesso à worktree/i);
  }
});

test('ENG-01: Status and Handoff agree on one observed main SHA and date', () => {
  const sha = /main verificada \(SHA\): `([a-f0-9]{40})`/;
  const asOf = /verificação remota: `(\d{4}-\d{2}-\d{2})`/i;
  const sSha = status.match(sha)?.[1];
  const hSha = handoff.match(sha)?.[1];
  const sDate = status.match(asOf)?.[1];
  const hDate = handoff.match(asOf)?.[1];
  assert.ok(sSha && hSha && sDate && hDate, 'missing provenance');
  assert.equal(sSha, hSha, 'operational pointers must agree');
  assert.equal(sDate, hDate, 'snapshot dates must agree');
});

test('ENG-01: shared checkpoint preserves open PRs and cannot promote local tests to release', () => {
  assert.match(status, /PR #8/);
  assert.match(status, /PR #10/);
  assert.match(status, /PR #11/);
  assert.match(status, /CI.*PASS/);
  assert.match(status, /303\/303.*relatad/i);
  assert.match(handoff, /reconfirmar.*GitHub/i);
  assert.match(handoff, /sem executar.*migrations/i);
  assert.doesNotMatch(status + handoff, /\/Users\/|SERVICE_ROLE_KEY|secret_key/i);
});

test('ENG-01: even interrupted worktrees retain reusable learning and explicit ENG selection', async () => {
  const agents = await readFile(new URL('../../AGENTS.md', import.meta.url), 'utf8');
  assert.match(agents, /Toda nova worktree e toda sess[aã]o/i);
  assert.match(agents, /ENG-01[–-]12/);
  assert.match(agents, /tentativa interrompida/i);
  assert.match(agents, /FAIL.*BLOCKED.*INCONCLUSIVE/s);
  assert.match(agents, /sem commit.*aprendizado/i);
  assert.match(agents, /n[aã]o executar todas as ENGs/i);
  assert.match(agents, /reconcilia[cç][aã]o.*sanitizada/i);
});
