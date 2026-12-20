import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';

const root = process.env.DIGITAP_MEMORY_GUIDANCE_ROOT
  ? resolve(process.env.DIGITAP_MEMORY_GUIDANCE_ROOT)
  : fileURLToPath(new URL('../../', import.meta.url));
const agents = readFileSync(resolve(root, 'AGENTS.md'), 'utf8');
const close = readFileSync(resolve(root, '.agents/skills/digitap-engineering-close/SKILL.md'), 'utf8');

function onlyOnce(content, needle) {
  assert.equal(content.split(needle).length - 1, 1, `Regra ausente ou duplicada: ${needle}`);
}

test('AGENTS exige recuperar antes de propor uma nova memoria', () => {
  onlyOnce(agents, 'Antes de propor nova memória');
  assert.match(agents, /fonte can[oô]nica/);
  assert.match(agents, /acesso indisponível não significa ausência/);
});

test('AGENTS exige deduplicacao semantica e referencia com versao', () => {
  assert.match(agents, /duplicação semântica/);
  assert.match(agents, /sourceKey/);
  assert.match(agents, /versão\/SHA/);
});

test('skill define selecao rastreavel sem novo repositorio paralelo', () => {
  onlyOnce(close, '## Curadoria de aprendizado sem duplicação');
  for (const etapa of ['**Localizar:**', '**Comparar:**', '**Selecionar:**', '**Autorizar:**']) {
    assert.ok(close.includes(etapa), `Etapa ausente: ${etapa}`);
  }
  assert.match(close, /candidatas pendentes/);
  assert.match(close, /sem criar.*paralelo/);
});

test('fechamento sem novidade nao cria nova memoria', () => {
  assert.match(agents, /nenhuma nova memória necessária/);
  assert.match(close, /nenhuma nova memória necessária/);
  assert.match(close, /Sem conhecimento novo/);
});

test('importacao e memoria privada exigem autoridade e prova nativa', () => {
  assert.match(agents, /autorização e revisão humanas/);
  assert.match(close, /Titular revisa\/autoriza/);
  assert.match(close, /recibo, reconsulta e verificação de acesso/);
  assert.match(close, /fixture.*não comprova acesso real/);
  assert.match(close, /MCP público atual é sintético/);
});

test('contexto temporario nao se confunde com memoria duravel e recuperavel', () => {
  assert.match(agents, /fonte durável e recuperável/);
  assert.match(close, /conversas explicitamente fornecidas/);
  assert.match(close, /conversa temporária/);
});

// Existing PR17 learning contract, reused without a new ENG suite.
test('retomada exige aprendizagem entre worktrees e preserva autoridade',()=>{
 assert.match(agents,/## Aprendizagem entre worktrees e uso proporcional das ENG-01–12/);
 assert.match(agents,/Toda nova worktree e toda sess[aã]o/i);
 assert.match(agents,/tentativa interrompida/i);
 assert.match(agents,/reconcilia[cç][aã]o.*sanitizada/i);
 assert.match(agents,/n[aã]o executar todas as ENGs/i);
 assert.match(agents,/Autoridade continua separada da continuidade/i);
});
