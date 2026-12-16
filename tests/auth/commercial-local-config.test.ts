import {it,expect,vi,afterEach} from 'vitest';
vi.mock('server-only',()=>({}));
vi.mock('@supabase/ssr',()=>({createBrowserClient:vi.fn(()=>({synthetic:true}))}));
import {appOrigin,localConfig} from '../../src/lib/supabase/config.server';
afterEach(()=>vi.unstubAllEnvs());
it('scratch COM-01 exige perfil explícito e endpoints locais exatos',()=>{vi.stubEnv('NODE_ENV','development');vi.stubEnv('APP_ORIGIN','http://127.0.0.1:3225');vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','http://127.0.0.1:56251');vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','sb_publishable_synthetic_key');expect(()=>localConfig()).toThrow();vi.stubEnv('DIGITAP_LOCAL_PROFILE','com01');expect(appOrigin()).toBe('http://127.0.0.1:3225');expect(localConfig().url).toBe('http://127.0.0.1:56251');vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://other.supabase.co');expect(()=>localConfig()).toThrow();});

it('CONVERGENCIA aceita somente a origem Supabase descartável sob perfil explícito',()=>{
 vi.stubEnv('NODE_ENV','development');vi.stubEnv('APP_ORIGIN','http://127.0.0.1:3215');
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','sb_publishable_synthetic_convergence');
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','http://127.0.0.1:58651');
 expect(()=>localConfig()).toThrow();vi.stubEnv('DIGITAP_LOCAL_PROFILE','convergencia01');
 expect(localConfig().url).toBe('http://127.0.0.1:58651');
 for(const url of ['http://127.0.0.1:57651','http://127.0.0.1:56251','http://localhost:58651','https://project.supabase.co']){
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL',url);expect(()=>localConfig()).toThrow();
 }
});

it('CONVERGENCIA browser exige perfil público explícito e mantém destino exato',async()=>{
 vi.stubEnv('NODE_ENV','development');vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','http://127.0.0.1:58651');
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','sb_publishable_synthetic_convergence');
 const {browserClient}=await import('../../src/lib/supabase/browser');
 expect(()=>browserClient()).toThrow();vi.stubEnv('NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE','convergencia01');
 expect(browserClient()).toEqual({synthetic:true});
 for(const url of ['http://127.0.0.1:57651','http://127.0.0.1:56251','http://localhost:58651','https://project.supabase.co']){
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL',url);expect(()=>browserClient()).toThrow();
 }
});

it('MVP-01 server/browser accepts only the explicit fresh fixed native API',async()=>{
 vi.stubEnv('NODE_ENV','development');vi.stubEnv('APP_ORIGIN','http://127.0.0.1:3215');
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','sb_publishable_synthetic_mvp01');
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','http://127.0.0.1:59651');
 vi.stubEnv('DIGITAP_LOCAL_PROFILE','mvp01');vi.stubEnv('NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE','mvp01');
 const {browserClient}=await import('../../src/lib/supabase/browser');
 expect(appOrigin()).toBe('http://127.0.0.1:3215');expect(localConfig().url).toBe('http://127.0.0.1:59651');expect(browserClient()).toEqual({synthetic:true});
 for(const url of ['http://127.0.0.1:57651','http://127.0.0.1:58651','http://localhost:59651','https://other.supabase.co']){
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL',url);expect(()=>localConfig()).toThrow();expect(()=>browserClient()).toThrow();
 }
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','http://127.0.0.1:59651');
 for(const profile of [undefined,'unknown','convergencia01','com01']){
  vi.stubEnv('DIGITAP_LOCAL_PROFILE',profile);vi.stubEnv('NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE',profile);
  expect(()=>localConfig()).toThrow();expect(()=>browserClient()).toThrow();
 }
 vi.stubEnv('DIGITAP_LOCAL_PROFILE','mvp01');vi.stubEnv('NODE_ENV','production');
 expect(()=>localConfig()).toThrow();expect(()=>browserClient()).toThrow();
});
