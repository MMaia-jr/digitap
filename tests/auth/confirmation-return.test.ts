// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
vi.mock('server-only',()=>({}));
const mocks=vi.hoisted(()=>({redirect:vi.fn<(path:string)=>never>(),exchange:vi.fn(),user:vi.fn(),account:vi.fn(),clear:vi.fn()}));
vi.mock('next/navigation',()=>({redirect:(path:string)=>mocks.redirect(path)}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:async()=>({auth:{exchangeCodeForSession:mocks.exchange}}),clearAuthCookies:async()=>mocks.clear}));
vi.mock('../../src/lib/supabase/admin.server',()=>({adminClient:vi.fn()}));
vi.mock('../../src/lib/auth/gateway.server',()=>({createGateway:()=>({currentUser:mocks.user,account:mocks.account})}));
import Confirm from '../../src/app/auth/confirm/page';
import {GET} from '../../src/app/auth/callback/route';
const code='10000000-0000-4000-8000-000000000001',hash='synthetic_token_hash_1234567890',origin='http://127.0.0.1:60415';
type Params=Record<string,string|string[]|undefined>;
const page=(params:Params)=>Confirm({searchParams:Promise.resolve(params)});
beforeEach(()=>{vi.clearAllMocks();vi.stubEnv('NODE_ENV','test');vi.stubEnv('DIGITAP_LOCAL_PROFILE','viva01');vi.stubEnv('APP_ORIGIN',origin);mocks.redirect.mockImplementation(()=>{throw Error('NEXT_REDIRECT_FIXTURE');});mocks.exchange.mockResolvedValue({error:null});mocks.user.mockResolvedValue({id:'synthetic-user',email_confirmed_at:'synthetic'});mocks.account.mockResolvedValue(null);});
afterEach(()=>{cleanup();vi.unstubAllEnvs();});
it('PKCE confirmation forwards only the bounded code to the existing callback before any exchange',async()=>{
 await expect(page({code})).rejects.toThrow('NEXT_REDIRECT_FIXTURE');
 expect(mocks.redirect).toHaveBeenCalledExactlyOnceWith('/auth/callback?code='+code);
 expect(mocks.exchange).not.toHaveBeenCalled();
 const response=await GET(new Request(origin+mocks.redirect.mock.calls[0][0]));
 expect(mocks.exchange).toHaveBeenCalledExactlyOnceWith(code);
 expect(response.status).toBe(303);expect(response.headers.get('location')).toBe(origin+'/');
 expect(response.headers.get('cache-control')).toContain('no-store');
});
it('PKCE missing verifier/failed exchange stays denied in the existing callback',async()=>{
 await expect(page({code})).rejects.toThrow('NEXT_REDIRECT_FIXTURE');
 mocks.exchange.mockResolvedValue({error:new Error('Synthetic invalid verifier')});
 const response=await GET(new Request(origin+mocks.redirect.mock.calls[0][0]));
 expect(response.headers.get('location')).toBe(origin+'/login?status=oauth-falhou');expect(mocks.clear).toHaveBeenCalledOnce();
});
it('PKCE cannot promote an unconfirmed human through the shared callback',async()=>{
 await expect(page({code})).rejects.toThrow('NEXT_REDIRECT_FIXTURE');mocks.user.mockResolvedValue({id:'synthetic-user',email_confirmed_at:null});
 expect((await GET(new Request(origin+mocks.redirect.mock.calls[0][0]))).headers.get('location')).toBe(origin+'/login?status=oauth-falhou');
});
it.each([['signup','Confirme seu e-mail','/api/auth/confirmar'],['recovery','Escolha uma nova senha','/api/auth/redefinir']])('preserves actual token_hash %s form without PKCE exchange',async(type,heading,endpoint)=>{
 render(await page({token_hash:hash,type}));expect(screen.getByRole('heading',{name:heading})).toBeTruthy();expect(screen.getByRole('form').getAttribute('action')).toBe(endpoint);expect(mocks.redirect).not.toHaveBeenCalled();expect(mocks.exchange).not.toHaveBeenCalled();
});
it.each([
 {},{code:''},{code:'short'},{code:'a'.repeat(513)},{code:'valid_string_with/slash_123456'},
 {code:'https://foreign.invalid/code'},{code:[code,code]},{code,token_hash:hash},{code,type:'signup'},
 {code,error:'access_denied'},{code,error:''},{code,error_description:'native-error'},
 {code,next:'https://foreign.invalid'},{code,redirect_to:'https://foreign.invalid'},
 {token_hash:hash,type:'signup',code},{token_hash:hash,type:'signup',error:'access_denied'},
 {token_hash:hash,type:'signup',next:'//foreign.invalid'},{token_hash:[hash,hash],type:'signup'},
 {token_hash:hash,type:['signup','recovery']},{token_hash:hash,type:'invite'},{token_hash:'short',type:'signup'},
])('rejects invalid, mixed, duplicate, error or foreign return parameters %# before auth',async params=>{
 render(await page(params));expect(screen.getByRole('heading',{name:'Link inválido'})).toBeTruthy();expect(mocks.redirect).not.toHaveBeenCalled();expect(mocks.exchange).not.toHaveBeenCalled();expect(screen.queryByRole('form')).toBeNull();
});
