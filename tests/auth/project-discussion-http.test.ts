import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import type {Sql} from '../../src/lib/database.server';
import {GET,POST} from '../../src/app/api/projetos/[id]/conversa/route';
vi.mock('server-only',()=>({}));
const {query,user}=vi.hoisted(()=>({
 query:vi.fn<(...args:unknown[])=>Promise<{rows:unknown[]}>>(),
 user:vi.fn(),
}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:(operation:(sql:Sql)=>unknown)=>operation({query} as unknown as Sql)}));
vi.mock('../../src/lib/queries/profiles.server',()=>({profileUser:user}));

const project='10000000-0000-4000-8000-000000000001';
const operation='10000000-0000-4000-8000-000000000002';
const account='10000000-0000-4000-8000-000000000003';
const presence='10000000-0000-4000-8000-000000000004';
const id='10000000-0000-4000-8000-000000000005';
const origin='http://127.0.0.1:3215';
const url=origin+'/api/projetos/'+project+'/conversa';
const params={params:Promise.resolve({id:project})};
const scope={'x-digitap-discussion-scope':account+':'+presence};

beforeEach(()=>{
 vi.resetAllMocks();
 vi.stubEnv('APP_ORIGIN',origin);
 vi.stubEnv('DIGITAP_BETA_PROJECT_DISCUSSION','enabled');
 vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
 vi.stubEnv('DIGITAP_ACCESS_MODE','invite-only');
 user.mockResolvedValue({id:account,email_confirmed_at:'synthetic'});
 query.mockResolvedValue({rows:[]});
});
afterEach(()=>vi.unstubAllEnvs());

it('recusa POST HTTP direto de participante sem vínculo antes da gravação',async()=>{
 const response=await POST(new Request(url,{method:'POST',headers:{...scope,origin,'content-type':'application/json'},
  body:JSON.stringify({operationId:operation,kind:'comentario',text:'Mensagem sem autorização'})}),params);
 expect(response.status).toBe(404);
 expect(response.headers.get('cache-control')).toContain('no-store');
 expect(query.mock.calls).toHaveLength(1);
 expect(String(query.mock.calls[0][0])).toContain('vinculos_colaboracao');
});

it('resolve o recibo por GET com escopo verificável, sem texto nem cache',async()=>{
 query.mockResolvedValueOnce({rows:[{conta_id:account,sujeito_id:presence}]}).mockResolvedValueOnce({rows:[{id}]});
 const response=await GET(new Request(url+'?pedido_id='+operation,{headers:scope}),params);
 expect(response.status).toBe(200);
 expect(response.headers.get('cache-control')).toContain('no-store');
 expect(await response.json()).toEqual({recovered:true,id});
 expect(query.mock.calls[1][1]).toEqual([project,account,presence,operation]);
});
