import { createLocalJWKSet, jwtVerify } from 'jose';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

const scope='read_private_memory';
const random=()=>randomBytes(32).toString('base64url');
export const digest=value=>createHash('sha256').update(value).digest('hex');
const opaque=/^[A-Za-z0-9_-]{43}$/;
const verifier=/^[A-Za-z0-9._~-]{43,128}$/;
const assertionType='urn:ietf:params:oauth:client-assertion-type:jwt-bearer';
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const json=(value,status=200,extra={})=>Response.json(value,{status,headers:{...headers,...extra}});
const denied=(status=400,error='invalid_request',extra={})=>json({error},status,extra);
const redirect=location=>new Response(null,{status:303,headers:{...headers,location}});
const browserCookie='__Secure-digitap-g3-consent';
const challengeFor=value=>createHash('sha256').update(value).digest('base64url');
const reconnectHintMaxAge=30*60;

function fields(params,allowed){
 const result=Object.create(null);
 for(const [name,value] of params){
  if(!allowed.includes(name)||Object.hasOwn(result,name)||!value||value.length>8192)throw new SyntaxError('FIELDS');
  result[name]=value;
 }
 return result;
}

async function readBody(message,limit,signal=message.signal){
 const reader=message.body?.getReader();
 if(!reader)throw Error('BODY');
 let size=0;
 const decoder=new TextDecoder('utf-8',{fatal:true});
 let body='';
 const cancel=()=>{void reader.cancel().catch(()=>{});};
 let timedOut=false;
 const timer=setTimeout(()=>{timedOut=true;cancel();},4000);
 try{
  while(true){
   const chunk=await reader.read();
   if(timedOut||signal?.aborted)throw Error('BODY_TIMEOUT');
   if(chunk.done)break;
   size+=chunk.value.length;
   if(size>limit)throw Error('BODY_LIMIT');
   body+=decoder.decode(chunk.value,{stream:true});
  }
  return body+decoder.decode();
 }catch(error){cancel();throw error;}finally{clearTimeout(timer);}
}

/**
 * @param {object} config
 * @param {string} config.issuer
 * @param {object[]} config.clients
 * @param {object} config.storage
 * @param {(header: string) => Promise<string|null>} [config.verifyHolder]
 * @param {(state: object) => Promise<boolean>} config.liveGrant
 * @param {(request: Request, state: object) => Promise<Response>} config.mcp
 * @param {{mode?: 'generated_link', begin: (challenge: string) => Promise<boolean>, complete: (code: string, verifier: string) => Promise<string|null>, verifyGeneratedLink?: (ticket: string) => Promise<string|null>}} [config.browser]
 * @param {{publicKey: import('jose').JWK, sign?: (binding: {subject: string, client: string, nonce: string}) => Promise<string>}} [config.oidc]
 * @param {number} [config.refreshUntil] Absolute deployment deadline in milliseconds.
 * @param {string} [config.transportOrigin] Pinned internal Supabase origin.
 * @param {number} [config.routeUntil] Absolute route deadline.
 * @param {(key: string) => Promise<{state: any, checkedAt?: string, cause: string|null}>} [config.checkAccess]
 * @param {(event: {stage: string, receipt: string, requestId?: string, checkedAt?: string, phase?: string, cause?: string, status?: number}) => void} [config.observe]
 */
