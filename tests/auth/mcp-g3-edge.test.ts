import {expect,it} from 'vitest';
import {createHash,generateKeyPairSync,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Pool} from 'pg';
import {chromium} from '@playwright/test';
import {discoverAuthorizationServerMetadata,discoverOAuthProtectedResourceMetadata} from '@modelcontextprotocol/client';
import {exportJWK,generateKeyPair,SignJWT} from 'jose';
import {createLocalJWKSet,jwtVerify} from 'jose';
import {createG3Handler} from '../../supabase/functions/digitap-g3-read/handler.mjs';
import {createG3Mcp} from '../../supabase/functions/digitap-g3-read/mcp.mjs';
import {createG3Postgres} from '../../supabase/functions/digitap-g3-read/postgres.mjs';
import {createRuntime} from '../../supabase/functions/digitap-g3-read/runtime.mjs';
import {emissionSnapshotSql,oauthGrowthSql,qualificationEvents,verifyBudget,verifyRevocation} from '../../operations/dog-e02/g3-qualification-evidence.mjs';

const issuer='https://beta.example/functions/v1/digitap-g3-read';
const resource=issuer+'/mcp';
async function rpcBody(response:Response){
 const text=await response.text();
 return JSON.parse(text.startsWith('event:')?text.split('\n').find(line=>line.startsWith('data: '))!.slice(6):text);
}
type TokenPair={access_token:string;refresh_token:string;expires_in:number};
const client={id:'https://chatgpt.com/oauth/client.json',redirect:'https://chatgpt.com/connector_platform_oauth_redirect',
 holder:randomUUID(),clientId:randomUUID(),grant:randomUUID()};

it('accepts one privately issued consent link in the originating browser without SMTP or exposing a native token',async()=>{
 let pending:Record<string,unknown>|null=null, key='', stage='pending', nativeVerifications=0;
 const ticket='t'.repeat(43);
 const service=createG3Handler({issuer,clients:[client],liveGrant:async()=>true,
  browser:{mode:'generated_link',async begin(){return true;},async complete(){return null;},
   async verifyGeneratedLink(proof:string){if(proof!==ticket)return null;nativeVerifications++;return client.holder;}},
  storage:{async reserveMail(){return true;},async create(id:string,state:Record<string,unknown>){key=id;pending=state;},
   async lookup(id:string){return id===key?{...pending,stage}:null;},
   async approve(id:string,holder:string){if(id!==key||holder!==client.holder||stage!=='pending')return false;stage='approved';return true;},
   async issueCode(){if(stage!=='approved')return null;stage='used';return pending;}},mcp:async()=>new Response(null)});
 const q=new URLSearchParams({client_id:client.id,redirect_uri:client.redirect,resource,response_type:'code',state:'work-state',
  scope:'read_private_memory',code_challenge_method:'S256',code_challenge:'x'.repeat(43)});
 const start=await service(new Request(issuer+'/authorize?'+q));
 expect(await start.text()).toContain('sem envio de e-mail');
 const cookie=start.headers.get('set-cookie')!.split(';')[0];
 const url=issuer+'/holder/callback?ticket='+ticket;
 expect((await service(new Request(url))).status).toBe(403);
 expect((await service(new Request(url+'&code=unrelated',{headers:{cookie}}))).status).toBe(403);
 expect(nativeVerifications).toBe(0);
 const result=await service(new Request(url,{headers:{cookie}}));
 expect(result.status).toBe(303);
 expect(new URL(result.headers.get('location')!).searchParams.get('state')).toBe('work-state');
 expect(result.headers.get('location')).not.toContain(ticket);
 expect((await service(new Request(url,{headers:{cookie}}))).status).toBe(403);
 expect(nativeVerifications).toBe(1);
});

it('completes holder consent with a browser cookie and server-side PKCE, without sending tokens through the browser',async()=>{
 let state:Record<string,unknown>={},id='',challenge='';
 const nativeCode=randomUUID();
 const service=createG3Handler({issuer,clients:[client],liveGrant:async()=>true,
  browser:{async begin(value:string){challenge=value;return true;},async complete(code:string,verifier:string){
   return code===nativeCode&&createHash('sha256').update(verifier).digest('base64url')===challenge?client.holder:null;
  }},
  storage:{async create(key:string,value:Record<string,unknown>){id=key;state=value;},
   async reserveMail(){return true;},async lookup(key:string){return key===id?state:null;},
   async approve(key:string,holder:string){if(key!==id||holder!==client.holder||state.stage!=='pending')return false;state.stage='approved';return true;},
   async issueCode(key:string){if(key!==id||state.stage!=='approved')return null;state.stage='used';return state;}},
  verifyHolder:async()=>{throw Error('browser must not post a bearer');},mcp:async()=>new Response(null)});
 const q=new URLSearchParams({client_id:client.id,redirect_uri:client.redirect,resource,response_type:'code',state:'work-state',
  scope:'read_private_memory',code_challenge_method:'S256',code_challenge:'x'.repeat(43)});
 const launch=await service(new Request(issuer+'/authorize?'+q));
 expect(launch.status).toBe(200);
 const cookie=launch.headers.get('set-cookie')!;
 expect(cookie).toContain('HttpOnly');expect(cookie).toContain('Secure');
 expect(await launch.text()).not.toContain(cookie.split(';')[0].split('=')[1]);
 const url=issuer+'/holder/callback?code='+nativeCode;
 expect((await service(new Request(url))).status).toBe(403);
 const wrongBrowser=await service(new Request(url,{headers:{cookie:cookie.split('=')[0]+'='+'a'.repeat(43)+'.'+'b'.repeat(43)}}));
 expect(wrongBrowser.status).toBe(403);
 const callback=await service(new Request(url,{headers:{cookie:cookie.split(';')[0]}}));
 expect(callback.status).toBe(303);
 const target=new URL(callback.headers.get('location')!);
 expect(target.href).not.toContain(nativeCode);
 expect(target.searchParams.get('iss')).toBe(issuer);
 expect(target.searchParams.get('state')).toBe('work-state');
 expect((await service(new Request(url,{headers:{cookie:cookie.split(';')[0]}}))).status).toBe(403);
 if(process.env.DIGITAP_G3_BROWSER==='1'){
  const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,env:{PATH:process.env.PATH??''}});
  try{
   const context=await browser.newContext({serviceWorkers:'block'});
   let workCallback:string|undefined;
   await context.route('**/*',async route=>{
    const req=route.request();
    if(req.url().startsWith(client.redirect+'?'))return route.fulfill({status:200,body:'Work callback fixture'});
    if(!req.url().startsWith(issuer+'/'))return route.abort();
    const response=await service(new Request(req.url(),{method:req.method(),headers:await req.allHeaders()}));
    if(response.status===303){
     // Do not follow a synthetic callback on the network. Preserve browser cookie handling.
     workCallback=response.headers.get('location')??undefined;
     const headers=new Headers(response.headers);
     headers.delete('location');
     return route.fulfill({status:200,headers:Object.fromEntries(headers),body:'Consent callback captured'});
    }
    return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});
   });
   const page=await context.newPage();
   await page.goto(issuer+'/authorize?'+q,{waitUntil:'domcontentloaded',timeout:8000});
   expect(await page.locator('body').innerText()).toContain('Clique no link');
   const stored=(await context.cookies()).find(value=>value.name==='__Secure-digitap-g3-consent');
   expect(stored).toMatchObject({httpOnly:true,secure:true,sameSite:'Lax'});
   expect(await page.evaluate(()=>document.cookie)).toBe('');
   // Represents opening the mail link in the same browser. Native mail/GoTrue are synthetic here.
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:8000});
   expect(workCallback).toBeDefined();
   expect(new URL(workCallback!).origin).toBe(new URL(client.redirect).origin);
   expect(new URL(workCallback!).searchParams.get('state')).toBe('work-state');
   expect(workCallback).not.toContain(nativeCode);
   expect((await context.cookies()).some(value=>value.name==='__Secure-digitap-g3-consent')).toBe(false);
  }finally{await browser.close();}
 }
},20000);

