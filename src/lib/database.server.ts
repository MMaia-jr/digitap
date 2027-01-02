import 'server-only';
import { qualificationIngress, qualifyDetailTransaction } from './sql-tls-observation.mjs';import { Pool,type PoolClient,type PoolConfig } from 'pg';
import { isIP } from 'node:net';
import { X509Certificate } from 'node:crypto';
import { userClient } from './supabase/server';
export type Sql=Pick<PoolClient,'query'>;
export type Transaction=<T>(operation:(client:Sql)=>Promise<T>)=>Promise<T>;
let pool:Pool|undefined;
let cooperationPool:Pool|undefined;
function invalidConfig():never{throw new Error('Configuração PostgreSQL indisponível ou não autorizada.');}
function safeUrlSummary(raw:string|undefined):unknown{
 if(raw===undefined)return {present:false};
 try{
  const url=new URL(raw);
  return {present:true,valid:true,protocol:url.protocol,username:url.username,host:url.hostname,port:url.port,path:url.pathname,query:url.search.length>0,hash:url.hash.length>0,passwordLength:url.password.length};
 }catch{return {present:true,valid:false,length:raw.length,hasWhitespace:/\s/.test(raw),hasQuery:hraw(raw,'?'),hasHash:hraw(raw,'#')};
 }
}
function hraw(raw:string,char:string){return raw.includes(char);}
function safeEndpointSummary(raw:string|undefined):unknown{
 if(raw===undefined)return {present:false};
 try{const url=new URL(raw);return {present:true,valid:true,protocol:url.protocol,host:url.hostname,port:url.port,path:url.pathname,query:url.search.length>0,hash:url.hash.length>0};}catch{return {present:true,valid:false,length:raw.length};}
}
function sanitizeError(error:unknown):string{
 const text=error instanceof Error?error.message:String(error);
 return text.replace(/:\/\/[^/\s@]+@/g,'://***@').slice(0,1200);
}
function coopUrl():string|undefined{return process.env.DIGITAP_COOP_DB_URL_OVERRIDE ?? process.env.DIGITAP_COOP_DB_URL;}
function logCoopDbConfig():void{
 const raw=coopUrl();
 const allowed=process.env.SUPABASE_DB_ALLOWED_ENDPOINT;
 console.error('[coop-db] config',{url:safeUrlSummary(raw),allowed:safeEndpointSummary(allowed),caPresent:process.env.SUPABASE_DB_CA_PEM!==undefined,caLength:process.env.SUPABASE_DB_CA_PEM?.length??0,production:process.env.NODE_ENV==='production',override:process.env.DIGITAP_COOP_DB_URL_OVERRIDE!==undefined});
}
function databaseConfig(cooperation=false):PoolConfig{
 // Never retain URL parser errors: their input property can contain credentials.
 try{
  const raw=cooperation?coopUrl():process.env.SUPABASE_DB_URL;
  if(!raw||raw!==raw.trim()||/[\s?#]/.test(raw))return invalidConfig();
  const url=new URL(raw);
  if(!['postgres:','postgresql:'].includes(url.protocol)||!url.username||!url.password||!url.hostname||!url.port||url.pathname==='/'||!url.pathname||url.search||url.hash)return invalidConfig();
  if(cooperation){
   const login=decodeURIComponent(url.username);
   if(process.env.NODE_ENV==='production'&&url.hostname.toLowerCase().endsWith('.pooler.supabase.com')){
    const publicUrl=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL??'');
    const reference=/^([a-z0-9]{20})\.supabase\.co$/.exec(publicUrl.hostname)?.[1];
    if(publicUrl.protocol!=='https:'||publicUrl.username||publicUrl.password||publicUrl.port||
       publicUrl.pathname!=='/'||publicUrl.search||publicUrl.hash||!reference||
       login!==`digitap_beta_coop.${reference}`)return invalidConfig();
   }else if(login!=='digitap_beta_coop')return invalidConfig();
  }
  // pg decodes these values after parsing. Validate encoding before constructing Pool.
  for(const value of [url.username,url.password,url.pathname])decodeURIComponent(value);
  const options:PoolConfig={connectionString:raw,max:4,idleTimeoutMillis:5000,connectionTimeoutMillis:3000};
  if(process.env.NODE_ENV!=='production'){
   if(url.hostname!=='127.0.0.1'||url.port!==(process.env.DIGITAP_LOCAL_PROFILE==='mvp01'?'59652':process.env.DIGITAP_LOCAL_PROFILE==='convergencia01'?'58652':process.env.DIGITAP_LOCAL_PROFILE==='com01'?'56252':'57652')||url.pathname!=='/postgres'||(!cooperation&&url.username!=='postgres'))return invalidConfig();
  }else{
   const allowed=process.env.SUPABASE_DB_ALLOWED_ENDPOINT;
   if(!allowed||allowed!==allowed.trim()||/[\s?#]/.test(allowed))return invalidConfig();
   const endpoint=new URL(allowed);
   if(endpoint.protocol!=='postgresql:'||endpoint.username||endpoint.password||!endpoint.port||endpoint.search||endpoint.hash||endpoint.pathname==='/'||!endpoint.pathname)return invalidConfig();
   const host=url.hostname.toLowerCase();
   // Only explicit DNS endpoints: no IP literals, encoded hosts, local names or
   // numeric/hex loopback aliases. DNS resolution itself is not performed here.
   const labels=host.split('.');
   if(isIP(host.replace(/^\[|\]$/g,''))||labels.length<2||labels.some(label=>! /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label))||! /^[a-z]+$/.test(labels[labels.length-1])||labels.some(label=>['localhost','local','localdomain','internal'].includes(label)))return invalidConfig();
   if(host!==endpoint.hostname.toLowerCase()||url.port!==endpoint.port||url.pathname!==endpoint.pathname)return invalidConfig();
   const ca=process.env.SUPABASE_DB_CA_PEM;
   if(ca!==undefined&&(!/^-----BEGIN CERTIFICATE-----\r?\n[A-Za-z0-9+/=\r\n]+-----END CERTIFICATE-----$/.test(ca.trim())||!new X509Certificate(ca).ca))return invalidConfig();
   options.ssl={rejectUnauthorized:true,...(ca!==undefined?{ca}:{})};
  }
  return options;
 }catch{return invalidConfig();}
}
function databasePool(){
 const options=databaseConfig();
 if(!pool){
  try{pool=new Pool(options);}catch{return invalidConfig();}
  pool.on('error',()=>{/* Requests fail safely; never log connection credentials. */});
 }
 return pool;
}
function agentDatabasePool(){
 const options=databaseConfig(true);
 if(!cooperationPool){
  try{cooperationPool=new Pool(options);}catch{return invalidConfig();}
  cooperationPool.on('error',()=>{/* Requests fail safely; never log connection credentials. */});
 }
 return cooperationPool;
}

export const withTransaction:Transaction=async operation=>{
 const client=await databasePool().connect();let discard=false;
 try{
  await client.query('begin');await client.query("set local statement_timeout='5s'");await client.query("set local lock_timeout='3s'");
  const result=await operation(client);await client.query('commit');return result;
 }catch(error){try{await client.query('rollback');}catch{discard=true;}throw error;}
 finally{client.release(discard);}
};
export const withCooperationTransaction:Transaction=async operation=>{
 logCoopDbConfig();
 let client:PoolClient;
 try{
  client=await agentDatabasePool().connect();
 }catch(error){
  console.error('[coop-db] connect failed',{config:safeUrlSummary(coopUrl()),allowed:safeEndpointSummary(process.env.SUPABASE_DB_ALLOWED_ENDPOINT),error:sanitizeError(error)});
  throw error;
 }
 let discard=false;
 try{
  await client.query('begin');await client.query("set local statement_timeout='30s'");await client.query("set local lock_timeout='5s'");
  const {rows:[role]}=await client.query<{
   session_user:string;current_user:string;rolsuper:boolean;rolbypassrls:boolean;
  }>(`select session_user,current_user,r.rolsuper,r.rolbypassrls
      from pg_catalog.pg_roles r where r.rolname=current_user`);
  if(role?.session_user!=='digitap_beta_coop'||role.current_user!=='digitap_beta_coop'||
     role.rolsuper||role.rolbypassrls)throw invalidConfig();
  const result=await operation(client);await client.query('commit');return result;
 }catch(error){try{await client.query('rollback');}catch{discard=true;}console.error('[coop-db] transaction failed',{config:safeUrlSummary(coopUrl()),allowed:safeEndpointSummary(process.env.SUPABASE_DB_ALLOWED_ENDPOINT),error:sanitizeError(error)});throw error;}
 finally{client.release(discard);}
};
export async function closeDatabasePool(){
 if(pool){const closing=pool;pool=undefined;await closing.end();}
 if(cooperationPool){const closing=cooperationPool;cooperationPool=undefined;await closing.end();}
}

// Used only by the protected deployment's one synthetic activity-detail probe.
export function protectedDetailTransaction(request: Request, id: string, confirmRaw:()=>void, confirmCommit:()=>void): Transaction | undefined {
 const env = process.env;
 const ingress = qualificationIngress(request,env);
 if (env.VERCEL !== '1' || env.VERCEL_PROJECT_ID !== 'prj_4VYoWBzr1DrF52gD67qTxzL1Lcma' ||
     !ingress ||
     !env.DIGITAP_QUALIFICATION_DETAIL_ID || id !== env.DIGITAP_QUALIFICATION_DETAIL_ID) return;
 const expected = {
  hostname:env.DIGITAP_QUALIFICATION_SQL_HOST,
  routingUser:env.DIGITAP_QUALIFICATION_SQL_ROUTING_USER,
  database:env.DIGITAP_QUALIFICATION_SQL_DATABASE,
  sessionRole:env.DIGITAP_QUALIFICATION_SQL_SESSION_ROLE,
  currentRole:env.DIGITAP_QUALIFICATION_SQL_CURRENT_ROLE,
  marker:env.DIGITAP_QUALIFICATION_SQL_MARKER,
 };
 return async operation => {
  let participant: string | null = null;
  if (ingress === 'closed') {
   const {data,error} = await (await userClient()).auth.getUser();
   const allowed = (env.DIGITAP_BETA_PARTICIPANT_IDS ?? '').split(',').filter(Boolean);
   if (error || !data.user?.email_confirmed_at || !allowed.includes(data.user.id)) {
    throw new Error('Beta SQL/TLS qualification refused');
   }
   participant = data.user.id;
  }
  const client = await databasePool().connect();
  let confirmed = false;
  try {
   const { result } = await qualifyDetailTransaction({
    client, expected, branch:'detail',
    detail:async (sql:Sql) => {
     const detail = await operation(sql);
     confirmRaw();
     return detail;
    },
    readMarker:async (sql:Sql) => {
     const {rows} = await sql.query<{ marker:string }>(
      `select system_identifier::text as marker from pg_catalog.pg_control_system()
       where $1::uuid is null or exists (
        select 1 from public.contas_acesso c join public.pessoas_fisicas p on p.conta_id=c.id
        where c.auth_user_id=$1 and c.situacao='ativa' and c.papel='publicador' and c.organizacao_id is null
       )`,[participant]);
     return rows[0]?.marker;
    },
   });
   confirmed = true;
   confirmCommit();
   return result;
  } finally {
   client.release(!confirmed);
  }
 };
}
