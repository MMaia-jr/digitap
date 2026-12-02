import {it,expect,vi,afterEach} from 'vitest';
vi.mock('server-only',()=>({}));
import {appOrigin,localConfig} from '../../src/lib/supabase/config.server';
afterEach(()=>vi.unstubAllEnvs());
it('scratch COM-01 exige perfil explícito e endpoints locais exatos',()=>{vi.stubEnv('NODE_ENV','development');vi.stubEnv('APP_ORIGIN','http://127.0.0.1:3225');vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','http://127.0.0.1:56251');vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','sb_publishable_synthetic_key');expect(()=>localConfig()).toThrow();vi.stubEnv('DIGITAP_LOCAL_PROFILE','com01');expect(appOrigin()).toBe('http://127.0.0.1:3225');expect(localConfig().url).toBe('http://127.0.0.1:56251');vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://other.supabase.co');expect(()=>localConfig()).toThrow();});
