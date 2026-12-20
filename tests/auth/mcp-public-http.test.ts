import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {Client,StreamableHTTPClientTransport} from '@modelcontextprotocol/client';
vi.mock('server-only',()=>({}));
const native=vi.hoisted(()=>({get:vi.fn()}));
vi.mock('../../src/lib/memory/read.server',()=>({publicMemory:native}));
import {POST,GET} from '../../src/app/api/mcp/route';
import {createPublicMcpHttp} from '../../src/lib/memory/mcp-public.server';
import {publicView,memoryId,workId} from '../fixtures/mcp-public-memory.synthetic';
const origin='https://mcp.example.test';
const clients:Client[]=[];
beforeEach(()=>{vi.stubEnv('NODE_ENV','production');vi.stubEnv('APP_ORIGIN',origin);native.get.mockReset().mockResolvedValue(structuredClone(publicView));});
afterEach(async()=>{await Promise.all(clients.splice(0).map(c=>c.close()));vi.unstubAllEnvs();vi.restoreAllMocks();});
function request(body:unknown,headers:Record<string,string>={}){return new Request(origin+'/api/mcp',{method:'POST',headers:{host:'mcp.example.test','content-type':'application/json',accept:'application/json, text/event-stream',...headers},body:JSON.stringify(body)});}
function rpc(method:string,params:unknown={},id=1){return {jsonrpc:'2.0',id,method,params};}
async function client(){
 const c=new Client({name:'digitap-http-contract',version:'0.1.0'});clients.push(c);
 const fetcher:typeof fetch=async(input,init)=>{
  const req=new Request(input,init);req.headers.set('host','mcp.example.test');
  return req.method==='GET'?GET(req):POST(req);
 };
 await c.connect(new StreamableHTTPClientTransport(new URL(origin+'/api/mcp'),{fetch:fetcher}));return c;
}
function payload(result:unknown){return JSON.parse((result as {content:{text:string}[]}).content[0].text);}
it('T1 real SDK HTTP initialization discovers exactly the existing two read-only tools',async()=>{
 const c=await client(),tools=(await c.listTools()).tools;
 expect(tools.map(t=>t.name).sort()).toEqual(['read_public_memory','read_public_work_context']);
 for(const t of tools)expect(t.annotations).toMatchObject({readOnlyHint:true,destructiveHint:false});
 expect(native.get).not.toHaveBeenCalled();
});
it('T2/T5 two independent HTTP SDK sessions read same native public version without any local network',async()=>{
 vi.stubEnv('DIGITAP_MCP_SDK_ROOT','');
 vi.spyOn(globalThis,'fetch').mockRejectedValue(Error('Local or external fetch forbidden'));
 const a=await client(),one=payload(await a.callTool({name:'read_public_memory',arguments:{id:memoryId}}));await a.close();
 const b=await client(),two=payload(await b.callTool({name:'read_public_memory',arguments:{id:memoryId}}));
 expect(two).toEqual(one);expect(one.record).toEqual(publicView);expect(one.origin).toContain('publicMemory.get');expect(native.get).toHaveBeenCalledWith(memoryId);
});
it('preserves both approved work contexts through injected native public reading',async()=>{
 const c=await client();
 for(const id of [workId,'digitap-pr8-pr10-ale001-public-20261209']){
  const result=payload(await c.callTool({name:'read_public_work_context',arguments:{workId:id}}));
  expect(result.workId).toBe(id);expect(result.memory.id).toBe(memoryId);expect(result.memory.version).toBe(1);
 }
 expect(native.get).toHaveBeenCalledTimes(2);
});
it('T3 invalid, foreign and overprivileged tool inputs never reach native service',async()=>{
 const c=await client();
 for(const args of [{id:'invalid'},{id:'00000000-0000-4000-8000-000000000000'},{id:memoryId,private:true}]){
  expect((await c.callTool({name:'read_public_memory',arguments:args})).isError).toBe(true);
 }
 await expect(c.callTool({name:'write_memory',arguments:{id:memoryId}})).rejects.toThrow();
 expect(native.get).not.toHaveBeenCalled();
});
it('T3/T4 missing, private, changed-version and database failures reveal no private payload',async()=>{
 const c=await client();
 for(const value of [{...publicView,public:false},{...publicView,version:2},null]){
  native.get.mockResolvedValueOnce(value);const result=await c.callTool({name:'read_public_memory',arguments:{id:memoryId}});
  expect(result.isError).toBe(true);expect(JSON.stringify(result)).not.toContain(publicView.text);
 }
 native.get.mockRejectedValueOnce(Error('PRIVATE_CANARY db password or row'));
 const result=await c.callTool({name:'read_public_memory',arguments:{id:memoryId}});
 expect(JSON.stringify(result)).not.toContain('PRIVATE_CANARY');expect(result.isError).toBe(true);
});
it('Host/Origin are validated before body, protocol or database operations',async()=>{
 const cases:Record<string,string>[]=[{host:'foreign.invalid'},{origin:'https://foreign.invalid'},{origin:'null'}];
 for(const headers of cases)expect((await POST(request(rpc('tools/list'),headers))).status).toBe(403);
 expect(native.get).not.toHaveBeenCalled();
});
it('input limits and malformed JSON are rejected without reflection or database access',async()=>{
 const huge=request(rpc('tools/call',{padding:'a'.repeat(20000)}));expect((await POST(huge)).status).toBe(413);
 const bad=new Request(origin+'/api/mcp',{method:'POST',headers:{host:'mcp.example.test','content-type':'application/json'},body:'PRIVATE_CANARY {'});
 const reply=await POST(bad);expect(reply.status).toBe(400);expect(await reply.text()).not.toContain('PRIVATE_CANARY');expect(native.get).not.toHaveBeenCalled();
});
it('GET does not disclose records and no transport session grants private authority',async()=>{
 const r=await GET(new Request(origin+'/api/mcp',{headers:{host:'mcp.example.test',accept:'text/event-stream'}}));
 expect([200,405]).toContain(r.status);expect(native.get).not.toHaveBeenCalled();
 const reply=await POST(request(rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'legacy',version:'1'}})));
 expect(reply.status).toBe(200);const text=await reply.text();const body=reply.headers.get('content-type')?.includes('text/event-stream')?text.split('\n').find(line=>line.startsWith('data: '))!.slice(6):text;expect(JSON.parse(body)).toMatchObject({result:{protocolVersion:'2025-06-18'}});
});
it('request deadline returns a sanitized bounded response on a stalled native reader',async()=>{
 const handler=createPublicMcpHttp({memory:{get:()=>new Promise(()=>{})},origin,timeoutMs:20});
 await (await handler(request(rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'deadline',version:'1'}})))).text();
 const result=await handler(request(rpc('tools/call',{name:'read_public_memory',arguments:{id:memoryId}}),{'mcp-protocol-version':'2025-06-18'}));
 expect(result.status).toBe(503);expect(await result.text()).not.toContain('password');
});

