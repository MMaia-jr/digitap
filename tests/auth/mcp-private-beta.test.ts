import {expect,it,vi} from 'vitest';
import {Client,StreamableHTTPClientTransport} from '@modelcontextprotocol/client';
import {createHash} from 'node:crypto';
vi.mock('server-only',()=>({}));
import {createBetaPrivateMcp} from '../../src/lib/memory/mcp-private-beta.server';
import {publicView,memoryId} from '../fixtures/mcp-public-memory.synthetic';
import type {Sql} from '../../src/lib/database.server';

import {createPrivateMcpHttp} from '../../src/lib/memory/mcp-public.server';
const origin='https://digitap-beta-fechado-20261116.vercel.app';
const audience=origin+'/api/mcp/g3';
const credential='fixture-synthetic-opaque-credential';
const principal={holderUserId:'user-reader',accountId:'reader-account',subjectId:publicView.subjectId,
 clientId:'client-g3',sessionId:'first-session',grantId:'grant-g3',accountActive:true,holderLinkActive:true};
const content={title:publicView.title,text:publicView.text,kind:publicView.kind,qualification:publicView.qualification,
 start:publicView.start,end:publicView.end,precision:publicView.precision,sources:publicView.sources,
 limits:publicView.limits,public:false,projectIds:[]};
const digest=createHash('sha256').update(JSON.stringify(content)).digest('hex');
const row={id:memoryId,versao:1,sujeito_id:publicView.subjectId,titulo:content.title,texto:content.text,
 natureza:content.kind,qualificacao:content.qualification,inicio:content.start,fim:content.end,
 precisao:content.precision,fontes:content.sources,limites:content.limits,publica:false,
 conteudo_sha256:digest,nome_publico:'Fixture G3',registrada_em:'2026-12-17T00:00:00Z',
 conta_id:'original-author',pedido_id:'original-operation'};

it('reads the same historical authorship and receipt in fresh sessions and refuses revocation and wrong audience',async()=>{
 let session='first-session',aud=audience,revoked=false,revokeDuringRead=false;
 const query=vi.fn(async(sql:string,args?:unknown[])=>{
  if(sql.includes('vinculos_publicadores'))return {rows:[{conta_id:principal.accountId}]};
  if(sql.includes('registros_memoria')){
   expect(args).toEqual([memoryId,1,principal.subjectId]);
   if(revokeDuringRead)revoked=true;
   return {rows:[row]};
  }
  expect(sql).toContain('contextos_memoria');return {rows:[]};
 });
 const verifyClient=vi.fn(async(bearer:string)=>bearer===credential?{...principal,audience:aud,sessionId:session}:null);
 const handle=createBetaPrivateMcp({verifyClient,
  loadGrant:async key=>({...key,purpose:'fixture',expiresAt:Date.now()+60000,revokedAt:revoked?Date.now():null,
   selections:[{id:memoryId,version:1}]}),
  transaction:async operation=>operation({query} as unknown as Sql)});
 async function open(){
  const client=new Client({name:'g3-local-contract',version:'1'});
  const network:typeof fetch=async(input,init)=>{
   const req=new Request(input,init);req.headers.set('host',new URL(origin).host);
   req.headers.set('authorization','Bearer '+credential);
   return handle(req);
  };
  await client.connect(new StreamableHTTPClientTransport(new URL(audience),{fetch:network}));
  return client;
 }
 async function read(client:Client,version=1){return client.callTool({name:'read_private_memory',arguments:{id:memoryId,version}});}
 for(const id of ['first-session','new-session']){
  session=id;
  const client=await open();
  try {
   expect((await client.listTools()).tools.map(t=>t.name)).toEqual(['read_private_memory']);
   const result=await read(client);
   expect(result.isError).not.toBe(true);
   expect(JSON.parse((result.content as {text:string}[])[0].text)).toMatchObject({
    record:{id:memoryId,version:1,provenance:{authorAccountId:'original-author',operationId:'original-operation',digest}}});
   expect((await read(client,2)).isError).toBe(true);
   await expect(client.callTool({name:'contribute_to_team_task',arguments:{}})).rejects.toThrow();
  } finally { await client.close(); }
 }
 const memoryQueries=()=>query.mock.calls.filter(([sql])=>sql.includes('registros_memoria')).length;
 expect(memoryQueries()).toBe(2);
 const client=await open();
 try {
  revokeDuringRead=true;
  expect((await read(client)).isError).toBe(true);
  const calls=memoryQueries();
  expect((await read(client)).isError).toBe(true);
  aud=origin+'/w1-resource';
  await expect(read(client)).rejects.toThrow();
  expect(memoryQueries()).toBe(calls);
 } finally { await client.close(); }
});

