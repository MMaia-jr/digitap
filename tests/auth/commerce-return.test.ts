import {it,expect} from 'vitest';
import {commerceReturn} from '../../src/lib/auth/author-record-return';
it('retorno comercial tem destino fechado e não executa uma compra',()=>{expect(commerceReturn('vender')).toBe('/meu-espaco/compras?modo=vender');expect(commerceReturn('comprar')).toBe('/meu-espaco/compras');expect(commerceReturn('https://evil.invalid')).toBeNull();expect(commerceReturn('//evil.invalid')).toBeNull();});
it('preserva pedido e presença por identificadores fechados sem executar ação',()=>{expect(commerceReturn('comprar','10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002')).toBe('/meu-espaco/compras?pedido=10000000-0000-4000-8000-000000000001&presenca=10000000-0000-4000-8000-000000000002');});
it('recusa manipulação do contexto de retorno',()=>{expect(commerceReturn('comprar','//evil.invalid')).toBeNull();expect(commerceReturn('vender',undefined,'https://evil.invalid')).toBeNull();});
