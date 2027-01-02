import { createServerClient } from '@supabase/ssr';
import { NextResponse,type NextRequest } from 'next/server';
import { appOrigin, betaHosts, betaPreviewOriginMode, localConfig } from './lib/supabase/config.server';
import { authCookieOptions } from './lib/supabase/server';
import { adminClient } from './lib/supabase/admin.server';
import { createAccessDependencies } from './lib/auth/supabase-access.server';
import {workspaceLoginReturn} from './lib/auth/workspace-login-return';
import { personStateForUser } from './lib/auth/person-access.server';
import { dynamicBetaAdmissions, dynamicBetaParticipant, isBetaOwner } from './lib/beta-admissions/admission.server';
import { codexPilotEnabled, codexPilotPath, cooperationMcpEnabled, gptDailyMcpEnabled, gptDailyMcpPath, gptDailyConsentPath, gptDailyMetadataPath } from './lib/discussions/codex-config';
const participantId=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const unavailable=()=>NextResponse.json({message:'Serviço indisponível.'},{status:503,headers:noStore});
const forbidden=()=>NextResponse.json({message:'Acesso indisponível.'},{status:403,headers:noStore});
const betaEntryPages = new Set(['/login','/auth/confirm','/recuperar-acesso','/favicon.ico','/favicon.svg','/branding/digitap-horizontal-approved.png','/coop/README.md']);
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
 const betaDeployment=closedBeta||process.env.APP_ORIGIN===betaPreviewOriginMode||
   betaHosts.some(betaHost=>host===betaHost||requestHost===betaHost);
 const dynamicAdmissions=dynamicBetaAdmissions();
 const admissionMode=process.env.DIGITAP_BETA_ADMISSIONS;
 const participants=(process.env.DIGITAP_BETA_PARTICIPANT_IDS??'').split(',').filter(Boolean);
 if(admissionMode!==undefined&&(!dynamicAdmissions||participants.length>0))return unavailable();
 if(betaDeployment){
   let origin:string;
   try{origin=appOrigin();}catch{return unavailable();}
   if(!closedBeta)return unavailable();
   const betaHost=new URL(origin).host;
   if(requestHost!==betaHost||(forwardedHost!==null&&forwardedHost!==betaHost)){
     return NextResponse.json({message:'Destino não autorizado.'},{status:421,headers:noStore});
   }
   if(process.env.DIGITAP_ACCESS_MODE!=='invite-only'||
      (!dynamicAdmissions&&(participants.length<1||participants.length>5||new Set(participants).size!==participants.length||
      participants.some(id=>!participantId.test(id)))))return unavailable();
   if(path===codexPilotPath&&((request.method==='POST'&&(codexPilotEnabled()||cooperationMcpEnabled()))||(request.method==='GET'&&cooperationMcpEnabled()))){
     // This exact route authenticates an independent, scoped agent credential.
     return NextResponse.next({request,headers:noStore});
   }
   if (path===gptDailyMcpPath || path===gptDailyMetadataPath || path===gptDailyConsentPath) {
     if (!gptDailyMcpEnabled()) return new NextResponse(null,{status:404,headers:noStore});
     if ((path===gptDailyMcpPath && request.method==='POST') ||
         (path===gptDailyMetadataPath && request.method==='GET') ||
         (path===gptDailyConsentPath && ['GET','POST'].includes(request.method))) return NextResponse.next({request,headers:noStore});
     return new NextResponse(null,{status:405,headers:noStore});
   }
   if(path==='/api/beta/coop-ingress' && cooperationMcpEnabled() &&
      (request.method==='GET'||request.method==='POST')){
     // The route records a powerless request; its own host, origin and cookie guards apply.
     return NextResponse.next({request,headers:noStore});
   }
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
       const login=new URL('/login',appOrigin());
       const workspace=workspaceLoginReturn(path+request.nextUrl.search);
       if(workspace)login.searchParams.set('continuar',workspace);
       const redirect=NextResponse.redirect(login);
       redirect.headers.set('Cache-Control',noStore['Cache-Control']);
       return redirect;
     }
     const admitted=dynamicAdmissions?await dynamicBetaParticipant(user.id):participants.includes(user.id);
     if(!admitted)return forbidden();
     if(path==='/api/auth/sair'&&request.method==='POST')return response;
     const account=await createAccessDependencies(client,adminClient()).findAccount(user.id);
     const personalAccount=account?.papel==='publicador'||(account?.papel==='editor'&&isBetaOwner(user.id));
     if(account&&(account.auth_user_id!==user.id||!personalAccount||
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