it('rechecks native ownership in each fresh request and isolates three client concessions',async()=>{
 const clients=['gpt','codex','muse'].map(name=>({...principal,clientId:name,
  grantId:`grant-${name}`,audience,token:`synthetic-test-bearer-for-${name}`}));
 const revoked=new Set<string>();
 const expired=new Set<string>();
 let nativeAccount:string|null=principal.accountId;
 let loseOwnerDuringRead=false;
 const query=vi.fn(async(sql:string,args?:unknown[])=>{
  if(sql.includes('vinculos_publicadores')){
   expect(args).toEqual([principal.holderUserId,principal.subjectId]);
   return {rows:nativeAccount?[{conta_id:nativeAccount}]:[]};
  }
  if(sql.includes('registros_memoria')){
   if(loseOwnerDuringRead)nativeAccount=null;
   return {rows:[row]};
  }
  expect(sql).toContain('contextos_memoria');return {rows:[]};
 });
 const newHandler=()=>createBetaPrivateMcp({
  verifyClient:async token=>clients.find(c=>c.token===token)??null,
  loadGrant:async key=>clients.some(c=>c.clientId===key.clientId&&c.grantId===key.grantId)?
   {...key,purpose:'fixture',expiresAt:Date.now()+(expired.has(key.grantId)?-1:60000),
    revokedAt:revoked.has(key.grantId)?Date.now():null,selections:[{id:memoryId,version:1}]}:null,
  transaction:async op=>op({query} as unknown as Sql),
 });
 async function read(token:string,id=memoryId){
  const handle=newHandler();
  const client=new Client({name:'untrusted-client-label',version:'1'});
  const network:typeof fetch=async(input,init)=>{
   const request=new Request(input,init);
   request.headers.set('host',new URL(origin).host);
   request.headers.set('authorization',`Bearer ${token}`);
   return handle(request);
  };
  await client.connect(new StreamableHTTPClientTransport(new URL(audience),{fetch:network}));
  try{return await client.callTool({name:'read_private_memory',arguments:{id,version:1}});}
  finally{await client.close();}
 }
 for(const {token} of clients)expect((await read(token)).isError).not.toBe(true);
 revoked.add(clients[1].grantId);
 expect((await read(clients[1].token)).isError).toBe(true);
 expect((await read(clients[0].token)).isError).not.toBe(true);
 expect((await read(clients[2].token)).isError).not.toBe(true);
 expired.add(clients[2].grantId);
 expect((await read(clients[2].token)).isError).toBe(true);
 expect((await read(clients[0].token,'89b7fa7f-52cf-41b9-a47c-dc95c103827f')).isError).toBe(true);
 const count=()=>query.mock.calls.filter(([sql])=>sql.includes('registros_memoria')).length;
 const before=count();
 nativeAccount='foreign-account';
 expect((await read(clients[0].token)).isError).toBe(true);
 expect(count()).toBe(before);
 nativeAccount=principal.accountId;
 loseOwnerDuringRead=true;
 expect((await read(clients[0].token)).isError).toBe(true);
 expect(count()).toBe(before+1);
});


it('rejects the wrong origin prior to authority lookup and bounds a stalled authority',async()=>{
 const admit=vi.fn(()=>new Promise<boolean>(()=>{}));
 const handle=createPrivateMcpHttp({origin,resourcePath:'/api/mcp/g3',timeoutMs:20,admit,
  readPrivateMemory:async()=>{throw Error('must not read');}});
 const request=(host:string)=>new Request(audience,{method:'POST',headers:{host,
  authorization:'Bearer '+credential,'content-type':'application/json',accept:'application/json, text/event-stream'},
  body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list',params:{}})});
 const denied=await Promise.race([handle(request('foreign.invalid')),
  new Promise<null>(resolve=>setTimeout(()=>resolve(null),100))]);
 expect(denied).not.toBeNull();
 expect(denied?.status).toBe(403);
 expect(admit).not.toHaveBeenCalled();
 const result=await handle(request(new URL(origin).host));
 expect(result.status).toBe(503);
 expect(admit).toHaveBeenCalledOnce();
});
