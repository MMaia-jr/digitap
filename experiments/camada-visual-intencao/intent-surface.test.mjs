import test from 'node:test';
import assert from 'node:assert/strict';
import { INTENTS, resolveIntent, hyloWritePlan, entrySurface } from './intent-surface.mjs';

test('toda intenção resolve para rota real da candidata, sem escrita simulada', () => {
  for (const intent of INTENTS) {
    const r = resolveIntent(intent.id, 'ready');
    assert.equal(r.ok, true, intent.id);
    assert.match(r.href, /^\//);
    assert.equal(intent.state, 'real-route');
  }
});

test('visitante é levado ao login nas ações privadas, sem criar registro', () => {
  const r = resolveIntent('pedir-ajuda', 'visitor');
  assert.equal(r.href, '/login');
  assert.equal(r.gated, true);
  assert.match(r.message, /não cria nem publica/);
});

test('explorar e aprender funcionam sem conta', () => {
  assert.equal(resolveIntent('explorar').href, '/#explorar');
  assert.equal(resolveIntent('aprender').href, '/biblioteca-acoes');
});

test('sessão indisponível não finge acesso privado', () => {
  const r = resolveIntent('continuar', 'unavailable');
  assert.equal(r.ok, false);
  assert.equal(r.fallbackHref, '/#explorar');
});

test('escrita Hylo fica bloqueada sem evidência da jornada', () => {
  const r = hyloWritePlan('pedir-ajuda');
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'hylo-journey-not-demonstrated');
  assert.deepEqual(r.missing, ['version', 'journeyPersisted', 'authorizationChecked', 'reloadRecovered']);
});

test('com evidência completa, plano Hylo usa request/offer reais', () => {
  const evidence = { version: 'lab-sha', journeyPersisted: true, authorizationChecked: true, reloadRecovered: true };
  assert.equal(hyloWritePlan('pedir-ajuda', evidence).postType, 'request');
  assert.equal(hyloWritePlan('oferecer', evidence).postType, 'offer');
  assert.equal(hyloWritePlan('pedir-ajuda', evidence).mutation, 'createPost');
});

test('entrada é uma pergunta e seis ações; complexidade fica por baixo', () => {
  const s = entrySurface('ready');
  assert.equal(s.question, 'O que você quer realizar hoje?');
  assert.equal(s.actions.length, 6);
  assert.ok(s.hiddenUntilRelevant.includes('Memória Viva'));
  assert.equal(s.tokens.motion.txaiStealsFocus, false);
});

test('intenção desconhecida falha explicitamente', () => {
  assert.equal(resolveIntent('comprar-seguidores').ok, false);
});