export function createG3Handler({issuer,clients,storage,verifyHolder,liveGrant,mcp,browser,oidc,refreshUntil,routeUntil,checkAccess,observe,transportOrigin}){
 const base=new URL(issuer);
 if(base.protocol!=='https:'||`${base.origin}${base.pathname}`!==issuer||!base.pathname.endsWith('/digitap-g3-read'))throw Error('G3_ISSUER');
 // The Edge gateway can strip /functions/v1. Match the routed slug at a segment boundary,
 // without taking the issuer, audience or origin from the runtime request or forwarded headers.
 const edgePath='/digitap-g3-read';
 if(transportOrigin!==undefined&&transportOrigin!==`http://${base.host}`)throw Error('G3_TRANSPORT_ORIGIN');
 const resource=issuer+'/mcp';
 const metadata=issuer+'/.well-known/oauth-protected-resource';
 const tokenEndpoint=issuer+'/token';
 const challenge={ 'WWW-Authenticate':`Bearer resource_metadata="${metadata}", scope="${scope}"` };
 const rotationEnabled=Number.isFinite(refreshUntil);
 const callbackPath=base.pathname+'/holder/callback';
 const cookie=(value,age)=>`${browserCookie}=${value}; Path=${callbackPath}; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;
 const match=id=>clients.find(client=>client.id===id);
 const reconnectKeys=oidc?createLocalJWKSet({keys:[oidc.publicKey]}):null;
 const validReconnectHint=async (hint,client)=>{
  if(!reconnectKeys)return false;
  try{
   const now=Math.floor(Date.now()/1000);
   const {payload,protectedHeader}=await jwtVerify(hint,reconnectKeys,{
    algorithms:['RS256'],issuer,audience:client.id,subject:client.holder,
    requiredClaims:['iat','exp'],clockTolerance:reconnectHintMaxAge,currentDate:new Date(now*1000),
   });
   return protectedHeader.kid===oidc.publicKey.kid&&payload.aud===client.id&&
    Number.isSafeInteger(payload.iat)&&Number.isSafeInteger(payload.exp)&&
    payload.iat<=now&&now-payload.iat<=reconnectHintMaxAge&&
    payload.exp>payload.iat&&payload.exp-payload.iat<=60&&
    (payload.nbf===undefined||Number.isSafeInteger(payload.nbf)&&payload.nbf<=now);
  }catch{return false;}
 };
 const binding=client=>({client:client.id,holder:client.holder,clientId:client.clientId,grant:client.grant,resource,redirect:client.redirect});
 const bound=state=>{
  const client=match(state?.client);
  return Boolean(client&&Object.entries(binding(client)).every(([key,value])=>state[key]===value));
 };
 const live=async state=>bound(state)&&await liveGrant(state);
 const assess=async key=>{
  if(!key)return {state:null,cause:'unknown'};
  if(!checkAccess){
   const state=await storage.lookup(key);
   return {state,cause:await live(state)?null:'unknown'};
  }
  const verdict=await checkAccess(key);
  if(verdict.state&&!bound(verdict.state))return {...verdict,cause:'binding'};
  if(Date.now()>=routeUntil||verdict.state?.family&&!rotationEnabled)return {...verdict,cause:'route'};
  return verdict;
 };
 const finish=async (key,extra={})=>{
  const code=random();
  const state=await storage.issueCode(key,digest(code));
  if(!state||!await live(state))return denied(403,'access_denied');
  const callback=new URL(state.redirect);
  callback.searchParams.set('code',code);
  callback.searchParams.set('state',state.state);
  callback.searchParams.set('iss',issuer);
  return new Response(null,{status:303,headers:{...headers,...extra,location:callback.href}});
 };

 return async request=>{
  try{
   const url=new URL(request.url);
   if(url.origin!==base.origin&&url.origin!==transportOrigin)return denied(404,'invalid_request',{'X-Digitap-G3-Stage':'origin-rejected'});
   const prefix=url.pathname.startsWith(base.pathname+'/')?base.pathname:
    url.pathname.startsWith(edgePath+'/')?edgePath:null;
   if(!prefix||url.search.length>8192)return denied(404,'invalid_request',{'X-Digitap-G3-Stage':'path-rejected'});
   const path=url.pathname.slice(prefix.length);
   const diagnostic=stage=>({'X-Digitap-G3-Stage':stage,'X-Digitap-G3-Path-Form':prefix===base.pathname?'canonical':'edge-slug'});
   if(request.method==='GET'&&!url.search&&path==='/.well-known/oauth-protected-resource')
    return json({resource,authorization_servers:[issuer],scopes_supported:[scope],bearer_methods_supported:['header']},200,diagnostic('resource-metadata'));
   if(oidc&&request.method==='GET'&&!url.search&&path==='/jwks')return json({keys:[oidc.publicKey]});
   if(request.method==='GET'&&!url.search&&['/.well-known/openid-configuration','/.well-known/oauth-authorization-server'].includes(path))
    return json({issuer,authorization_endpoint:issuer+'/authorize',token_endpoint:tokenEndpoint,response_types_supported:['code'],
     response_modes_supported:['query'],grant_types_supported:rotationEnabled?['authorization_code','refresh_token']:['authorization_code'],
     code_challenge_methods_supported:['S256'],
     scopes_supported:oidc?[scope,'openid']:[scope],client_id_metadata_document_supported:true,token_endpoint_auth_methods_supported:['private_key_jwt'],
     ...(oidc?{jwks_uri:issuer+'/jwks',subject_types_supported:['public'],id_token_signing_alg_values_supported:['RS256']}:{}),
     token_endpoint_auth_signing_alg_values_supported:['RS256'],authorization_response_iss_parameter_supported:true},200,diagnostic('issuer-metadata'));
   if(request.method==='GET'&&path==='/authorize'){
    const p=fields(url.searchParams,['client_id','redirect_uri','response_type','scope','state','resource','code_challenge','code_challenge_method','nonce','ui_locales','id_token_hint']);
    const client=match(p.client_id);
    const openid=Boolean(oidc&&p.scope?.split(' ').sort().join(' ')==='openid '+scope);
    if(!client||p.redirect_uri!==client.redirect||p.resource!==resource||p.response_type!=='code'||(p.scope!==scope&&!openid)||
       (p.nonce&&(!openid||p.nonce.length>512))||
       !p.state||p.state.length>512||p.code_challenge_method!=='S256'||!opaque.test(p.code_challenge??''))return denied();
    // A recent expired ID token is an account hint. Native consent still establishes the holder.
    if(p.id_token_hint&&(!openid||!await validReconnectHint(p.id_token_hint,client)))return denied();
    const state={...binding(client),...(openid?{openid:true,...(p.nonce?{nonce:p.nonce}:{})}:{})};
    if(!await liveGrant(state))return denied(403,'access_denied');
    const id=random();
    if(browser){
     const holderVerifier=random();
     const holderChallenge=challengeFor(holderVerifier);
     const generated=browser.mode==='generated_link';
     if(!generated&&!await storage.reserveMail(digest(JSON.stringify([issuer,state.grant,'holder_email'])),state.grant))return denied(429,'temporarily_unavailable');
     await storage.create(digest(id),{...state,state:p.state,challenge:p.code_challenge,holderChallenge,stage:'pending'});
     if(!generated&&!await browser.begin(holderChallenge))return denied(503,'temporarily_unavailable');
     const instructions=generated?'Abra o link de consentimento entregue em custódia, sem envio de e-mail.':'Abra o link enviado ao seu e-mail.';
     return new Response(`G3 · Work. ${instructions} Use este mesmo navegador e prossiga somente se quiser autorizar o Work a ler a versão sintética selecionada.`,
      {headers:{...headers,'Content-Type':'text/plain; charset=utf-8','Set-Cookie':cookie(`${id}.${holderVerifier}`,300)}});
    }
    await storage.create(digest(id),{...state,state:p.state,challenge:p.code_challenge,stage:'pending'});
    return redirect(issuer+'/interaction/'+id);
   }
   if(browser&&request.method==='GET'&&path==='/holder/callback'){
    const generated=browser.mode==='generated_link';
    if(generated&&url.searchParams.has('code'))return denied(403,'access_denied');
    const p=fields(url.searchParams,[generated?'ticket':'code']);
    const crumbs=(request.headers.get('cookie')??'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(browserCookie+'='));
    const pair=crumbs.length===1?/^([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{43})$/.exec(crumbs[0].slice(browserCookie.length+1)):null;
    if(!pair||(generated?!opaque.test(p.ticket??''):! /^[a-zA-Z0-9_-]{20,160}$/.test(p.code??'')))return denied(403,'access_denied');
    const key=digest(pair[1]);
    const state=await storage.lookup(key);
    if(state?.stage!=='pending'||state.holderChallenge!==challengeFor(pair[2])||!await live(state))return denied(403,'access_denied');
    const holder=generated?await browser.verifyGeneratedLink?.(p.ticket):await browser.complete(p.code,pair[2]);
    if(!holder||holder!==state.holder||!await storage.approve(key,holder))return denied(403,'access_denied');
    return finish(key,{'Set-Cookie':cookie('',0)});
   }
   const id=/^\/interaction\/([A-Za-z0-9_-]{43})$/.exec(path)?.[1];
   if(!browser&&id&&!url.search){
    const key=digest(id);
    if(request.method==='POST'){
    const holder=await verifyHolder(request.headers.get('authorization'));
     if(!holder||!await storage.approve(key,holder))return denied(403,'access_denied');
     return new Response(null,{status:204,headers});
    }
    if(request.method==='GET'){
     const code=random();
     const state=await storage.issueCode(key,digest(code));
     if(!state)return new Response('G3: aguardando confirmação autenticada do titular. Após confirmar, recarregue esta página.',{headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}});
     if(!await live(state))return denied(403,'access_denied');
     const callback=new URL(state.redirect);
     callback.searchParams.set('code',code);
     callback.searchParams.set('state',state.state);
     callback.searchParams.set('iss',issuer);
     return redirect(callback.href);
    }
   }
   if(request.method==='POST'&&path==='/token'&&!url.search){
    if(request.headers.get('content-type')?.split(';')[0]!=='application/x-www-form-urlencoded')return denied(415);
    const form=new URLSearchParams(await readBody(request,12288));
    const isRefresh=form.get('grant_type')==='refresh_token';
    const common=['client_id','client_assertion','client_assertion_type','resource','grant_type'];
    const p=fields(form,isRefresh?[...common,'refresh_token','scope']:[...common,'redirect_uri','code','code_verifier']);
    const client=match(p.client_id);
    if(!client||p.client_assertion_type!==assertionType||!p.client_assertion||request.headers.has('authorization'))return denied(401,'invalid_client');
    let assertion;
    try{
     const {payload}=await jwtVerify(p.client_assertion,client.jwks,{algorithms:['RS256'],issuer:client.id,subject:client.id,
      audience:tokenEndpoint,maxTokenAge:60,requiredClaims:['iss','sub','aud','exp','iat','jti']});
     if(typeof payload.jti!=='string'||payload.jti.length<1||payload.jti.length>255||
        payload.aud!==tokenEndpoint||payload.exp-payload.iat>60||payload.iat>Math.floor(Date.now()/1000))return denied(401,'invalid_client');
     assertion=digest(JSON.stringify([client.id,payload.jti]));
    }catch{return denied(401,'invalid_client');}
    const state=binding(client);
    if(isRefresh){
     const normalizedScope=p.scope?.split(' ').sort().join(' ');
     const requestedScope=normalizedScope==='openid '+scope?scope+' openid':normalizedScope;
     if(!rotationEnabled||!opaque.test(p.refresh_token??'')||(p.resource&&p.resource!==resource)||
        (requestedScope&&requestedScope!==scope&&requestedScope!==scope+' openid'))return denied(400,'invalid_grant');
     const access=random(), refresh=random();
     const issued=await storage.rotate(digest(p.refresh_token),state,assertion,{
      access:digest(access),refresh:digest(refresh),receipt:randomUUID(),until:refreshUntil,requestedScope,
     });
     if(!issued)return denied(400,'invalid_grant');
     observe?.({stage:'token-refresh-issued',receipt:issued.receipt});
     return json({access_token:access,refresh_token:refresh,token_type:'Bearer',expires_in:issued.expiresIn,scope:issued.oauthScope});
    }
    if(p.grant_type!=='authorization_code'||p.redirect_uri!==client.redirect||p.resource!==resource||
       !opaque.test(p.code??'')||!verifier.test(p.code_verifier??''))return denied(400,'invalid_grant');
    if(!await liveGrant(state))return denied(400,'invalid_grant');
    const access=random();
    const key=digest(p.code);
    const pending=oidc?await storage.lookup(key):null;
    const identity=pending?.openid===true&&oidc?{openid:true,...(pending.nonce?{nonce:pending.nonce}:{})}:{};
    const idToken=identity.openid?await oidc.sign({subject:client.holder,client:client.id,nonce:identity.nonce}):null;
    const oauthScope=idToken?scope+' openid':scope;
    const refresh=rotationEnabled?random():null;
    const rotation=refresh?{family:digest(random()),refresh:digest(refresh),receipt:randomUUID(),until:refreshUntil,oauthScope}:null;
    const accepted=await storage.exchange(key,{...state,...identity,stage:'code',challenge:challengeFor(p.code_verifier)},assertion,digest(access),rotation);
    if(!accepted)return denied(400,'invalid_grant');
    if(typeof accepted==='object')observe?.({stage:'token-code-issued',receipt:accepted.receipt});
    return json({access_token:access,token_type:'Bearer',expires_in:typeof accepted==='object'?accepted.expiresIn:60,scope:oauthScope,
     ...(refresh?{refresh_token:refresh}:{}),...(idToken?{id_token:idToken}:{})});
   }
   if(request.method==='POST'&&path==='/mcp'&&!url.search){
    const bearer=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('authorization')??'')?.[1];
    const key=bearer?digest(bearer):null;
    const admission=await assess(key);
    const state=admission.state;
    const requestId=randomUUID();
    const reject=(verdict,phase)=>{
     if(state?.stage==='access'&&state.receipt)observe?.({stage:'mcp-rejected',receipt:state.receipt,requestId,
      checkedAt:verdict.checkedAt,phase,cause:verdict.cause??'binding',status:401});
     return json({error:'invalid_token'},401,{...challenge,...diagnostic('mcp-challenge')});
    };
    if(state?.stage!=='access'||admission.cause)return reject(admission,'admission');
    if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return denied(415);
    if(request.headers.has('origin')&&request.headers.get('origin')!==base.origin)return denied(403);
    const requestHeaders=new Headers(request.headers);
    requestHeaders.delete('authorization');
    requestHeaders.delete('content-length');
    const bounded=new Request(request.url,{method:'POST',headers:requestHeaders,body:await readBody(request,65536),signal:request.signal});
    const response=await mcp(bounded,{...state,requestId});
    const output=new Headers(response.headers);
    for(const [key,value] of Object.entries(headers))output.set(key,value);
    if(!checkAccess)return new Response(response.body,{status:response.status,headers:output});
    // This authenticated read-only endpoint returns a finite JSON result. Buffer it
    // before the final DB decision so an expired emission cannot release a body.
    const body=response.body?await readBody(response,1024*1024,request.signal):null;
    const delivery=await assess(key);
    if(delivery.cause||!delivery.state||delivery.state.receipt!==state.receipt)return reject(delivery,'delivery');
    if(state.receipt)observe?.({stage:'mcp-released',receipt:state.receipt,requestId,
     checkedAt:delivery.checkedAt,status:response.status});
    output.delete('content-length');
    return new Response(body,{status:response.status,headers:output});
   }
   return denied(404);
  }catch(error){return error instanceof SyntaxError?denied():denied(503,'temporarily_unavailable');}
 };
}
