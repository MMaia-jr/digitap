import {beforeEach,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
const mocks=vi.hoisted(()=>({claims:vi.fn(),cookies:vi.fn()}));
vi.mock('next/headers',()=>({cookies:async()=>({getAll:()=>[],set:mocks.cookies})}));
vi.mock('../../src/lib/supabase/config.server',()=>({localConfig:()=>({url:'http://127.0.0.1:57651',key:'synthetic-publishable'})}));
vi.mock('@supabase/ssr',()=>({createServerClient:()=>({auth:{getClaims:mocks.claims}})}));
import {userClient} from '../../src/lib/supabase/server';
beforeEach(()=>{vi.clearAllMocks();});
it('rejeita cliente OAuth mesmo com titular e claims válidos no cookie humano',async()=>{
 mocks.claims.mockResolvedValue({data:{claims:{sub:'synthetic-holder',role:'authenticated',client_id:'synthetic-client'}},error:null});
 await expect(userClient()).rejects.toMatchObject({status:403});
 expect(mocks.claims).toHaveBeenCalledOnce();
});
it('a presença do campo de cliente, mesmo nulo, não vira sessão humana',async()=>{
 mocks.claims.mockResolvedValue({data:{claims:{sub:'synthetic-holder',client_id:null}},error:null});
 await expect(userClient()).rejects.toMatchObject({status:403});
});
it('preserva cliente humano com claims verificados sem identidade OAuth',async()=>{
 mocks.claims.mockResolvedValue({data:{claims:{sub:'synthetic-holder',role:'authenticated'}},error:null});
 expect((await userClient()).auth).toBeDefined();
});
it('preserva cliente sem sessão para login e páginas anônimas',async()=>{
 mocks.claims.mockResolvedValue({data:null,error:{name:'AuthSessionMissingError'}});
 expect((await userClient()).auth).toBeDefined();
});
it('falha fechada quando não consegue verificar a credencial',async()=>{
 mocks.claims.mockResolvedValue({data:null,error:{name:'AuthApiError',message:'synthetic-private-marker'}});
 await expect(userClient()).rejects.toMatchObject({status:503,message:'Serviço indisponível. Tente novamente.'});
});
it('não propaga diagnóstico privado quando o SDK lança uma exceção',async()=>{
 mocks.claims.mockRejectedValue(new Error('synthetic-private-token-and-content'));
 await expect(userClient()).rejects.toMatchObject({status:503,message:'Serviço indisponível. Tente novamente.'});
});