it('discovers the exact issuer after both out-of-prefix gateway paths return 404',async()=>{
 const keys=await generateKeyPair('RS256',{extractable:true});
 const publicKey={...await exportJWK(keys.publicKey),kid:'issuer-discovery-fixture'};
 const service=createG3Handler({issuer,clients:[],storage:{},liveGrant:async()=>false,mcp:async()=>new Response(null),
  oidc:{publicKey}});
 const visited:string[]=[];
 const send:typeof fetch=async (input,init)=>{
  const request=new Request(input,init);
  visited.push(new URL(request.url).pathname);
  return service(request);
 };
 const anon=await service(new Request(resource,{method:'POST'}));
 const resourceMetadataUrl=/resource_metadata="([^"]+)"/.exec(anon.headers.get('WWW-Authenticate')??'')?.[1];
 expect(resourceMetadataUrl).toBeDefined();
 const prm=await discoverOAuthProtectedResourceMetadata(resource,{resourceMetadataUrl},send);
 expect(prm.resource).toBe(resource);
 const metadata=await discoverAuthorizationServerMetadata(prm.authorization_servers![0],{fetchFn:send});
 expect(metadata).toMatchObject({issuer,token_endpoint:issuer+'/token',token_endpoint_auth_methods_supported:['private_key_jwt'],jwks_uri:issuer+'/jwks'});
 expect(await (await service(new Request(issuer+'/jwks'))).json()).toEqual({keys:[publicKey]});
 const path=new URL(issuer).pathname;
 expect(visited).toEqual([path+'/.well-known/oauth-protected-resource','/.well-known/oauth-authorization-server'+path,
  '/.well-known/openid-configuration'+path,path+'/.well-known/openid-configuration']);
});

const edgeSlugPath='/digitap-g3-read';
const canonicalOrigin=new URL(issuer).origin;
const routingService=()=>createG3Handler({issuer,clients:[],storage:{},liveGrant:async()=>false,
 mcp:async()=>{throw Error('anonymous discovery reached the data handler');}});

it('serves resource discovery when Edge strips /functions/v1 and keeps the advertised resource canonical',async()=>{
 const response=await routingService()(new Request(canonicalOrigin+edgeSlugPath+'/.well-known/oauth-protected-resource',{
  headers:{'X-Forwarded-Host':'other.invalid','X-Forwarded-Proto':'http'},
 }));
 expect(response.status).toBe(200);
 expect(response.headers.get('X-Digitap-G3-Stage')).toBe('resource-metadata');
 expect(response.headers.get('X-Digitap-G3-Path-Form')).toBe('edge-slug');
 expect(response.headers.get('Cache-Control')).toBe('no-store');
 expect(await response.json()).toMatchObject({resource,authorization_servers:[issuer]});
 const canonical=await routingService()(new Request(issuer+'/.well-known/oauth-protected-resource'));
 expect(canonical.headers.get('X-Digitap-G3-Path-Form')).toBe('canonical');
});

it('serves authorization-server metadata from the internal slug but advertises only canonical endpoints',async()=>{
 const response=await routingService()(new Request(canonicalOrigin+edgeSlugPath+'/.well-known/openid-configuration'));
 expect(response.status).toBe(200);
 expect(response.headers.get('X-Digitap-G3-Stage')).toBe('issuer-metadata');
 expect(response.headers.get('Cache-Control')).toBe('no-store');
 expect(await response.json()).toMatchObject({issuer,authorization_endpoint:issuer+'/authorize',token_endpoint:issuer+'/token'});
});

it('returns the MCP challenge for the internal slug without exposing the catalogue',async()=>{
 const response=await routingService()(new Request(canonicalOrigin+edgeSlugPath+'/mcp',{method:'POST'}));
 expect(response.status).toBe(401);
 expect(response.headers.get('X-Digitap-G3-Stage')).toBe('mcp-challenge');
 expect(response.headers.get('Cache-Control')).toBe('no-store');
 expect(response.headers.get('WWW-Authenticate')).toBe(`Bearer resource_metadata="${issuer}/.well-known/oauth-protected-resource", scope="read_private_memory"`);
 expect((await response.json()).error).toBe('invalid_token');
});

it('accepts the internal authorize path while keeping the external audience mandatory',async()=>{
 let grantsChecked=0;
 const service=createG3Handler({issuer,clients:[client],storage:{},liveGrant:async()=>{grantsChecked++;return false;},
  mcp:async()=>{throw Error('unexpected data handler');}});
 const q=new URLSearchParams({client_id:client.id,redirect_uri:client.redirect,resource:canonicalOrigin+edgeSlugPath+'/mcp',
  response_type:'code',state:'routing-probe',scope:'read_private_memory',code_challenge_method:'S256',code_challenge:'x'.repeat(43)});
 const path=canonicalOrigin+edgeSlugPath+'/authorize?';
 expect((await service(new Request(path+q))).status).toBe(400);
 expect(grantsChecked).toBe(0);
 q.set('resource',resource);
 expect((await service(new Request(path+q))).status).toBe(403);
 expect(grantsChecked).toBe(1);
});

it('rejects other paths and origins without letting forwarded headers decide the public origin',async()=>{
 const service=routingService();
 const otherOrigin=await service(new Request('http://functions:9000'+edgeSlugPath+'/mcp',{method:'POST',
  headers:{'X-Forwarded-Host':new URL(issuer).host,'X-Forwarded-Proto':'https'}}));
 expect(otherOrigin.status).toBe(404);
 expect(otherOrigin.headers.get('X-Digitap-G3-Stage')).toBe('origin-rejected');
 for(const path of ['/mcp','/digitap-mcp/mcp','/digitap-g3-read-extra/mcp','/digitap-g3-read%2fmcp']){
  const response=await service(new Request(canonicalOrigin+path,{method:'POST'}));
  expect(response.status).toBe(404);
  expect(response.headers.get('X-Digitap-G3-Stage')).toBe('path-rejected');
  expect(response.headers.has('WWW-Authenticate')).toBe(false);
 }
});

