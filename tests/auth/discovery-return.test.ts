import {expect,it} from 'vitest';
import {discoveryReturn} from '../../src/lib/auth/author-record-return';
it('retoma o modelo conhecido sem criar rascunho nem aceitar destino externo',()=>{
 expect(discoveryReturn('acao-v1-organizacao-coletiva')).toBe('/dashboard/pessoa-fisica/nova?modelo=acao-v1-organizacao-coletiva');
 expect(discoveryReturn('https://externo.invalid')).toBeNull();
 expect(discoveryReturn('acao-v1-inexistente')).toBeNull();
});
it('retoma somente a necessidade de origem para confirmação humana',()=>{
 expect(discoveryReturn(undefined,'10000000-0000-4000-8000-000000000001')).toBe('/encontros#necessidade-10000000-0000-4000-8000-000000000001');
 expect(discoveryReturn(undefined,'x&next=https://externo.invalid')).toBeNull();
});
