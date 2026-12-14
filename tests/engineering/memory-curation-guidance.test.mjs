import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';

const root=process.env.DIGITAP_MEMORY_GUIDANCE_ROOT
  ?resolve(process.env.DIGITAP_MEMORY_GUIDANCE_ROOT)
  :fileURLToPath(new URL('../../',import.meta.url));
const agents=readFileSync(resolve(root,'AGENTS.md'),'utf8');
const close=readFileSync(resolve(root,'.agents/skills/digitap-engineering-close/SKILL.md'),'utf8');

function onlyOnce(content,needle){
  assert.equal(content.split(needle).length-1,1,`Regra ausente ou duplicada: ${needle}`);
}

test('AGENTS exige recuperar antes de propor nova memoria',()=>{
  onlyOnce(agents,'Antes de propor nova memória');
  assert.match(agents,/fonte can[oô]nica/);
  assert.match(agents,/acesso indisponível não significa ausência/);
});

test('AGENTS exige deduplicacao semantica e referencia com versao',()=>{
  assert.match(agents,/duplicação semântica/);
  assert.match(agents,/sourceKey/);
  assert.match(agents,/versão\/SHA/);
});

test('skill conserva as quatro etapas sem outro repositorio paralelo',()=>{
  onlyOnce(close,'## Curadoria de aprendizado sem duplicação');
  for(const etapa of ['**Localizar:**','**Comparar:**','**Selecionar:**','**Autorizar:**'])
    assert.ok(close.includes(etapa),`Etapa ausente: ${etapa}`);
  assert.match(close,/candidatas pendentes/);
  assert.match(close,/sem criar.*paralelo/);
});

test('fechamento sem novidade nao cria memoria artificial',()=>{
  assert.match(agents,/nenhuma nova memória necessária/);
  assert.match(close,/nenhuma nova memória necessária/);
  assert.match(close,/Sem conhecimento novo/);
});

test('importacao privada exige autorizacao e prova nativa',()=>{
  assert.match(agents,/autorização e revisão humanas/);
  assert.match(close,/Titular revisa\/autoriza/);
  assert.match(close,/recibo, reconsulta e verificação de acesso/);
  assert.match(close,/fixture.*não comprova acesso real/);
  assert.match(close,/MCP público era sintético no checkpoint.*reavalie/);
});

test('contexto temporario nao vira memoria persistente sem fonte',()=>{
  assert.match(agents,/fonte durável e recuperável/);
  assert.match(close,/conversas explicitamente fornecidas/);
  assert.match(close,/conversa temporária/);
});

const steps=['Localizar','Comparar','Selecionar','Autorizar'];
function checkCuration(text){
  const block=text.split('## Curadoria de aprendizado sem duplicação')[1]?.split('\n## ')[0] ?? '';
  const parts=[...block.matchAll(/^\d+\. \*\*([^:]+):\*\* (.+)$/gm)];
  assert.deepEqual(parts.map(match=>match[1]),steps);
  const [find,compare,select,authorize]=parts.map(match=>match[2]);
  assert.match(find,/localizador exato.*canal autorizado.*referência sanitizada/i);
  assert.match(compare,/hash.*versão/i);
  assert.match(select,/INCONCLUSIVO.*novidade.*nem crie uma candidata por incerteza/i);
  assert.match(authorize,/Titular revisa\/autoriza.*recibo, reconsulta e verificação de acesso/);
}

test('repasse recuperável separa evidência histórica, novidade e fonte inacessível',()=>{
  checkCuration(close);
  assert.match(agents,/INCONCLUSIVO.*novidade/i);
});

test('ordem, unicidade e autorização devem valer dentro do bloco ativo',()=>{
  checkCuration(close);
  const lines=close.split('\n');
  const first=lines.findIndex(line=>line.includes('**Localizar:**'));
  const swapped=[...lines];
  [swapped[first],swapped[first+1]]=[swapped[first+1],swapped[first]];
  for(const bad of [
    close.replace('Não deduza ausência nem crie uma candidata por incerteza.', ''),
    close.replace('referência sanitizada', 'referência completa'),
    swapped.join('\n'),
    close.replace(lines[first],lines[first]+'\n'+lines[first]),
    close.replace('Titular revisa/autoriza','Titular dispensado')+'\nTitular revisa/autoriza',
    close.replace('localizador exato','referência genérica'),
  ])assert.throws(()=>checkCuration(bad),assert.AssertionError);
});
