import {expect,it,vi} from 'vitest';
import {operate,receipts} from '../../src/lib/activities/engineering.server';

const query=vi.hoisted(()=>vi.fn());
const user=vi.hoisted(()=>({id:crypto.randomUUID(),email_confirmed_at:'2026-01-01'}));
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:(fn:CallableFunction)=>fn({query})}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:async()=>({})}));
vi.mock('../../src/lib/supabase/admin.server',()=>({adminClient:vi.fn()}));
vi.mock('../../src/lib/auth/gateway.server',()=>({createGateway:()=>({currentUser:async()=>user})}));

it('checks the verified account again on each mutation and receipt read',async()=>{
 const id=crypto.randomUUID();
 const account={id:crypto.randomUUID(),auth_user_id:user.id,papel:'administrador',situacao:'ativa'};
 const input={id,acao:'recusar',motivo:'Sem revisão',pedido_id:crypto.randomUUID()};
 query.mockResolvedValueOnce({rows:[account]})
  .mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[]})
  .mockResolvedValueOnce({rows:[{estado:'pendente',escopo:{
   atividade_id:crypto.randomUUID(),repo:'digitap',ref:'patch',destino:'main',
   base:'a'.repeat(40),candidato:'b'.repeat(40),testes:'c'.repeat(64),revisao:'d'.repeat(64),
   condicoes:'Validar',efeitos:'Avançar',validade:'2030-01-01T00:00:00Z'
  }}]}).mockResolvedValueOnce({rowCount:1}).mockResolvedValueOnce({rowCount:1});
 await expect(operate(input)).resolves.toMatchObject({id,estado:'recusada'});
 expect(query.mock.calls[4][1][3].autor).toBe(account.id);
 for(const operation of [()=>operate(input),()=>receipts(id)]){
  query.mockResolvedValueOnce({rows:[{...account,papel:'editor'}]});
  await expect(operation()).rejects.toMatchObject({status:403});
 }
 expect(query).toHaveBeenCalledTimes(8);
});

it('blocks a missing, expired or revoked database mandate before observing Git',async()=>{
 query.mockReset();
 const owner={id:crypto.randomUUID(),auth_user_id:user.id,papel:'administrador',situacao:'ativa'};
 query.mockResolvedValueOnce({rows:[owner]}).mockResolvedValueOnce({rows:[]})
  .mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[{estado:'aprovada'}]})
  .mockResolvedValueOnce({rows:[],rowCount:0});
 await expect(operate({id:crypto.randomUUID(),acao:'executar',motivo:'Conferido',pedido_id:crypto.randomUUID()}))
  .rejects.toMatchObject({status:409});
 expect(query.mock.calls[4][0]).toContain('a.validade_ate>clock_timestamp()');
 expect(query.mock.calls[4][0]).toContain('a.revogada_em is null');
 expect(query).toHaveBeenCalledTimes(5);
});
