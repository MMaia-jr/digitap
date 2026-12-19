import {afterEach,describe,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
const mocks=vi.hoisted(()=>({getUser:vi.fn(),rpc:vi.fn(),from:vi.fn(),getActivity:vi.fn(),maybeSingle:vi.fn(),query:vi.fn(),getInTransaction:vi.fn()}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:async()=>({auth:{getUser:mocks.getUser},from:mocks.from})}));
vi.mock('../../src/lib/supabase/admin.server',()=>({adminClient:()=>({rpc:mocks.rpc})}));
vi.mock('../../src/lib/queries/public.server',()=>({
 publicActivities:{get:mocks.getActivity},
 createPublicQueries:({transaction}:{transaction:(operation:(sql:{query:typeof mocks.query})=>unknown)=>unknown})=>({
  get:(id:string)=>transaction(sql=>mocks.getInTransaction(id,sql)),
 }),
}));
vi.mock('../../src/lib/database.server',()=>({
 withTransaction:(operation:(db:{query:typeof mocks.query})=>unknown)=>operation({query:mocks.query}),
}));
import {ActivityError} from '../../src/lib/activities/domain';
import {participationMutation,participationService,participationResponse} from '../../src/lib/participation/runtime.server';
afterEach(()=>{vi.resetAllMocks();vi.unstubAllEnvs();});
const id='10000000-0000-4000-8000-000000000001';
function setup(){
 vi.stubEnv('NODE_ENV','development');vi.stubEnv('APP_ORIGIN','http://127.0.0.1:3215');
 mocks.getUser.mockResolvedValue({data:{user:{id:'verified-user',email_confirmed_at:'2026-01-01'}},error:null});
 mocks.getActivity.mockResolvedValue({id});
 mocks.getInTransaction.mockResolvedValue({id});
 mocks.rpc.mockResolvedValue({data:{tipo:'apoio',acompanhantes:1,mostrar_nome:false},error:null});
 const eq=vi.fn().mockReturnValue({maybeSingle:mocks.maybeSingle});
 const select=vi.fn().mockReturnValue({eq});mocks.from.mockReturnValue({select});mocks.maybeSingle.mockResolvedValue({data:null,error:null});
}
function request(body:unknown,origin='http://127.0.0.1:3215'){return new Request('http://127.0.0.1:3215/api/atividades/'+id+'/confirmacoes',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});}
describe('fronteira HTTP e adapter de participação',()=>{
 it('CSRF não chega ao Auth nem à RPC',async()=>{setup();const response=await participationMutation(request({tipo:'apoio'},'https://evil.invalid'),id);expect(response.status).toBe(403);expect(mocks.getUser).not.toHaveBeenCalled();expect(mocks.rpc).not.toHaveBeenCalled();});
 it('visitante não chama cliente privilegiado',async()=>{setup();mocks.getUser.mockResolvedValue({data:{user:null},error:{status:400}});const response=await participationMutation(request({tipo:'intencao'}),id);expect(response.status).toBe(401);expect(mocks.rpc).not.toHaveBeenCalled();});
 it('RPC recebe identidade verificada e nunca sujeito do formulário',async()=>{setup();const response=await participationMutation(request({tipo:'apoio'}),id);expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toContain('no-store');expect(mocks.rpc).toHaveBeenCalledWith('registrar_confirmacao',{p_auth_user_id:'verified-user',p_atividade_id:id,p_tipo:'apoio',p_whatsapp:null,p_acompanhantes:1,p_mostrar_nome:false});});
 it('payload com sujeito forjado não chama RPC',async()=>{setup();const response=await participationMutation(request({tipo:'apoio',sujeito_id:'outro'}),id);expect(response.status).toBe(422);expect(mocks.rpc).not.toHaveBeenCalled();});
 it('resposta de conflito não expõe detalhe do banco',async()=>{setup();mocks.rpc.mockResolvedValue({data:null,error:{code:'23505',message:'telefone privado'}});const response=await participationMutation(request({tipo:'apoio'}),id);expect(response.status).toBe(409);expect(JSON.stringify(await response.json())).not.toContain('telefone');});
 it('leitura individual usa o cliente do usuário e deixa o RLS filtrar o dono',async()=>{setup();mocks.rpc.mockResolvedValue({data:{apoios:1,intencoes:2,nomes_publicos:[],aberta:true},error:null});const service=await participationService();await service.state(id);expect(mocks.from).toHaveBeenCalledWith('confirmacoes');});
 it('falha ao consultar atividade pública bloqueia escrita antes da RPC',async()=>{setup();mocks.getActivity.mockRejectedValue(new Error('snapshot inválido'));const response=await participationMutation(request({tipo:'apoio'}),id);expect(response.status).toBe(503);expect(mocks.rpc).not.toHaveBeenCalled();});
 it('contadores privados usam RPC de proprietário, sem consulta a linhas individuais',async()=>{setup();mocks.rpc.mockResolvedValue({data:{apoios:1,intencoes:2},error:null});const service=await participationService();const response=await participationResponse(()=>service.organizerCounts(id));expect(await response.json()).toEqual({apoios:1,intencoes:2});expect(mocks.rpc).toHaveBeenCalledWith('contadores_confirmacoes_organizador',{p_auth_user_id:'verified-user',p_atividade_id:id});expect(mocks.from).not.toHaveBeenCalled();});
});

