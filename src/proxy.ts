import { createServerClient } from '@supabase/ssr';
import { NextResponse,type NextRequest } from 'next/server';
import { appOrigin, betaHosts, localConfig } from './lib/supabase/config.server';
import { authCookieOptions } from './lib/supabase/server';
import { adminClient } from './lib/supabase/admin.server';
import { createAccessDependencies } from './lib/auth/supabase-access.server';
import { personStateForUser } from './lib/auth/person-access.server';
const participantId=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const unavailable=()=>NextResponse.json({message:'Serviço indisponível.'},{status:503,headers:noStore});
const forbidden=()=>NextResponse.json({message:'Acesso indisponível.'},{status:403,headers:noStore});
const betaEntryPages = new Set(['/login','/auth/confirm','/recuperar-acesso','/favicon.ico','/favicon.svg','/branding/digitap-horizontal-approved.png']);
const betaEntryActions = new Set(['/api/auth/login','/api/auth/recuperar','/api/auth/redefinir','/api/auth/aceitar-convite']);
const legacyStaticAsset = /\.(?:svg|png|jpg|jpeg|gif|webp)$/;
const noStore = {'Cache-Control':'private, no-store'};

export async function proxy(request:NextRequest){
 const path=request.nextUrl.pathname;
 const host=request.nextUrl.host;
 // Next.js can construct nextUrl from the listener rather than HTTP authority.
 const requestHost=request.headers.get('host');
 const forwardedHost=request.headers.get('x-forwarded-host');
 const closedBeta=process.env.DIGITAP_BETA_PERIMETER==='closed';
 const betaDeployment=closedBeta||betaHosts.some(betaHost=>host===betaHost||requestHost===betaHost);
 const participants=(process.env.DIGITAP_BETA_PARTICIPANT_IDS??'').split(',').filter(Boolean);
 if(betaDeployment){
   let origin:string;
   try{origin=appOrigin();}catch{return unavailable();}
   const betaHost=betaHosts.find(name=>origin===`https://${name}`);
   if(!betaHost)return unavailable();
   if(requestHost!==betaHost||(forwardedHost!==null&&forwardedHost!==betaHost)){
     return NextResponse.json({message:'Destino não autorizado.'},{status:421,headers:noStore});
   }
   if(!closedBeta||process.env.DIGITAP_ACCESS_MODE!=='invite-only'||
      participants.length<1||participants.length>5||new Set(participants).size!==participants.length||
      participants.some(id=>!participantId.test(id)))return unavailable();
   if(path==='/_next/image'||path.startsWith('/_next/image/')){
     return new NextResponse(null,{status:404,headers:noStore});
   }
   if(/^\/(?:api\/)?admin(?:\/|$)/.test(path)||path==='/api/organizacoes')return forbidden();
 }else if(legacyStaticAsset.test(path)||path.startsWith('/_next/image')||path.startsWith('/favicon.ico')){
   return NextResponse.next({request});
 }
 const betaEntry=((request.method==='GET'||request.method==='HEAD')&&betaEntryPages.has(path))
   ||(request.method==='POST'&&betaEntryActions.has(path));
 let response=NextResponse.next({request});response.headers.set('Cache-Control','private, no-store');
 try{
   const {url,key}=localConfig();
   const client=createServerClient(url,key,{cookieOptions:{...authCookieOptions,name:'ap-auth'},cookies:{
     getAll:()=>request.cookies.getAll(),setAll(values,headers){
       for(const {name,value} of values)request.cookies.set(name,value);
       response=NextResponse.next({request});
       for(const {name,value,options} of values)response.cookies.set(name,value,{...options,...authCookieOptions});
       for(const [key,value] of Object.entries(headers))response.headers.set(key,value);
       response.headers.set('Cache-Control','private, no-store');
     },
   }});
   const {data,error}=await client.auth.getUser();
   if(closedBeta&&!betaEntry){
     if(error&&![400,401,403].includes(error.status??0))throw error;
     const user=data?.user;
     if(error||!user?.id||!user.email_confirmed_at){
       if(path.startsWith('/api/')||!['GET','HEAD'].includes(request.method)){
         return NextResponse.json({message:'Autenticação necessária.'},{status:401,headers:noStore});
       }
       const redirect=NextResponse.redirect(new URL('/login',appOrigin()));
       redirect.headers.set('Cache-Control',noStore['Cache-Control']);
       return redirect;
     }
     if(!participants.includes(user.id))return forbidden();
     if(path==='/api/auth/sair'&&request.method==='POST')return response;
     const account=await createAccessDependencies(client,adminClient()).findAccount(user.id);
     if(account&&(account.auth_user_id!==user.id||account.papel!=='publicador'||
         account.situacao!=='ativa'||account.organizacao_id!==null))return forbidden();
     const onboarding=(path==='/cadastro/pessoa-fisica/completar'&&['GET','HEAD'].includes(request.method))
       ||(path==='/api/auth/completar-pf'&&request.method==='POST');
     if(!onboarding){
       if(!account||!(await personStateForUser(user.id)).person)return forbidden();
     }
   }
 }catch{
   if(closedBeta&&!betaEntry)return unavailable();
   // Entry points and other environments keep their existing route-level checks.
 }
 return response;
}
// Public pages also render AppHeader, which reads the authenticated viewer.
export const config={matcher:['/((?!_next/static/).*)']};
