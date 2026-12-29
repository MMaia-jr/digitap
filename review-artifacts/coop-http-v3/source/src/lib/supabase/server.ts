import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { localConfig } from './config.server';
import { FlowError } from '../auth/flow.server';
export const authCookieOptions={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'};
export async function userClient(){
  const store=await cookies();const {url,key}=localConfig();
  const client=createServerClient(url,key,{
    cookieOptions:{...authCookieOptions,name:'ap-auth'},
    cookies:{getAll:()=>store.getAll(),setAll(values){
      try{
        for(const {name,value,options} of values){store.set(name,value,{...options,...authCookieOptions});}
      }catch(error){
        // Server Components can read cookies but cannot write them. The proxy
        // refreshes the session on the request and persists it on the response.
        if(!(error instanceof Error)||!error.message.startsWith('Cookies can only be modified in a Server Action or Route Handler.'))throw error;
      }
    }},
  });
  // A cookie is a session carrier, not proof that its credential is human.
  // OAuth clients must use their restricted endpoint, never holder APIs.
  const {data,error}=await client.auth.getClaims().catch(()=>{throw new FlowError(503,'Serviço indisponível. Tente novamente.');});
  if(error&&error.name!=='AuthSessionMissingError')throw new FlowError(503,'Serviço indisponível. Tente novamente.');
  if(data?.claims&&Object.hasOwn(data.claims,'client_id'))throw new FlowError(403,'Credencial delegada não autoriza esta interface.');
  return client;
}
export async function clearAuthCookies(){
  const store=await cookies();
  return ()=>{for(const {name} of store.getAll())if(name==='ap-auth'||name.startsWith('ap-auth.')||name==='ap-auth-code-verifier')store.set(name,'',{...authCookieOptions,maxAge:0});};
}
