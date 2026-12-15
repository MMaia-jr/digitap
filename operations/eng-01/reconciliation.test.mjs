import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { test } from 'node:test';

const start = '<!-- cons01:current:start -->';
const end = '<!-- cons01:current:end -->';
// The first end marker closes the live snapshot. Older archives can contain end markers.
function inspect(text, role) {
  assert.ok(text.startsWith(start) && text.split(start).length === 2);
  const boundary = text.indexOf(end);
  assert.ok(boundary > start.length);
  const current = text.slice(start.length, boundary);
  const history = text.slice(boundary + end.length);
  assert.match(history, /CONS-01/);
  const previous = history.split('## Histórico preservado — 13/12/2026')[1]?.split('## Histórico preservado — 10/12/2026')[0];
  assert.match(previous ?? '', /https:\/\/github\.com\/MMaia-jr\/digitap\/pull\/24\)/);
  const archive = history.split('## Histórico preservado — 10/12/2026')[1] ?? '';
  const prior = archive.split('## Histórico preservado — fotografia anterior')[0];
  assert.match(prior, /BETA INTEGRADA 01/);
  assert.match(prior, /homologação física pendente/i);
  assert.match(prior, /sem acesso à worktree/i);
  if (role === 'status') {
    for (const ref of ['PR #8 ', 'PR #10 ', 'PR #11 ']) assert.ok(prior.includes(ref));
    assert.match(prior, /CI.*PASS/);
    assert.match(prior, /303\/303.*relatad/i);
  } else {
    assert.match(current, /reconfirmar.*GitHub/i);
    assert.match(current, /sem executar.*migrations/i);
    assert.match(current, /\[Status\]\(STATUS_REPORT\.md\)/);
  }

  assert.doesNotMatch(text, /\/Users\/|\/home\/|SERVICE_ROLE_KEY|secret_key|-----BEGIN .*PRIVATE KEY-----|github_pat_|ghp_|Bearer\s+\S+/i);
  const sections = current.split(/^## /m);
  assert.equal(sections.length, 3);
  const [header, remote, local] = sections;
  assert.match(remote, /^Remoto verificado\n\s*\S/);
  assert.match(local, /^Local relatado — NÃO VERIFICADO\n\s*\S/);
  assert.match(local, /sem acesso à worktree/i);
  function field(label, pattern) {
    const lines = current.split('\n').filter(line => line.startsWith(label));
    assert.equal(lines.length, 1, label);
    assert.ok(header.includes(lines[0]));
    const value = lines[0].slice(label.length);
    assert.match(value, pattern);
    return value;
  }
  const date = field('Verificação remota: ', /^`\d{4}-\d{2}-\d{2}`$/).slice(1, -1);
  const instant = Date.parse(date);
  assert.ok(Number.isFinite(instant) && new Date(instant).toISOString().startsWith(date));
  const sha = field('main verificada (SHA): ', /^`[a-f0-9]{40}`$/);
  const focus = field('Frente: ', /^https:\/\/github\.com\/MMaia-jr\/digitap\/(pull|issues)\/[1-9]\d*$/);
  const acceptance = field('Homologação: ', /^(pendente|bloqueada|reprovada|aprovada com evidência https:\/\/github\.com\/MMaia-jr\/digitap\/(issues|pull)\/\d+#issuecomment-\d+)$/);
  const links = [...remote.matchAll(/\]\(([^)#\s]+)/g)].map(match => match[1]);
  assert.ok(links.includes(focus), 'missing remote evidence for the active focus');
  // Guard common explicit promotions. Human review still checks the linked receipt.
  const claims = acceptance.startsWith('aprovada') ? local : current;
  const affirmative = claims.replace(/não\s+(?:foi\s+)?homologad[ao]s?\b/gi, '');
  assert.doesNotMatch(affirmative, /\bhomologad[ao]s?\b|homologação\s+(?:aprovada|concluída|PASS)|liberad[ao] para produção/i);
  return { date, sha, focus, acceptance };
}

function reconcile(report, resume) {
  assert.deepEqual(inspect(report, 'status'), inspect(resume, 'handoff'));
}

function checkRules(agents) {
  assert.match(agents, /Toda nova worktree e toda sess[aã]o/i);
  assert.match(agents, /ENG-01[–-]12/);
  assert.match(agents, /tentativa interrompida/i);
  assert.match(agents, /FAIL.*BLOCKED.*INCONCLUSIVE/s);
  assert.match(agents, /sem commit.*aprendizado/i);
  assert.match(agents, /n[aã]o executar todas as ENGs/i);
  assert.match(agents, /reconcilia[cç][aã]o.*sanitizada/i);
}
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const status = await read('../../sitrep/STATUS_REPORT.md');
const handoff = await read('../../sitrep/HANDOFF.md');
const agents = await read('../../AGENTS.md');

test('ENG-01: operational pair and preserved history', () => reconcile(status, handoff));
// Fixed synthetic inputs decouple mutation tests from the live choice of PR.
function example(doc) {
  return start + `
Verificação remota: \`2027-01-02\`
main verificada (SHA): \`bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\`
Frente: https://github.com/MMaia-jr/digitap/issues/99
Homologação: bloqueada

## Remoto verificado
Reconfirmar GitHub e [Status](STATUS_REPORT.md), sem executar migrations.
[Retomada](https://github.com/MMaia-jr/digitap/issues/99)

## Local relatado — NÃO VERIFICADO
Sem acesso à worktree.
` + doc.slice(doc.indexOf(end));
}
const sample = example(status);
const resume = example(handoff);
test('ENG-01: a later snapshot can change date, SHA, acceptance and focus', () => {
  reconcile(sample, resume);
});

const mutations = [
  ['date absent', /Verificação remota: .*/, ''],
  ['impossible date', /Verificação remota: .*/, 'Verificação remota: `2027-02-30`'],
  ['date drift', /Verificação remota: .*/, 'Verificação remota: `2000-01-01`'],
  ['SHA absent', /main verificada .*/, ''],
  ['SHA drift', /main verificada .*/, 'main verificada (SHA): `' + 'c'.repeat(40) + '`'],
  ['duplicate source', /main verificada .*/, '$&\n$&'],
  ['acceptance drift', 'Homologação: bloqueada', 'Homologação: pendente'],
  ['missing reference', /Frente: .*/, ''],
  ['remote ambiguity', '## Remoto verificado', '## Relato'],
  ['local promoted', '## Local relatado — NÃO VERIFICADO', '## Remoto verificado'],
  ['local PASS as acceptance', /Homologação: .*/, 'Homologação: PASS local'],
  ['contradictory prose', '## Local relatado — NÃO VERIFICADO', '$&\nTestes locais PASS. Produto homologado.'],
  ['private path', '## Remoto verificado', '$&\n/Users/example/private'],
  ['restricted assignment', '## Remoto verificado', '$&\nSERVICE_ROLE_KEY=example'],
  ['false remote promotion', '## Remoto verificado', '$&\nProduto homologado.'],
  ['empty snapshot', /13\/12\/2026[\s\S]*?## Histórico preservado — 10/, '13/12/2026\n## Histórico preservado — 10'],
  ['lost archive', /<!-- cons01:current:end -->[\s\S]*/, end],
  ['lost historical evidence', '303/303', 'omitido'],
  ['missing boundary', end, ''],
];
for (const [name, pattern, value] of mutations) {
  test('ENG-01 rejects ' + name, () => {
    const bad = sample.replace(pattern, value);
    assert.ok(bad !== sample, 'mutation did not apply');
    assert.throws(() => reconcile(bad, resume), assert.AssertionError);
  });
}
test('ENG-01 rejects a shared false promotion', () => {
  const promote = doc => doc.replace(/Homologação: .*/, 'Homologação: homologado');
  assert.throws(() => reconcile(promote(sample), promote(resume)), assert.AssertionError);
});
test('ENG-01 preserves #17 even for interrupted work', () => {
  checkRules(agents);
  assert.throws(() => checkRules(agents.replace(/tentativa interrompida/gi, '')), assert.AssertionError);
});
test('ENG-01 rejects a shared dangling reference', () => {
  const orphan = doc => doc.replace(/Frente: .*/, 'Frente: https://github.com/MMaia-jr/digitap/issues/777');
  assert.throws(() => reconcile(orphan(sample), orphan(resume)), assert.AssertionError);
});
test('ENG-01 permits explicitly negative local results', () => {
  reconcile(sample.replace('NÃO VERIFICADO', 'NÃO VERIFICADO\nProduto não homologado.'), resume);
});
test('ENG-01 rejects divergent, individually valid active references', () => {
  const different = sample.replaceAll('issues/99', 'pull/100');
  inspect(different, 'status');
  assert.throws(() => reconcile(different, resume), assert.AssertionError);
});

const guide = await read('../../docs/COMO-USAR-SITREP.md');
const closing = await read('../../.agents/skills/digitap-engineering-close/SKILL.md');
const reuseHeading = '### ENG-01 — Verificação de reúso';
const fields = ['Recurso', 'Fonte', 'Última prova', 'Limite', 'Ação', 'Preservação'];
const decision = `${reuseHeading}

- **Recurso** Leitor privado com autorização individual.
- **Fonte** operações de leitura, revisão abc1234.
- **Última prova** 2026-12-14, leitura confirmada na sessão original.
- **Limite** INCONCLUSIVO — a segunda sessão não está acessível.
- **Ação** ESTACIONAR — conferir a rota na sessão autorizada.
- **Preservação** Manter a leitura e a configuração originais.`;

function checkGuidance(instructions, procedure, skill, resumeText) {
  const sections = instructions.split(/^## ENG-01 — Verificação de reúso$/m);
  assert.equal(sections.length, 2, 'AGENTS sem regra única de reúso');
  const rule = sections[1].split('\n## ')[0];
  assert.match(rule, /todo agente.*worktree.*antes de propor/i);
  assert.match(rule, /INCONCLUSIVO.*CONSTRUIR/);
  for (const field of fields) assert.ok(rule.includes('**' + field + '**'), field);
  for (const doc of [procedure, skill, resumeText.split(end)[0]]) {
    assert.ok(doc.includes('AGENTS.md#eng-01--verificação-de-reúso'));
  }
}

test('ENG-01 exposes reuse before a proposal across agent entry points', () => {
  checkGuidance(agents, guide, closing, handoff);
});

// Compare a second authorized worktree without importing or running its code.
const target = process.env.DIGITAP_MEMORY_GUIDANCE_ROOT;
if (target) {
  test('ENG-01 checks the selected worktree in addition to this checkout', async () => {
    const load = path => readFile(resolve(target, path), 'utf8');
    checkGuidance(await load('AGENTS.md'), await load('docs/COMO-USAR-SITREP.md'),
      await load('.agents/skills/digitap-engineering-close/SKILL.md'), await load('sitrep/HANDOFF.md'));
    checkReuse(await load('sitrep/STATUS_REPORT.md'));
  });
}

test('ENG-01 validates the current decision, never an archived substitute', () => {
  checkReuse(status);
  assert.throws(() => checkReuse(start + '\n' + end + '\n' + decision), /reúso/);
});

const snapshot = body => start + '\n' + body + '\n' + end;
test('ENG-01 admits an open question, a substantiated gap or no material decision', () => {
  checkReuse(snapshot(decision));
  checkReuse(snapshot(decision.replace(/INCONCLUSIVO.*/, 'COMPROVADO — formato incompatível em def4567.')
    .replace(/ESTACIONAR.*/, 'CONSTRUIR — adaptar apenas o formato.')));
  checkReuse(snapshot(reuseHeading + '\n\nSem decisão de reúso — correção ortográfica.'));
});

test('ENG-01 rejects rebuilding from uncertainty or unreferenced claims', () => {
  const build = decision.replace('ESTACIONAR', 'CONSTRUIR');
  for (const bad of [build, build.replace('INCONCLUSIVO', 'COMPROVADO'),
    decision.replace('abc1234', 'algum lugar'), decision.replace('2026-12-14', 'antes'),
    decision.replace('ESTACIONAR', 'DUPLICAR'), decision.replace('2026-12-14', '2026-02-30'),
    decision.replace('abc1234', '123456789012345'), decision + '\n' + decision]) {
    assert.throws(() => checkReuse(snapshot(bad)), assert.AssertionError);
  }
});

test('ENG-01 rejects missing, blank and repeated answers', () => {
  for (const field of fields) {
    const key = '- **' + field + '**';
    const line = decision.split('\n').find(l => l.startsWith(key));
    for (const replacement of ['', key + '  ', line + '\n' + line]) {
      assert.throws(() => checkReuse(snapshot(decision.replace(line, replacement))), assert.AssertionError);
    }
  }
});

// Checks the shape of the evidence, not the truth of the cited receipt.
function checkReuse(report) {
  assert.ok(report.startsWith(start) && report.includes(end), 'bloco vigente ausente');
  const blocks = report.split(end)[0].split(/^### ENG-01 — Verificação de reúso\s*$/m);
  assert.equal(blocks.length, 2, 'esperada uma verificação de reúso vigente');
  const body = blocks[1].split(/^#{1,3} /m)[0].trim();
  if (/^Sem decisão de reúso — \S.*$/.test(body)) return;
  const rows = body.split(/\r?\n/).filter(line => line.trim());
  assert.equal(rows.length, fields.length, 'esperadas seis respostas de reúso');
  const values = rows.map((row, i) => {
    const label = '- **' + fields[i] + '** ';
    assert.ok(row.startsWith(label) && row.slice(label.length).trim(), fields[i]);
    return row.slice(label.length).trim();
  });
  const [, source, proof, limit, action] = values;
  const ref = /\b(?:[0-9a-f]{7,12}|[0-9a-f]{40}|[0-9a-f]{64})\b|#(?:issuecomment-|discussion_r)\d+\b/i;
  assert.match(source, ref, 'cite a versão ou o comentário da busca');
  assert.match(proof, /^\d{4}-\d\d-\d\d, \S/);
  const date = proof.slice(0, 10);
  const instant = Date.parse(date);
  assert.ok(Number.isFinite(instant) && new Date(instant).toISOString().startsWith(date), 'data da prova');
  assert.match(limit, /^(COMPATÍVEL|COMPROVADO|INCONCLUSIVO) — \S/);
  assert.match(action, /^(REUTILIZAR|REATIVAR|CONECTAR|CORRIGIR|CONSTRUIR|ESTACIONAR) — \S/);
  if (action.startsWith('CONSTRUIR')) {
    assert.match(limit, /^COMPROVADO — /, 'necessidade de construir ainda não demonstrada');
    assert.match(limit, ref, 'cite a evidência específica da lacuna');
  }
}