it('an already aborted request performs no native reading',async()=>{
 const controller=new AbortController();controller.abort();
 const req=new Request(request(rpc('tools/call',{name:'read_public_memory',arguments:{id:memoryId}}),{'mcp-protocol-version':'2025-06-18'}),{signal:controller.signal});
 expect((await POST(req)).status).toBe(503);expect(native.get).not.toHaveBeenCalled();
});
it('chunked oversized input and a stalled input stream are bounded without native access',async()=>{
 const body=new ReadableStream<Uint8Array>({start(c){c.enqueue(new Uint8Array(9000));c.close();}});
 const req=new Request(origin+'/api/mcp',{method:'POST',headers:{host:'mcp.example.test','content-type':'application/json'},body,duplex:'half'} as RequestInit);
 expect((await POST(req)).status).toBe(413);
 let cancelled=false;const stalled=new ReadableStream<Uint8Array>({cancel(){cancelled=true;}});
 const input=new Request(origin+'/api/mcp',{method:'POST',headers:{host:'mcp.example.test','content-type':'application/json'},body:stalled,duplex:'half'} as RequestInit);
 const handler=createPublicMcpHttp({origin,memory:native,timeoutMs:20});expect((await handler(input)).status).toBe(503);
 expect(cancelled).toBe(true);expect(native.get).not.toHaveBeenCalled();
});
