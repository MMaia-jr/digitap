import { it, expect } from 'vitest';
import { validateRealization } from '../../src/lib/activities/realization';

const base = {
  pedido_id: '10000000-0000-4000-8000-000000000001',
  versao_esperada: 1,
  relato: 'Realizamos uma oficina pública de leitura e registramos os resultados.',
  participantes: 12,
  autoriza_publicacao: true,
};

it('mantém o link opcional e aceita referência pública sem dados sensíveis', () => {
  expect(validateRealization(base).url).toBeNull();
  expect(validateRealization({ ...base, url: 'https://example.org/registro' }).url).toBe('https://example.org/registro');
});

it.each([
  'javascript:alert(1)',
  'http://127.0.0.1/privado',
  'http://localhost:3000/privado',
  'https://user:senha@example.org/arquivo',
  'https://example.org/?token=senha',
  'https://example.org/?email=pessoa%40example.org',
  'https://example.org/telefone/21999999999',
  'https://example.org/arquivo\nX-Injected: 1',
  'https://example.org/' + 'a'.repeat(2050),
])('não aceita URL inadequada no relato privado: %s', url => {
  expect(() => validateRealization({ ...base, url })).toThrow(expect.objectContaining({status: 422}));
});

it('recusa campo de URL não textual e mantém relato válido sem referência', () => {
  expect(() => validateRealization({ ...base, url: { href: 'https://example.org' } })).toThrow(expect.objectContaining({status: 422}));
  expect(validateRealization({ ...base, url: '' }).url).toBeNull();
});
