import {expect,it} from 'vitest';
import {privateStatement} from '../../operations/relations-demo/private.mjs';
import {episodes} from '../../src/lib/territory/demo';

it('keeps cancelled portions separate from declared payment and excludes monetary details from public relations',()=>{
 const input=[{episode:8,label:'Insumos',considered:75,paid:75,pending:0,planned:90,cancelled:15}];
 expect(privateStatement(8,input)).toContain('fora da dívida');
 expect(privateStatement(8,input)).toContain('SEM VALIDADE COMPROBATÓRIA');
 expect(privateStatement(11,input)).toEqual('');
 expect(JSON.stringify(episodes)).not.toMatch(/R\$|saldo bancário|foto permanece privada/);
});
