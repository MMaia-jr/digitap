import {expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
const owner=vi.hoisted(()=>vi.fn());
vi.mock('../../src/lib/queries/profiles.server',()=>({profileUser:async()=>null,ownedProfile:owner}));
import {createMemoryService} from '../../src/lib/memory/service.server';
const id='10000000-0000-4000-8000-000000000001';
it('visitante não grava nem recebe histórico privado',async()=>{
 const transaction=vi.fn();const svc=createMemoryService({transaction,actor:async()=>null});
 await expect(svc.own(id)).rejects.toMatchObject({status:401});
 expect(transaction).not.toHaveBeenCalled();
});
it('administrador sem titularidade não lê contexto privado de outra presença',async()=>{
 owner.mockResolvedValue(null);const sql={query:vi.fn().mockResolvedValue({rows:[]})};
 const svc=createMemoryService({actor:async()=>({id,email_confirmed_at:'2026-11-27'}),transaction:async fn=>fn(sql as never)});
 await expect(svc.own(id)).rejects.toMatchObject({status:404});
});
