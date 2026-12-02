import { expect, it } from 'vitest';
import { ideaReturn } from '../../src/lib/auth/author-record-return';
it('preserva somente a origem privada e versão num caminho interno fechado', () => {
  expect(ideaReturn('11111111-1111-4111-8111-111111111111','2')).toBe('/meu-espaco/ideia?ideia=11111111-1111-4111-8111-111111111111&versao=2');
});
it('não transforma destino arbitrário ou versão adulterada em retorno de autenticação', () => {
  expect(ideaReturn('https://evil.invalid','2')).toBeNull();
  expect(ideaReturn('11111111-1111-4111-8111-111111111111','2&redirect=https://evil.invalid')).toBe('/meu-espaco/ideia?ideia=11111111-1111-4111-8111-111111111111');
});
