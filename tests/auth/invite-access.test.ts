import {afterEach,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:vi.fn().mockRejectedValue(new Error('synthetic-unavailable')),clearAuthCookies:vi.fn().mockResolvedValue(vi.fn())}));
import {mutation} from '../../src/lib/auth/runtime.server';
import {controlledAccess} from '../../src/lib/auth/controlled-access';
import {userClient,clearAuthCookies} from '../../src/lib/supabase/server';
afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks();});
function configure(){
 vi.stubEnv('NODE_ENV','production');
 vi.stubEnv('DIGITAP_ACCESS_MODE','invite-only');
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://ntecccthdcdrpyuvljid.supabase.co');
 vi.stubEnv('VERCEL_PROJECT_ID','prj_r7gARRtVGlIFsdqr1TPaGkcLCL7v');
 vi.stubEnv('APP_ORIGIN','https://www.digitap.com.br');
}
it('a configuração explícita de convite independe de trocar o banco oficial pelo beta',()=>{
 configure();expect(controlledAccess()).toBe(true);
});
it.each(['signup','signup_pf'] as const)('convite bloqueia %s por chamada direta antes de SDK/cookies',async action=>{
 configure();const response=await mutation(action,new Request('https://www.digitap.com.br/api/auth/cadastro',{method:'POST',headers:{origin:'https://www.digitap.com.br','content-type':'application/json'},body:JSON.stringify({email:'synthetic@example.invalid',password:'SyntheticOnly123!'})}));
 expect(response.status).toBe(403);expect(await response.json()).toEqual({message:'A criação de contas está disponível somente por convite.'});
 expect(userClient).not.toHaveBeenCalled();expect(clearAuthCookies).not.toHaveBeenCalled();
});
it('convites preservam o percurso de login existente e suas falhas seguras',async()=>{
 configure();const response=await mutation('signin',new Request('https://www.digitap.com.br/api/auth/login',{method:'POST',headers:{origin:'https://www.digitap.com.br','content-type':'application/json'},body:JSON.stringify({email:'synthetic@example.invalid',password:'SyntheticOnly123!'})}));
 expect(response.status).toBe(503);expect(userClient).toHaveBeenCalledOnce();
});
it('fechar cadastro não admite requisições de outra origem',async()=>{
 configure();const response=await mutation('signup',new Request('https://www.digitap.com.br/api/auth/cadastro',{method:'POST',headers:{origin:'https://evil.example','content-type':'application/json'},body:JSON.stringify({email:'synthetic@example.invalid',password:'SyntheticOnly123!'})}));
 expect(response.status).toBe(403);expect(await response.json()).toEqual({message:'Origem não permitida.'});expect(userClient).not.toHaveBeenCalled();
});
