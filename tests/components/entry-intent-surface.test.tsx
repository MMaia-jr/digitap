// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { EntryIntentSurface } from '../../src/components/EntryIntentSurface';
import { entrySurface, resolveIntent } from '../../src/lib/intent/intent-surface';

afterEach(() => cleanup());

it('visitante vê a pergunta e seis ações; privadas vão ao login sem criar registro', () => {
  render(<EntryIntentSurface viewer="visitor" />);
  expect(screen.getByRole('heading', { name: 'O que você quer realizar hoje?' })).toBeTruthy();
  const group = screen.getByRole('group', { name: 'Intenções de realização' });
  expect(within(group).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
    ['Explorar', '/#explorar'],
    ['Pedir ajuda', '/login'],
    ['Oferecer', '/login'],
    ['Organizar uma ideia', '/login'],
    ['Aprender com o território', '/biblioteca-acoes'],
    ['Continuar meu trabalho', '/login'],
  ]);
  for (const link of within(group).getAllByRole('link')) {
    const id = link.getAttribute('aria-describedby');
    expect(id).toBeTruthy();
    expect(document.getElementById(id!)?.textContent?.trim()).toBeTruthy();
  }
});

it('sessão pronta resolve para as rotas reais da candidata', () => {
  render(<EntryIntentSurface viewer="ready" />);
  const group = screen.getByRole('group', { name: 'Intenções de realização' });
  expect(within(group).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
    '/#explorar', '/encontros', '/meu-espaco/capacidades', '/meu-espaco/ideia', '/biblioteca-acoes', '/meu-espaco',
  ]);
});

it('sessão indisponível não finge acesso privado e mantém exploração pública', () => {
  const surface = entrySurface('unavailable');
  expect(surface.actions.filter((a) => !a.ok)).toHaveLength(4);
  expect(resolveIntent('explorar', 'unavailable')).toMatchObject({ ok: true, href: '/#explorar' });
  expect(resolveIntent('desconhecida')).toMatchObject({ ok: false, reason: 'unknown-intent' });
});
