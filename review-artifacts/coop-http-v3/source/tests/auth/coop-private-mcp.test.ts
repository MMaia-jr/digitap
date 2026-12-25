import { expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';
import { createCooperationMcp } from '../../src/lib/discussions/coop-mcp.server';

vi.mock('server-only', () => ({}));
const origin = 'http://127.0.0.1:3215';
const token = 'Bearer ' + 'a'.repeat(64);
const ref = '33333333-3333-4333-8333-333333333333';
function request(method: string, params = {}, authorization = token, path = '/api/beta/codex') {
  return new Request(origin+path,{method:'POST',headers:{host:'127.0.0.1:3215',authorization,
    'content-type':'application/json',accept:'application/json, text/event-stream'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
}
async function reply(response:Response) {
  const text = await response.text();
  const data = response.headers.get('content-type')?.includes('text/event-stream')
    ? text.split('\n').find(line=>line.startsWith('data: '))?.slice(6) : text;
  return JSON.parse(data ?? '');
}
it('encaminha uma requisição Fetch de outro runtime sem perder o mandato privado', async () => {
  const { Request: EdgeRequest } = createRequire(import.meta.url)('next/dist/compiled/@edge-runtime/primitives') as
    { Request: typeof Request };
  const authorize = vi.fn().mockResolvedValue({});
  const operate = vi.fn().mockResolvedValue({ agent: 'Codex' });
  const handler = createCooperationMcp({ origin, authorize, operate });
  const incoming = new EdgeRequest(origin + '/api/beta/codex', {
    method: 'POST',
    headers: { host: '127.0.0.1:3215', authorization: token, 'content-type': 'application/json',
      accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name: 'read_team_task', arguments: {} } }),
  });
  const response = await handler(incoming);
  expect(response.status).toBe(200);
  expect(await reply(response)).toMatchObject({
    result: { content: [{ type: 'text', text: JSON.stringify({ agent: 'Codex' }) }] },
  });
  expect(authorize).toHaveBeenCalledExactlyOnceWith(token);
  expect(operate).toHaveBeenCalledExactlyOnceWith(token, { action: 'read' });
});
it('vincula a descoberta e a chamada privada ao bearer, sem misturar a rota pública', async () => {
  const authorize = vi.fn().mockResolvedValue({});
  const operate = vi.fn().mockResolvedValue({request:{id:ref,version:1,text:'Contexto privado'},agent:'Codex'});
  const handler = createCooperationMcp({origin,authorize,operate});
  expect((await handler(request('tools/list',{},'', '/api/mcp'))).status).toBe(404);
  expect((await handler(request('tools/list',{},''))).status).toBe(401);
  const catalog = await reply(await handler(request('tools/list')));
  expect(catalog.result.tools.map((tool:{name:string})=>tool.name)).toEqual(['read_team_task','contribute_to_team_task']);
  const result = await reply(await handler(request('tools/call',{name:'read_team_task',arguments:{}})));
  expect(result.result.content[0].text).toContain('Contexto privado');
  expect(operate).toHaveBeenCalledExactlyOnceWith(token,{action:'read'});
});
it('revalida a credencial por requisição, e encaminha só a operação e seus argumentos admitidos', async () => {
  const authorize = vi.fn().mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('revoked'));
  const operate = vi.fn().mockResolvedValue({entryId:ref,repeated:false});
  const handler = createCooperationMcp({origin,authorize,operate});
  const args={request:{id:ref,version:1},text:'Revisão',commit:'c'.repeat(40)};
  const call=()=>request('tools/call',{name:'contribute_to_team_task',arguments:args});
  const first = await reply(await handler(call()));
  expect(JSON.parse(first.result.content[0].text)).toEqual({entryId:ref,repeated:false});
  expect((await handler(call())).status).toBe(401);
  expect(operate).toHaveBeenCalledExactlyOnceWith(token,{action:'contribute',...args});
});

it('recusa mandato, solicitação ou agente divergente no vínculo OAuth privado', async () => {
  const mandateId = '44444444-4444-4444-8444-444444444444';
  const issuer = 'https://issuer.example';
  const subject = 'work-owner';
  const authorize = vi.fn().mockResolvedValue({agent:'GPT',mandateId,requestId:ref,issuer,subject});
  const operate = vi.fn().mockResolvedValue({request:{id:ref,version:1,text:'Contexto privado'},agent:'GPT'});
  const handler = createCooperationMcp({origin,authorize,operate});
  const call = (agent: string, mandate: string, source: string | null, owner = subject) => {
    const input = request('tools/call',{name:'read_team_task',arguments:{}});
    input.headers.set('x-digitap-coop-agent',agent);
    input.headers.set('x-digitap-coop-mandate',mandate);
    input.headers.set('x-digitap-coop-issuer',issuer);
    input.headers.set('x-digitap-coop-subject',owner);
    if (source !== null) input.headers.set('x-digitap-coop-request',source);
    return handler(input);
  };
  expect((await call('Codex',mandateId,ref)).status).toBe(401);
  expect((await call('GPT',ref,ref)).status).toBe(401);
  expect((await call('GPT',mandateId,mandateId)).status).toBe(401);
  expect((await call('GPT',mandateId,null)).status).toBe(401);
  expect((await call('GPT',mandateId,ref,'another-account')).status).toBe(401);
  expect(operate).not.toHaveBeenCalled();
  expect((await call('GPT',mandateId,ref)).status).toBe(200);
  expect(operate).toHaveBeenCalledExactlyOnceWith(token,{action:'read'});
});


it('advertises OAuth scopes only for the Work catalog', async () => {
  const mandateId = '44444444-4444-4444-8444-444444444444';
  const issuer = 'https://issuer.example';
  const subject = 'work-owner';
  const authorize = vi.fn().mockResolvedValue({agent:'GPT',mandateId,requestId:ref,issuer,subject});
  const operate = vi.fn();
  const handler = createCooperationMcp({origin,authorize,operate});
  const ordinary = await reply(await handler(request('tools/list')));
  const work = request('tools/list');
  work.headers.set('x-digitap-coop-agent','GPT');
  work.headers.set('x-digitap-coop-mandate',mandateId);
  work.headers.set('x-digitap-coop-request',ref);
  work.headers.set('x-digitap-coop-issuer',issuer);
  work.headers.set('x-digitap-coop-subject',subject);
  const catalog = await reply(await handler(work));
  const schemes = (response: typeof catalog) =>
    response.result.tools.map((tool: { _meta?: { securitySchemes?: unknown } }) => tool._meta?.securitySchemes);
  expect(schemes(ordinary)).toEqual([undefined,undefined]);
  expect(schemes(catalog)).toEqual(Array(2).fill([{type:'oauth2',scopes:['contribute_to_team_task']}]));
  expect(operate).not.toHaveBeenCalled();
});

it('oferece somente a leitura da Memória Viva no catálogo de recuperação', async () => {
  const authorize=vi.fn().mockResolvedValue({});
  const operate=vi.fn().mockResolvedValue({agent:'Muse/TxAI',records:[]});
  const handler=createCooperationMcp({origin,authorize,operate,memoryOnly:true});
  const catalog=await reply(await handler(request('tools/list')));
  expect(catalog.result.tools.map((tool:{name:string})=>tool.name)).toEqual(['read_cooperative_memory']);
  await reply(await handler(request('tools/call',{name:'read_team_task',arguments:{}})));
  expect(operate).not.toHaveBeenCalled();
  const recovered=await reply(await handler(request('tools/call',{name:'read_cooperative_memory',arguments:{}})));
  expect(JSON.parse(recovered.result.content[0].text)).toEqual({agent:'Muse/TxAI',records:[]});
  expect(operate).toHaveBeenCalledExactlyOnceWith(token,{action:'recover-memory'});
});