it('distingue atividade indisponível de falha de infraestrutura sem executar a RPC', async () => {
 setup();
 mocks.getActivity.mockRejectedValue(new ActivityError(404,'Atividade não encontrada.'));
 const response=await participationResponse(async()=>(await participationService()).state(id));
 expect(response.status).toBe(404);
 expect(mocks.rpc).not.toHaveBeenCalled();
});

it('nega registro na Beta quando a autoridade já foi revogada na transação SQL', async () => {
 setup();
 vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
 mocks.query.mockResolvedValue({rows:[]});
 const response=await participationMutation(request({tipo:'apoio'}),id);
 expect(response.status).toBe(403);
 expect(mocks.query).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/for share of c,p,s,v/i),['verified-user','ler_privado']);
 expect(mocks.rpc).not.toHaveBeenCalled();
});

it('registra confirmação Beta na mesma conexão que revalidou presença e vínculo', async () => {
 setup();
 vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
 mocks.query.mockResolvedValueOnce({rows:[{sujeito_id:'presenca'}]})
  .mockResolvedValueOnce({rows:[{organizacao_id:null,sujeito_id:null}]})
  .mockResolvedValueOnce({rows:[{confirmation:{tipo:'apoio',acompanhantes:1,mostrar_nome:false}}]});
 const response=await participationMutation(request({tipo:'apoio'}),id);
 expect(response.status).toBe(200);
 expect(mocks.query).toHaveBeenNthCalledWith(1,expect.stringMatching(/for share of c,p,s,v/i),['verified-user','ler_privado']);
 expect(mocks.getInTransaction).toHaveBeenCalledWith(id,{query:mocks.query});
 expect(mocks.getActivity).not.toHaveBeenCalled();
 expect(mocks.query).toHaveBeenNthCalledWith(3,expect.stringMatching(/public.registrar_confirmacao/),['verified-user',id,'apoio',null,1,false]);
 expect(mocks.rpc).not.toHaveBeenCalled();
});

it('recusa registro quando a publicação já não está válida na transação que produziria o efeito', async () => {
 setup();
 vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
 mocks.query.mockResolvedValueOnce({rows:[{sujeito_id:'presenca'}]})
  .mockResolvedValueOnce({rows:[{organizacao_id:null,sujeito_id:null}]})
  .mockResolvedValueOnce({rows:[{confirmation:{tipo:'apoio',acompanhantes:1,mostrar_nome:false}}]});
 mocks.getInTransaction.mockRejectedValue(new ActivityError(404,'Atividade não encontrada.'));
 expect((await participationMutation(request({tipo:'apoio'}),id)).status).toBe(404);
 expect(mocks.query).toHaveBeenNthCalledWith(2,expect.stringMatching(/for share/i),[id]);
 expect(mocks.query).toHaveBeenCalledTimes(2);
 expect(mocks.rpc).not.toHaveBeenCalled();
});