it('starts closed and rejects enabling the production project',async()=>{
 const ref='abcdefghijklmnopqrst';
 const closed=await createRuntime(()=>undefined)(new Request(issuer+'/.well-known/oauth-protected-resource'));
 expect(closed.status).toBe(404);
 expect(closed.headers.get('X-Digitap-G3-Stage')).toBe('closed');
 expect(closed.headers.get('Cache-Control')).toBe('no-store');
 const config:Record<string,string>={G3_ENABLED:'true',G3_BETA_REF:ref,G3_PRODUCTION_REF:ref};
 expect(()=>createRuntime((name:string)=>config[name])).toThrow('G3_PROJECT');
 config.G3_PRODUCTION_REF='tsrqponmlkjihgfedcba';
 config.SUPABASE_URL=`https://${ref}.supabase.co`;
 expect(()=>createRuntime((name:string)=>config[name])).toThrow('G3_WINDOW');
});

function edgeBootConfig():Record<string,string>{
 const ref='abcdefghijklmnopqrst';
 const endpoint='fixture.pooler.supabase.com:6543';
 const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,
  privateKeyEncoding:{format:'jwk'},publicKeyEncoding:{format:'jwk'}});
 return {
  G3_ENABLED:'true',G3_BETA_REF:ref,G3_PRODUCTION_REF:'tsrqponmlkjihgfedcba',
  SUPABASE_URL:`https://${ref}.supabase.co`,G3_QUALIFICATION_UNTIL:new Date(Date.now()+29*60_000).toISOString(),
  G3_OIDC_PRIVATE_JWK:JSON.stringify({...privateKey,kid:'fixture-rsa'}),
  G3_CLIENTS:JSON.stringify([{...client,id:'https://chatgpt.com/oauth/fixture/client.json',
   redirect:'https://chatgpt.com/connector/oauth/fixture'}]),
  G3_DB_URL:`postgresql://digitap_g3_edge.${ref}:fixture-only@${endpoint}/postgres`,
  G3_DB_ENDPOINT:endpoint,G3_DB_CA_PEM:'fixture-only',G3_BETA_PUBLISHABLE_KEY:'sb_publishable_fixture',
  G3_SYNTHETIC_HOLDER_EMAIL:'g3-draft-discovery@example.invalid',
 };
}

it('boots without Node Buffer and advertises canonical OAuth through the pinned HTTP Edge transport',async()=>{
 const config=edgeBootConfig();
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'Buffer')!;
 let handle;
 try{
  Object.defineProperty(globalThis,'Buffer',{configurable:true,value:undefined});
  handle=createRuntime((name:string)=>config[name]);
 }finally{Object.defineProperty(globalThis,'Buffer',descriptor);}
 const canonical=config.SUPABASE_URL+'/functions/v1/digitap-g3-read';
 const internal='http://'+new URL(config.SUPABASE_URL).host+'/digitap-g3-read';
 const metadata=await handle(new Request(internal+'/.well-known/oauth-protected-resource'));
 expect(metadata.status).toBe(200);
 expect(await metadata.json()).toMatchObject({resource:canonical+'/mcp',authorization_servers:[canonical]});
 const oidc=await handle(new Request(internal+'/.well-known/openid-configuration'));
 expect(oidc.status).toBe(200);
 expect(await oidc.json()).toMatchObject({issuer:canonical,jwks_uri:canonical+'/jwks'});
 const anonymous=await handle(new Request(internal+'/mcp',{method:'POST'}));
 expect(anonymous.status).toBe(401);
 expect(anonymous.headers.get('www-authenticate')).toContain(`resource_metadata="${canonical}/.well-known/oauth-protected-resource"`);
 const foreign=await handle(new Request('http://functions:9000/digitap-g3-read/mcp',{method:'POST',
  headers:{'X-Forwarded-Host':new URL(config.SUPABASE_URL).host,'X-Forwarded-Proto':'https'}}));
 expect(foreign.status).toBe(404);
 expect(foreign.headers.get('x-digitap-g3-stage')).toBe('origin-rejected');
});

it('admits a 24-hour runtime only with explicit rotation and still closes at the absolute deadline',async()=>{
 const config=edgeBootConfig();
 config.G3_QUALIFICATION_UNTIL=new Date(Date.now()+24*60*60_000).toISOString();
 expect(()=>createRuntime((name:string)=>config[name])).toThrow('G3_WINDOW');
 config.G3_REFRESH_ENABLED='true';
 const handle=createRuntime((name:string)=>config[name]);
 const metadata=new Request(config.SUPABASE_URL+'/digitap-g3-read/.well-known/oauth-authorization-server');
 expect(await (await handle(metadata)).json()).toMatchObject({grant_types_supported:['authorization_code','refresh_token']});
 config.G3_QUALIFICATION_UNTIL=new Date(Date.now()+24*60*60_000+10_000).toISOString();
 expect(()=>createRuntime((name:string)=>config[name])).toThrow('G3_WINDOW');
 const original=Date.now;
 config.G3_QUALIFICATION_UNTIL=new Date(original()+60_000).toISOString();
 const nearEnd=createRuntime((name:string)=>config[name]);
 try{
  Date.now=()=>Date.parse(config.G3_QUALIFICATION_UNTIL);
  expect((await nearEnd(metadata)).status).toBe(404);
 }finally{Date.now=original;}
});

it('records only fixed diagnostics for configuration, Beta identity, crypto, SQL and module failures',async()=>{
 const {bootG3}=await import('../../supabase/functions/digitap-g3-read/boot.mjs');
 const config=edgeBootConfig();
 const marker='fixture-never-log-this';
 const cases=[
  [{G3_CLIENTS:marker},'configuration','clients'],
  [{SUPABASE_URL:marker},'beta-identity','project'],
  [{G3_OIDC_PRIVATE_JWK:marker},'cryptography','signing-key'],
  [{G3_DB_URL:marker},'sql','configuration'],
 ] as const;
 const reports:unknown[]=[];
 const report=(result:unknown)=>reports.push(result);
 const load=async()=>({createRuntime});
 const request=new Request(issuer+'/mcp',{method:'POST'});
 for(const [patch,category,check] of cases){
  const env:Record<string,string>={...config,...patch};
  const handle=await bootG3((name:string)=>env[name],load,report);
  const response=await handle(request);
  expect(response.status).toBe(503);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(response.headers.get('X-Digitap-G3-Stage')).toBe('boot-rejected');
  expect(await response.text()).toBe('');
  expect(reports.at(-1)).toEqual({stage:'boot-rejected',category,check});
 }
 const broken=await bootG3((name:string)=>config[name],async()=>{throw Error(marker);},report);
 expect((await broken(request)).status).toBe(503);
 expect(reports.at(-1)).toEqual({stage:'boot-rejected',category:'deno-dependencies',check:'module-load'});
 const unavailable=await bootG3((name:string)=>config[name],async()=>({createRuntime(){throw Error(marker);}}),report);
 expect((await unavailable(request)).status).toBe(503);
 expect(reports.at(-1)).toEqual({stage:'boot-rejected',category:'runtime',check:'initialization'});
 expect(JSON.stringify(reports)).not.toContain(marker);
 const closed=await bootG3(()=>undefined,async()=>{throw Error(marker);},report);
 expect((await closed(request)).status).toBe(404);
 expect(reports).toHaveLength(6);
});

