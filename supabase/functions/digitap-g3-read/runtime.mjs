import {createRemoteJWKSet,importJWK,jwtVerify,SignJWT} from 'jose';
import {Buffer} from 'node:buffer';
import {timingSafeEqual} from 'node:crypto';
import {Pool} from 'pg';
import {createG3Handler,digest} from './handler.mjs';
import {createG3Postgres} from './postgres.mjs';
import {createG3Mcp} from './mcp.mjs';

const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const slug='/functions/v1/digitap-g3-read';
const disabled=()=>new Response(null,{status:404,headers:{'Cache-Control':'no-store','X-Digitap-G3-Stage':'closed'}});
const publicHttps=value=>{
 const url=new URL(value);
 if(url.protocol!=='https:'||url.username||url.password||url.port||url.search||url.hash||url.href!==value)throw Error('G3_URL');
 return url;
};

function parseJson(value,code){
 try{return JSON.parse(value);}catch{throw Error(code);}
}

export function createRuntime(env,report){
 if(env('G3_ENABLED')!=='true')return disabled;
 const ref=env('G3_BETA_REF');
 if(!/^[a-z]{20}$/.test(ref??'')||ref===env('G3_PRODUCTION_REF')||! /^[a-z]{20}$/.test(env('G3_PRODUCTION_REF')??''))throw Error('G3_PROJECT');
 const origin=`https://${ref}.supabase.co`;
 if(env('SUPABASE_URL')!==origin)throw Error('G3_PROJECT');
 const now=Date.now();
 const until=Date.parse(env('G3_QUALIFICATION_UNTIL')??'');
 const refresh=env('G3_REFRESH_ENABLED');
 const maxWindow=refresh==='true'?24*60*60_000:30*60_000;
 if((refresh!==undefined&&refresh!=='true'&&refresh!=='false')||
    !Number.isFinite(until)||until<=now||until>now+maxWindow)throw Error('G3_WINDOW');
 const issuer=origin+slug;
 const signing=parseJson(env('G3_OIDC_PRIVATE_JWK')??'null','G3_OIDC_KEY');
 if(!signing||signing.kty!=='RSA'||! /^[A-Za-z0-9_-]{8,128}$/.test(signing.kid??'')||
    ![signing.n,signing.e,signing.d].every(value=>typeof value==='string'&&/^[A-Za-z0-9_-]+$/.test(value))||
    Buffer.from(signing.n,'base64url').length<256)throw Error('G3_OIDC_KEY');
 const oidc={
  publicKey:{kid:signing.kid,kty:'RSA',alg:'RS256',use:'sig',n:signing.n,e:signing.e},
  async sign({subject,client,nonce}){
   try{
    const key=await importJWK(signing,'RS256');
    return await new SignJWT(nonce?{nonce}:{})
     .setProtectedHeader({alg:'RS256',kid:signing.kid}).setIssuer(issuer).setSubject(subject).setAudience(client)
     .setIssuedAt().setExpirationTime('60s').sign(key);
   }catch(error){
    report?.({stage:'operation-rejected',category:'cryptography',check:'signing'});
    throw error;
   }
  },
 };
 const configured=parseJson(env('G3_CLIENTS')??'[]','G3_WORK_WINDOW');
 if(!Array.isArray(configured)||configured.length!==1)throw Error('G3_WORK_WINDOW');
 const clients=configured.map(client=>{
  const {id,redirect,holder,clientId,grant}=client??{};
  const start='https://chatgpt.com/oauth/';
  const suffix=/^https:\/\/chatgpt\.com\/oauth\/([A-Za-z0-9_-]{1,128})\/client\.json$/.exec(id)?.[1];
  if(![holder,clientId,grant].every(value=>typeof value==='string'&&uuid.test(value))||
     !(id===start+'client.json'&&redirect==='https://chatgpt.com/connector_platform_oauth_redirect'||
       suffix&&redirect===`https://chatgpt.com/connector/oauth/${suffix}`))throw Error('G3_WORK_BINDING');
  // As in W1, trust only the provisioned client/callback pair and provider JWKS.
  return {id,redirect,holder,clientId,grant,jwks:createRemoteJWKSet(publicHttps(start+'jwks.json'),{timeoutDuration:3000})};
 });
 const raw=env('G3_DB_URL');
 let db;
 try{db=new URL(raw);}catch{throw Error('G3_DATABASE');}
 const endpoint=env('G3_DB_ENDPOINT');
 const ca=env('G3_DB_CA_PEM');
 const role='digitap_g3_edge';
 if(db.protocol!=='postgresql:'||db.username!==`${role}.${ref}`||!db.password||db.port!=='6543'||db.pathname!=='/postgres'||
    db.search||db.hash||db.host!==endpoint||! /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.pooler\.supabase\.com$/.test(db.hostname)||!ca)throw Error('G3_DATABASE');
 // Do not rely on the default Edge DB credential, which may have write privileges.
 const pool=new Pool({connectionString:raw,ssl:{rejectUnauthorized:true,ca,servername:db.hostname},max:2,
  connectionTimeoutMillis:3000,idleTimeoutMillis:5000});
 pool.on('error',()=>{});
 const transaction=async operation=>{
  let sql;
  try{sql=await pool.connect();}catch(error){
   report?.({stage:'operation-rejected',category:'sql',check:'connection'});
   throw error;
  }
  let discard=false;
  try{
   await sql.query('begin isolation level read committed');
   await sql.query("set local statement_timeout='3s'");
   await sql.query("set local lock_timeout='1s'");
   const {rows:[identity]}=await sql.query('select current_user as role');
   if(identity?.role!==role){
    report?.({stage:'operation-rejected',category:'sql',check:'role'});
    throw Error('G3_DATABASE_ROLE');
   }
   const value=await operation(sql);
   await sql.query('commit');
   return value;
  }catch(error){try{await sql.query('rollback');}catch{discard=true;}throw error;}
  finally{sql.release(discard);}
 };
 const authIssuer=origin+'/auth/v1';
 const authKeySet=createRemoteJWKSet(new URL(authIssuer+'/.well-known/jwks.json'),{timeoutDuration:3000});
 const publishable=env('G3_BETA_PUBLISHABLE_KEY');
 if(!publishable?.startsWith('sb_publishable_'))throw Error('G3_PUBLISHABLE_KEY');
 const email=env('G3_SYNTHETIC_HOLDER_EMAIL');
 const generatedHash=env('G3_GENERATED_LINK_HASH');
 const consentDigest=env('G3_GENERATED_CONSENT_SHA256');
 const generated=Boolean(generatedHash||consentDigest);
 if(generated){
  if(! /^[a-zA-Z0-9_-]{32,128}$/.test(generatedHash??'')||! /^[0-9a-f]{64}$/.test(consentDigest??''))throw Error('G3_GENERATED_LINK');
 }else if(typeof email!=='string'||email.length>254||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('G3_HOLDER_EMAIL');
 const native=async(path,body)=>fetch(authIssuer+path,{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000),
  headers:{apikey:publishable,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const verifyHolder=async header=>{
  const token=/^Bearer ([A-Za-z0-9._-]{40,8192})$/.exec(header??'')?.[1];
  if(!token)return null;
  try{
   const {payload}=await jwtVerify(token,authKeySet,{issuer:authIssuer,audience:'authenticated',algorithms:['ES256','RS256'],requiredClaims:['sub','exp','session_id']});
   if(!uuid.test(payload.sub??'')||payload.role!=='authenticated'||Object.hasOwn(payload,'client_id'))return null;
   const response=await fetch(authIssuer+'/user',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(4000),
    headers:{apikey:publishable,authorization:header}});
   const user=response.ok?await response.json():null;
   return user?.id===payload.sub&&user.email_confirmed_at?payload.sub:null;
  }catch{return null;}
 };
 const persistence=createG3Postgres(transaction);
 const confirmNativeSession=async result=>{
  if(!result.ok){await result.body?.cancel();return null;}
  const {access_token:token}=await result.json();
  if(typeof token!=='string')return null;
  const holder=await verifyHolder(`Bearer ${token}`);
  const logout=await fetch(authIssuer+'/logout?scope=local',{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(4000),
   headers:{apikey:publishable,authorization:`Bearer ${token}`}});
  await logout.body?.cancel();
  return logout.ok?holder:null;
 };
 const browser={
  ...(generated?{mode:'generated_link',async verifyGeneratedLink(ticket){
   if(!timingSafeEqual(Buffer.from(digest(ticket),'hex'),Buffer.from(consentDigest,'hex')))return null;
   return confirmNativeSession(await native('/verify',{token_hash:generatedHash,type:'magiclink'}));
  }}:{}),
  async begin(codeChallenge){
   const params=new URLSearchParams({redirect_to:issuer+'/holder/callback'});
   const response=await native('/otp?'+params,{email,create_user:false,code_challenge:codeChallenge,code_challenge_method:'s256'});
   await response.body?.cancel();
   return response.ok;
  },
  async complete(code,verifier){
   return confirmNativeSession(await native('/token?grant_type=pkce',{auth_code:code,code_verifier:verifier}));
  },
 };
 const handle=createG3Handler({issuer,clients,browser,oidc,...persistence,
  refreshUntil:refresh==='true'?until:undefined,routeUntil:until,transportOrigin:`http://${new URL(origin).host}`,observe:report,mcp:createG3Mcp(persistence.read,report)});
 return request=>Date.now()<until?handle(request):disabled();
}
