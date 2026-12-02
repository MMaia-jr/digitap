// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ExternalChannel } from '../../src/components/ExternalChannel';

afterEach(cleanup);

it('apresenta um canal informado como link externo não verificado', () => {
  render(<ExternalChannel url="https://www.example.com/atelier" />);
  const link = screen.getByRole('link', { name: /www\.example\.com/ });
  expect(link.getAttribute('href')).toBe('https://www.example.com/atelier');
  expect(link.getAttribute('target')).toBe('_blank');
  expect(link.getAttribute('rel')).toContain('noopener');
  expect(screen.getByText(/não verifica a titularidade/i)).toBeTruthy();
});

it.each([
  'javascript:alert(1)',
  'data:text/html,<script>alert(1)</script>',
  'https://user:password@example.com/',
  'http://localhost:3215/',
  'http://intranet/',
  'https://workspace.test/',
  'https://organization.invalid/',
  'https://example.example/',
  'http://127.0.0.1:3215/',
  'http://192.168.1.10/',
  'http://[::1]/',
  'not a URL',
])('não renderiza um destino externo inválido: %s', (url) => {
  const { container } = render(<ExternalChannel url={url} />);
  expect(container.querySelector('a')).toBeNull();
});

it('não mostra seção vazia quando não há canal', () => {
  const { container } = render(<ExternalChannel url={null} />);
  expect(container.firstChild).toBeNull();
});