it('requires holder consent and signed client authentication, persists across workers and refuses cross-audience and revoked access',async()=>{
 const keys=await generateKeyPair('RS256',{extractable:true});
 const serverKeys=await generateKeyPair('RS256',{extractable:true});
 const serverPublic={...await exportJWK(serverKeys.publicKey),kid:'issuer-fixture'};
 const jwks=createLocalJWKSet({keys:[{...await exportJWK(keys.publicKey),kid:'fixture'}]});
 const entries=new Map<string,Record<string,unknown>>(), replay=new Set<string>();
 let revoked=false;
 let authenticatedReads=0;
 const storage={
  async create(id:string,data:Record<string,unknown>){entries.set(id,data);},
  async approve(id:string,holder:string){const x=entries.get(id);if(!x||x.holder!==holder||x.stage!=='pending')return false;x.stage='approved';return true;},
  async issueCode(id:string,code:string){const x=entries.get(id);if(!x||x.stage!=='approved')return null;entries.delete(id);entries.set(code,{...x,stage:'code'});return x;},
  async exchange(code:string,expected:Record<string,unknown>,assertion:string,token:string){const x=entries.get(code);
   if(!x||replay.has(assertion)||Object.entries(expected).some(([k,v])=>x[k]!==v))return false;
   replay.add(assertion);entries.delete(code);entries.set(token,{...x,stage:'access'});return true;},
  async lookup(token:string){return entries.get(token)??null;},
 };
 const newWorker=()=>createG3Handler({issuer,clients:[{...client,jwks}],storage,
  oidc:{publicKey:serverPublic,sign:({subject,client:audience,nonce}:{subject:string;client:string;nonce:string})=>
   new SignJWT({nonce}).setProtectedHeader({alg:'RS256',kid:'issuer-fixture'}).setIssuer(issuer).setAudience(audience)
    .setSubject(subject).setIssuedAt().setExpirationTime('60s').sign(serverKeys.privateKey)},
  verifyHolder:async (header:string)=>header==='Bearer native-human-fixture'?client.holder:null,
  liveGrant:async ()=>!revoked,
  mcp:createG3Mcp(async()=>{authenticatedReads++;return {version:1,proof:'fixture'};})});
 const send=(path:string,init?:RequestInit)=>newWorker()(new Request(issuer+path,init));
 const form=(values:Record<string,string>)=>({method:'POST',body:new URLSearchParams(values)});
 const rpc=(method:string,params:object,access?:string)=>({method:'POST',headers:{'content-type':'application/json',accept:'application/json, text/event-stream',...(access?{authorization:`Bearer ${access}`}:{})},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
 const anon=await send('/mcp',rpc('tools/list',{}));
 expect(anon.status).toBe(401);expect(anon.headers.get('WWW-Authenticate')).toContain(issuer);
 const config=await (await send('/.well-known/openid-configuration')).json();
 expect(config.token_endpoint_auth_methods_supported).toEqual(['private_key_jwt']);
 const verifier='x'.repeat(43);
 const authorization=new URLSearchParams({client_id:client.id,redirect_uri:client.redirect,resource,response_type:'code',
  state:'opaque-work-state',scope:'openid read_private_memory',nonce:'nonce-work-fixture',code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url'),ui_locales:'pt-BR en'});
 for(const [field,value] of Object.entries({client_id:'https://other.example/client.json',resource:issuer+'/w1-resource',
  code_challenge_method:'plain',code_challenge:'short',scope:'read_private_memory write_memory',unexpected:'fixture'})){
  const invalid=new URLSearchParams(authorization);invalid.set(field,value);
  expect((await send('/authorize?'+invalid)).status).toBe(400);
 }
 for(const field of ['client_id','resource','scope','code_challenge','ui_locales']){
  const duplicate=new URLSearchParams(authorization);duplicate.append(field,authorization.get(field)!);
  expect((await send('/authorize?'+duplicate)).status).toBe(400);
 }
 expect(entries.size).toBe(0);
 const interaction=await send('/authorize?'+authorization);
 expect(interaction.status).toBe(303);
 expect([...entries.values()][0]).not.toHaveProperty('ui_locales');
 const path=interaction.headers.get('location')!.slice(issuer.length);
 expect((await send(path)).status).toBe(200);
 expect((await send(path,{method:'POST'})).status).toBe(403);
 expect((await send(path,{method:'POST',headers:{authorization:'Bearer native-human-fixture'}})).status).toBe(204);
 const callback=new URL((await send(path)).headers.get('location')!);
 expect(callback.searchParams.get('iss')).toBe(issuer);
 const exchange={client_id:client.id,redirect_uri:client.redirect,resource,grant_type:'authorization_code',
  code:callback.searchParams.get('code')!,code_verifier:verifier};
 expect((await send('/token',form(exchange))).status).toBe(401);
 const assertion=await new SignJWT({}).setProtectedHeader({alg:'RS256',kid:'fixture'}).setIssuer(client.id).setSubject(client.id)
  .setAudience(issuer+'/token').setJti(randomUUID()).setIssuedAt().setExpirationTime('60s').sign(keys.privateKey);
 const signed={...exchange,client_assertion:assertion,client_assertion_type:'urn:ietf:params:oauth:client-assertion-type:jwt-bearer'};
 const reply=await send('/token',form(signed));
 expect(reply.status).toBe(200);
 const {access_token:access,id_token:idToken}=await reply.json();
 const {payload}=await jwtVerify(idToken,createLocalJWKSet({keys:[serverPublic]}),{issuer,audience:client.id,subject:client.holder});
 expect(payload.nonce).toBe('nonce-work-fixture');
 expect((await send('/mcp',rpc('tools/list',{},idToken))).status).toBe(401);
 expect((await send('/token',form(signed))).status).toBe(400);
 const rpcResult=await rpcBody(await send('/mcp',rpc('tools/list',{},access)));
 expect(rpcResult.result.tools.map((tool:{name:string})=>tool.name)).toEqual(['read_private_memory']);
 const writeDenied=await rpcBody(await send('/mcp',rpc('tools/call',{name:'write_private_memory',arguments:{}},access)));
 expect(writeDenied.error?.message??writeDenied.result?.content?.[0]?.text).toMatch(/not found|unknown|not registered/i);
 expect(authenticatedReads).toBe(0);
 const data=await rpcBody(await send('/mcp',rpc('tools/call',{name:'read_private_memory',arguments:{id:randomUUID(),version:1}},access)));
 expect(data.result.content[0].text).toContain('fixture');
 const oldTime=Math.floor(Date.now()/1000)-90;
 const makeHint=(subject:string,signedBy=serverKeys.privateKey,issuedAt=oldTime,audience=client.id,tokenIssuer=issuer)=>new SignJWT({})
  .setProtectedHeader({alg:'RS256',kid:'issuer-fixture'}).setIssuer(tokenIssuer).setAudience(audience).setSubject(subject)
  .setIssuedAt(issuedAt).setExpirationTime(issuedAt+60).sign(signedBy);
 const expiredHint=await makeHint(client.holder);
 const reconnect=new URLSearchParams(authorization);reconnect.set('id_token_hint',expiredHint);
 const reconnectDuplicate=new URLSearchParams(reconnect);reconnectDuplicate.append('id_token_hint',expiredHint);
 expect((await send('/authorize?'+reconnectDuplicate)).status).toBe(400);
 const hintOnly=new URLSearchParams({id_token_hint:expiredHint});
 expect((await send('/authorize?'+hintOnly)).status).toBe(400);
 for(const [field,value] of Object.entries({id_token_hint:'not-a-compact-token',client_id:'https://other.example/client.json',
  resource:issuer+'/w1-resource',code_challenge_method:'plain',scope:'read_private_memory'})){
  const invalidHint=new URLSearchParams(reconnect);invalidHint.set(field,value);
  expect((await send('/authorize?'+invalidHint)).status).toBe(400);
 }
 const reconnectControl=await send('/authorize?'+authorization);
 expect(reconnectControl.status).toBe(303);
 const beforeHint=[...entries.values()].at(-1)!;
 const reconnectInteraction=await send('/authorize?'+reconnect);
 expect(reconnectInteraction.status).toBe(303);
 const afterHint=[...entries.values()].at(-1)!;
 expect({...afterHint,holderChallenge:undefined}).toEqual({...beforeHint,holderChallenge:undefined});
 expect(JSON.stringify(afterHint)).not.toContain(expiredHint);
 expect(reconnectInteraction.headers.get('location')).not.toContain(expiredHint);
 for(const tampered of [await makeHint(randomUUID()),await makeHint(client.holder,keys.privateKey),
  await makeHint(client.holder,serverKeys.privateKey,oldTime-31*60),
  await makeHint(client.holder,serverKeys.privateKey,oldTime,issuer+'/w1-resource'),
  await makeHint(client.holder,serverKeys.privateKey,oldTime,client.id,'https://other.example')]){
  const invalidHint=new URLSearchParams(reconnect);invalidHint.set('id_token_hint',tampered);
  expect((await send('/authorize?'+invalidHint)).status).toBe(400);
 }
 const wrongField=new URLSearchParams(authorization);wrongField.set('id_token',expiredHint);
 expect((await send('/authorize?'+wrongField)).status).toBe(400);
 const reconnectPath=reconnectInteraction.headers.get('location')!.slice(issuer.length);
 expect((await send(reconnectPath)).headers.has('location')).toBe(false);
 expect((await send('/token',form({...signed,id_token_hint:expiredHint}))).status).toBe(400);
 expect((await send(reconnectPath,{method:'POST',headers:{authorization:'Bearer '+expiredHint}})).status).toBe(403);
 revoked=true;
 expect((await send('/mcp',rpc('tools/list',{},access))).status).toBe(401);
 expect((await send('/authorize?'+reconnect)).status).toBe(403);
});

const socket=process.env.DIGITAP_G3_EDGE_TEST_SOCKET;
it.skipIf(!socket)('keeps OAuth state across physical PostgreSQL connections and restricts the Edge role to live grants',async()=>{
 const connect=()=>new Pool({host:socket,port:59173,database:'g3_edge_fixture',max:5});
 let pool=connect();
 const sqlFile=(name:string)=>readFile(new URL(`../../operations/dog-e02/${name}`,import.meta.url),'utf8');
 try{
  await pool.query(`create schema auth; create table auth.users(id uuid primary key);
   create table public.contas_acesso(id uuid primary key,auth_user_id uuid,situacao text,papel text);
   create table public.sujeitos_publicadores(id uuid primary key,tipo text,estado text,organizacao_legada_id uuid);
   create table public.organizacoes(id uuid primary key,estado_validacao text);
   create table public.pessoas_fisicas(sujeito_id uuid,conta_id uuid);
   create table public.vinculos_publicadores(sujeito_id uuid,conta_id uuid,atual boolean,situacao text,papel_vinculo text,escopos text[]);
   create table public.registros_memoria(id uuid,versao integer,sujeito_id uuid,conta_id uuid,pedido_id uuid,
    titulo text,texto text,natureza text,qualificacao text,inicio text,fim text,precisao text,fontes jsonb,limites text,publica boolean,
    conteudo_sha256 text,primary key(id,versao,sujeito_id));
   create table public.contextos_memoria(registro_id uuid,versao integer,sujeito_id uuid,projeto_id uuid);
   alter table public.registros_memoria enable row level security;
   alter table public.registros_memoria force row level security;`);
  await pool.query(await sqlFile('g3-beta-read-grants.sql'));
  await pool.query(await sqlFile('g3-edge-hosted.sql'));
  const account=randomUUID(),presence=randomUUID(),memory=randomUUID(),operation=randomUUID();
  const edge='https://abcdefghijklmnopqrst.supabase.co/functions/v1/digitap-g3-read/mcp';
  const record={title:'Fixture',text:'Memory under authorized version',kind:'memoria',qualification:'Autoria declarada',
   start:null,end:null,precision:'Sem data',sources:[{title:'Synthetic source',author:'Fixture',nature:'Registro',date:null,url:null,license:null,pages:null}],
   limits:'Fixture only',public:false,projectIds:[]};
  const sha=createHash('sha256').update(JSON.stringify(record)).digest('hex');
  await pool.query('insert into auth.users values ($1)',[client.holder]);
  await pool.query("insert into public.contas_acesso values ($1,$2,'ativa','publicador')",[account,client.holder]);
  await pool.query("insert into public.sujeitos_publicadores values ($1,'pessoa_fisica','ativo',null)",[presence]);
  await pool.query('insert into public.pessoas_fisicas values ($1,$2)',[presence,account]);
  await pool.query("insert into public.vinculos_publicadores values ($1,$2,true,'ativo','titular',array['editar'])",[presence,account]);
  await pool.query('insert into public.registros_memoria values ($1,1,$2,$3,$4,$5,$6,$7,$8,null,null,$9,$10,$11,false,$12)',
   [memory,presence,account,operation,record.title,record.text,record.kind,record.qualification,record.precision,JSON.stringify(record.sources),record.limits,sha]);
  await pool.query(`insert into public.concessoes_leitura_memoria
    (id,titular_id,conta_id,sujeito_id,cliente_id,audiencia,memoria_id,versao,finalidade,credencial_sha256,expira_em)
    values($1,$2,$3,$4,$5,$6,$7,1,'fixture',$8,clock_timestamp()+interval '1 minute')`,
  [client.grant,client.holder,account,presence,client.clientId,edge,memory,'1'.repeat(64)]);
  const create=(lockTimeout='1s')=>createG3Postgres(async (op:(sql:unknown)=>Promise<unknown>)=>{
   const sql=await pool.connect();
   try{
    await sql.query('begin');
    await sql.query('set local role digitap_g3_edge');
    await sql.query("select set_config('lock_timeout',$1,true)",[lockTimeout]);
    const x=await op(sql);
    await sql.query('commit');
    return x;
   }
   catch(error){await sql.query('rollback');throw error;}finally{sql.release();}
  });
  const binding={client:client.id,holder:client.holder,clientId:client.clientId,grant:client.grant,redirect:client.redirect,resource:edge};
  const pending={...binding,challenge:'pkce-fixture',stage:'pending'};
  const id='a'.repeat(64),code='b'.repeat(64),assertion='c'.repeat(64),token='d'.repeat(64);
  await create().storage.create(id,pending);
  expect(await create().storage.reserveMail('0'.repeat(64),client.grant)).toBe(true);
  expect(await create().storage.reserveMail('0'.repeat(64),client.grant)).toBe(false);
  expect(await create().storage.approve(id,randomUUID())).toBe(false);
  expect(await create().storage.approve(id,client.holder)).toBe(true);
  await pool.end();pool=connect();
  expect(await create().storage.issueCode(id,code)).toMatchObject(binding);
  const once={...pending,stage:'code'};
  expect((await Promise.all([create().storage.exchange(code,once,assertion,token),
   create().storage.exchange(code,once,assertion,'e'.repeat(64))])).sort()).toEqual([false,true]);
  const access=await create().storage.lookup(token)??await create().storage.lookup('e'.repeat(64));
  expect(access).toMatchObject({...binding,stage:'access'});
  expect(await create().read(access,{id:memory,version:1})).toEqual({...record,id:memory,version:1,subjectId:presence,
   provenance:{authorAccountId:account,operationId:operation,digest:sha}});
  await expect(create().read(access,{id:memory,version:2})).rejects.toThrow('G3_DENIED');
  expect(await create().liveGrant({...access,clientId:randomUUID()})).toBe(false);
  expect(await create().liveGrant({...access,resource:issuer+'/w1-resource'})).toBe(false);
  const {rows:[acl]}=await pool.query(`select has_table_privilege('digitap_g3_edge','public.registros_memoria','SELECT,INSERT,UPDATE,DELETE') as access`);
  expect(acl.access).toBe(false);
  const restricted=await pool.connect();
  try{
   await restricted.query('begin');
   await restricted.query('set local role digitap_g3_edge');
   await expect(restricted.query('update public.registros_memoria set titulo=titulo where false')).rejects.toMatchObject({code:'42501'});
  }finally{await restricted.query('rollback');restricted.release();}
  const events:Array<Record<string,unknown>>=[];
  const keys=await generateKeyPair('RS256',{extractable:true});
  const jwks=createLocalJWKSet({keys:[{...await exportJWK(keys.publicKey),kid:'fixture-refresh'}]});
  const edgeIssuer=edge.slice(0,-4);
  const minutes=2*60_000;
  const observe=(event:object)=>{events.push({...event,at:new Date().toISOString(),deployment:'fixture-edge'});};
  const until=Date.now()+minutes;
  const send=(path:string,init?:RequestInit,rotationEnabled=true,afterRead?:()=>Promise<void>)=>{
   const persistence=create();
   const serve=createG3Mcp(persistence.read,observe);
   return createG3Handler({
    issuer:edgeIssuer,clients:[{...client,jwks}],...persistence,
    refreshUntil:rotationEnabled?until:undefined,observe,
    verifyHolder:async (header:string)=>header==='Bearer native-human-fixture'?client.holder:null,
    mcp:async(request,state)=>{
     const response=await serve(request,state);
     if(afterRead){
      const body=await response.arrayBuffer();
      await afterRead();
      return new Response(body,{status:response.status,headers:response.headers});
     }
     return response;
    },
   })(new Request(edgeIssuer+path,init));
  };
  const meta=await send('/.well-known/oauth-authorization-server');
  expect((await meta.json()).grant_types_supported).toContain('refresh_token');
  await pool.query(await sqlFile('g3-edge-refresh.sql'));
  const fn='g3_hosted.lock_live_grant(uuid,uuid,uuid,text)';
  const {rows:[permissions]}=await pool.query(`select has_function_privilege('digitap_g3_edge',$1,'EXECUTE') as enabled,
   has_function_privilege('service_role',$1,'EXECUTE') or has_function_privilege('authenticated',$1,'EXECUTE')
    or has_function_privilege('anon',$1,'EXECUTE') as leaks,
   has_table_privilege('digitap_g3_edge','public.concessoes_leitura_memoria','UPDATE') as grant_writer`,[fn]);
  expect(permissions).toEqual({enabled:true,leaks:false,grant_writer:false});

  const sign=()=>new SignJWT({}).setProtectedHeader({alg:'RS256',kid:'fixture-refresh'})
   .setIssuer(client.id).setSubject(client.id).setAudience(edgeIssuer+'/token')
   .setJti(randomUUID()).setIssuedAt().setExpirationTime('60s').sign(keys.privateKey);
  const tokenRequest=async (params:Record<string,string>,proof?:string)=>send('/token',{
   method:'POST',body:new URLSearchParams({client_id:client.id,
    client_assertion_type:'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
    client_assertion:proof??await sign(),...params}),
  });
  const authorize=async ():Promise<TokenPair>=>{
   const verifier='f'.repeat(43);
   const params=new URLSearchParams({client_id:client.id,redirect_uri:client.redirect,resource:edge,response_type:'code',
    state:randomUUID(),scope:'read_private_memory',code_challenge_method:'S256',
    code_challenge:createHash('sha256').update(verifier).digest('base64url')});
   const interaction=await send('/authorize?'+params);
   const path=interaction.headers.get('location')!.slice(edgeIssuer.length);
   expect((await send(path,{method:'POST',headers:{authorization:'Bearer native-human-fixture'}})).status).toBe(204);
   const code=new URL((await send(path)).headers.get('location')!).searchParams.get('code')!;
   const response=await tokenRequest({grant_type:'authorization_code',redirect_uri:client.redirect,resource:edge,code,code_verifier:verifier});
   expect(response.status).toBe(200);
   const pair=await response.json();
   expect(pair).toMatchObject({access_token:expect.stringMatching(/^[\w-]{43}$/),
    refresh_token:expect.stringMatching(/^[\w-]{43}$/),expires_in:expect.any(Number)});
   expect(pair.expires_in).toBeGreaterThan(0);
   expect(pair.expires_in).toBeLessThanOrEqual(60);
   return pair;
  };
  const refresh=(value:string,proof?:string,params:Record<string,string>={})=>
   tokenRequest({grant_type:'refresh_token',refresh_token:value,...params},proof);
  const mcp=(value:string,rotationEnabled=true,afterRead?:()=>Promise<void>)=>send('/mcp',{method:'POST',headers:{'content-type':'application/json',
   accept:'application/json, text/event-stream',authorization:'Bearer '+value},
   body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'read_private_memory',arguments:{id:memory,version:1}}})},rotationEnabled,afterRead);
  const key=(value:string)=>createHash('sha256').update(value).digest('hex');
  const row=async (value:string)=>(await pool.query('select payload, expires_at from g3_hosted.oauth_state where key=$1',[key(value)])).rows[0];
  const a=await authorize(), b=await authorize();
  const parent=await row(a.refresh_token);
  expect(parent.payload.family).not.toBe((await row(b.refresh_token)).payload.family);
  expect((await mcp(a.access_token,false)).status).toBe(401);
  expect((await mcp(a.refresh_token)).status).toBe(401);
  expect((await refresh(a.refresh_token,undefined,{resource:edgeIssuer+'/w1-resource'})).status).toBe(400);
  expect((await refresh(a.refresh_token,undefined,{scope:'read_private_memory write_memory'})).status).toBe(400);
  expect((await refresh(a.refresh_token,undefined,{scope:'read_private_memory openid'})).status).toBe(400);
  expect((await refresh(a.refresh_token,'bad-assertion')).status).toBe(401);
  expect((await row(a.refresh_token)).payload.stage).toBe('refresh');

  const assertionProof=await sign();
  const rotated=await refresh(a.refresh_token,assertionProof);
  expect(rotated.status).toBe(200);
  const child:TokenPair=await rotated.json();
  expect(child.refresh_token).not.toBe(a.refresh_token);
  expect((await row(child.refresh_token)).expires_at).toEqual(parent.expires_at);
  expect((await row(child.access_token)).expires_at.getTime()).toBeLessThanOrEqual(parent.expires_at.getTime());
  const positive=await rpcBody(await mcp(child.access_token));
  expect(positive.result.content[0].text).toContain(sha);
  expect((await refresh(a.refresh_token,assertionProof)).status).toBe(400);
  expect((await mcp(child.access_token)).status).toBe(200);

  // The client lost the first response. A new valid assertion exercises the spent refresh token.
  expect((await refresh(a.refresh_token)).status).toBe(400);
  const family=await pool.query('select payload from g3_hosted.oauth_state where key=$1',[parent.payload.family]);
  expect(family.rows[0]?.payload.stage).toBe('family_revoked');
  expect((await refresh(child.refresh_token)).status).toBe(400);
  expect((await mcp(child.access_token)).status).toBe(401);
  expect((await mcp(a.access_token)).status).toBe(401);
  expect((await mcp(b.access_token)).status).toBe(200);
  expect(events).toContainEqual(expect.objectContaining({stage:'mcp-rejected',cause:'family',receipt:(await row(child.access_token)).payload.receipt}));
  expect(events).toContainEqual(expect.objectContaining({stage:'memory-read',receipt:(await row(child.access_token)).payload.receipt}));

  const race=await authorize();
  const concurrent=await Promise.all([refresh(race.refresh_token),refresh(race.refresh_token)]);
  expect(concurrent.map(result=>result.status).sort()).toEqual([200,400]);
  const raceChild:TokenPair=await concurrent.find(result=>result.ok)!.json();
  expect((await mcp(raceChild.access_token)).status).toBe(401);

  const expired=await authorize();
  await pool.query("update g3_hosted.oauth_state set expires_at=clock_timestamp()-interval '1 second' where key=any($1)",
   [[key(expired.refresh_token),key(expired.access_token)]]);
  expect((await refresh(expired.refresh_token)).status).toBe(400);
  expect((await mcp(expired.access_token)).status).toBe(401);

  const onBoundary=await authorize();
  const boundary=await row(onBoundary.access_token);
  let boundaryState;
  const boundaryResponse=await mcp(onBoundary.access_token,true,async()=>{
   await pool.query("update g3_hosted.oauth_state set expires_at=clock_timestamp()+interval '100 milliseconds' where key=$1",
    [key(onBoundary.access_token)]);
   await pool.query('select pg_sleep(0.13)');
   const {rows:[state]}=await pool.query(`select a.expires_at <= clock_timestamp() as expired,
    family.expires_at > clock_timestamp() and family.payload->>'stage'='family' as family_live
    from g3_hosted.oauth_state a join g3_hosted.oauth_state family on family.key=a.payload->>'family' where a.key=$1`,
   [key(onBoundary.access_token)]);
   boundaryState=state;
  });
  expect(boundaryState).toEqual({expired:true,family_live:true});
  expect(events).toContainEqual(expect.objectContaining({stage:'memory-read',receipt:boundary.payload.receipt}));
  expect(boundaryResponse.status).toBe(401);
  expect(await boundaryResponse.json()).toEqual({error:'invalid_token'});
  expect(events).toContainEqual(expect.objectContaining({stage:'mcp-rejected',phase:'delivery',cause:'expired',receipt:boundary.payload.receipt}));

  const locker=await pool.connect();
  try{
   await locker.query('begin');
   await locker.query('select id from public.concessoes_leitura_memoria where id=$1 for no key update',[client.grant]);
   expect((await refresh(b.refresh_token)).status).toBe(503);
  }finally{await locker.query('rollback');locker.release();}
  expect((await row(b.refresh_token)).payload.stage).toBe('refresh');
  const unrelatedKey='9'.repeat(64);
  const unrelatedGrant=randomUUID();
  await pool.query("insert into g3_hosted.oauth_state values ($1,$2,clock_timestamp()-interval '1 second')",
   [unrelatedKey,{grant:unrelatedGrant,stage:'assertion'}]);
  const other=await refresh(b.refresh_token);
  expect(other.status).toBe(200);
  const {rows:[cleanup]}=await pool.query(`select
   count(*) filter (where expires_at<=clock_timestamp() and payload->>'grant'=$1)::int as expired_own,
   count(*) filter (where key=$2)::int as unrelated,
   count(*) filter (where key=$3 and payload->>'stage'='spent')::int as replay_marker
   from g3_hosted.oauth_state`,[client.grant,unrelatedKey,key(a.refresh_token)]);
  expect(cleanup).toEqual({expired_own:0,unrelated:1,replay_marker:1});
  const {rows:[growth]}=await pool.query(oauthGrowthSql,[client.grant]);
  expect(growth).toMatchObject({own_expired:0});
  expect(growth.total-growth.own).toBe(1);
  const otherChild:TokenPair=await other.json();
  const workResponse=await mcp(otherChild.access_token);
  const beforeRevoke=await rpcBody(workResponse);
  const actualDigest=JSON.parse(beforeRevoke.result.content[0].text).record.provenance.digest;
  expect(actualDigest).toBe(sha);
  const receipt=(await row(otherChild.access_token)).payload.receipt;
  const {rows:[before]}=await pool.query(emissionSnapshotSql,[client.grant,receipt]);

  // Hold the administrative revocation uncommitted while a refresh waits on that same row.
  const revoker=await pool.connect();
  try{
   await revoker.query('begin');
   const {rows:[backend]}=await revoker.query('select pg_backend_pid() as pid');
   await revoker.query('update public.concessoes_leitura_memoria set revogada_em=clock_timestamp() where id=$1',[client.grant]);
   const inFlight=refresh(otherChild.refresh_token);
   let waiting=false;
   for(let attempt=0;attempt<80&&!waiting;attempt++){
    const {rows:[state]}=await pool.query('select exists(select 1 from pg_stat_activity where $1=any(pg_blocking_pids(pid))) as waiting',
     [backend.pid]);
    waiting=state.waiting;
    if(!waiting)await new Promise(resolve=>setTimeout(resolve,10));
   }
   await revoker.query(waiting?'commit':'rollback');
   expect((await inFlight).status).toBe(400);
   expect(waiting).toBe(true);
  }finally{await revoker.query('rollback');revoker.release();}
  const {rows:[after]}=await pool.query(emissionSnapshotSql,[client.grant,receipt]);
  expect((await row(otherChild.refresh_token)).payload.stage).toBe('refresh');
  const finalAccess=await row(otherChild.access_token);
  expect(finalAccess.expires_at.getTime()).toBeGreaterThan(Date.now());
  const refused=await mcp(otherChild.access_token);
  expect(refused.status).toBe(401);
  expect(await refused.json()).toEqual({error:'invalid_token'});
  const built=events.find(event=>'stage' in event&&event.stage==='memory-read'&&
   'receipt' in event&&event.receipt===finalAccess.payload.receipt);
  expect(built).toBeDefined();
  expect(events).toContainEqual(expect.objectContaining({receipt,requestId:built?.requestId,stage:'mcp-released',status:200}));
  expect(events).toContainEqual(expect.objectContaining({stage:'mcp-rejected',cause:'authority',phase:'admission',status:401,receipt:finalAccess.payload.receipt}));
  const selected=events.filter(event=>event.receipt===receipt);
  const wire=[
   {execution:'fixture-token',deployment:'fixture-edge',step:'token',status:other.status},
   {execution:'fixture-positive',deployment:'fixture-edge',step:'mcp',status:workResponse.status},
   {execution:'fixture-negative',deployment:'fixture-edge',step:'mcp',status:refused.status},
  ];
  const correlated=qualificationEvents(selected.map(event=>({
   execution:event.stage==='token-refresh-issued'?'fixture-token':
    event.requestId===built?.requestId?'fixture-positive':'fixture-negative',
   deployment:'fixture-edge',message:JSON.stringify(event),at:event.at,
  })),wire);
  const evidence={before,after,events:correlated,digest:sha,deployment:'fixture-edge',
   work:{requestId:built?.requestId,digest:actualDigest,newConversation:true,newConsent:false}};
  expect(verifyRevocation(evidence)).toMatchObject({status:'PASS'});
  expect(verifyRevocation({...evidence,after:{...after,family_live:false}}).status).toBe('INCONCLUSIVE');
  for(const cause of ['expired','family','route','multiple']){
   const altered=correlated.map(event=>event.cause==='authority'?{...event,cause}:event);
   expect(verifyRevocation({...evidence,events:altered}).status).toBe('INCONCLUSIVE');
  }
  expect(verifyRevocation({...evidence,work:{...evidence.work,newConsent:true}}).status).toBe('INCONCLUSIVE');
  expect(verifyRevocation({...evidence,events:correlated.map(event=>event.cause==='authority'?{...event,wireStatus:404}:event)}).status).toBe('INCONCLUSIVE');
  await expect(create().read(access,{id:memory,version:1})).rejects.toThrow('G3_DENIED');
  await pool.query("delete from g3_hosted.oauth_state where payload->>'grant'=$1",[client.grant]);
  const {rows:[remaining]}=await pool.query('select count(*)::int as oauth_rows, count(*) filter(where key=$1)::int as unrelated from g3_hosted.oauth_state',[unrelatedKey]);
  expect(remaining).toEqual({oauth_rows:1,unrelated:1});
  await pool.query(`drop function ${fn}`);
  expect(await create().liveGrant(access)).toBe(false);
 }finally{await pool.end();}
});

it('correlates the positive G3 read and release to one successful Edge execution',()=>{
 const receipt=randomUUID(),requestId=randomUUID(),digest='a'.repeat(64),deployment='fixture-edge';
 const at=(seconds:number)=>new Date(Date.UTC(2026,11,18,4,0,seconds)).toISOString();
 const log=(execution:string,seconds:number,event:object)=>({
  execution,deployment,at:at(seconds),message:JSON.stringify({receipt,...event}),
 });
 const logs=[
  log('issue',0,{stage:'token-refresh-issued'}),
  log('positive',4,{stage:'memory-read',requestId}),
  log('positive',5,{stage:'mcp-released',requestId,status:200,checkedAt:at(5)}),
  log('negative',23,{stage:'mcp-rejected',requestId:randomUUID(),status:401,
   phase:'admission',cause:'authority',checkedAt:at(23)}),
 ];
 const runs=[
  {execution:'issue',deployment,step:'token',status:200},
  {execution:'positive',deployment,step:'mcp',status:200},
  {execution:'negative',deployment,step:'mcp',status:401},
  {execution:'unrelated',deployment,step:'mcp',status:503},
  {execution:'other-success',deployment,step:'mcp',status:200},
 ];
 const snapshot={receipt,expires_at:at(60),family_live:true};
 const evidence={
  before:{...snapshot,at:at(10),revoked_at:null,grant_live:true},
  after:{...snapshot,at:at(21),revoked_at:at(20),grant_live:false},
  work:{requestId,digest,newConversation:true,newConsent:false},digest,deployment,
 };
 const verify=(records:typeof logs,invocations=runs)=>
  verifyRevocation({...evidence,events:qualificationEvents(records,invocations)});
 expect(verify(logs)).toEqual({status:'PASS',remainingMs:37000});
 expect(verify(logs.map((row,i)=>i===1?{...row,execution:'unrelated'}:row)))
  .toEqual({status:'INCONCLUSIVE',check:'positive-read'});
 expect(verify(logs.map((row,i)=>i===1?{...row,execution:'other-success'}:row)))
  .toEqual({status:'INCONCLUSIVE',check:'positive-read'});
 expect(verify(logs.map((row,i)=>i===1?{...row,at:at(6)}:row)))
  .toEqual({status:'INCONCLUSIVE',check:'positive-read'});
 expect(verify(logs,runs.filter(run=>run.execution!=='positive')))
  .toEqual({status:'INCONCLUSIVE',check:'positive-read'});
});

it('blocks qualification without organization usage or enough budget for the entire window',()=>{
 const partial={plan:'free',dbBytes:16_348_851};
 expect(verifyBudget(partial).status).toBe('BLOCKED');
 expect(verifyBudget({...partial,invocationsRemaining:4999,egressRemainingBytes:500_000_000}).status).toBe('BLOCKED');
 expect(verifyBudget({...partial,invocationsRemaining:5000,egressRemainingBytes:128*1024**2}).status).toBe('PASS');
});
