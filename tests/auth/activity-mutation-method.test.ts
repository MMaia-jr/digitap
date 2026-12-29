import {afterEach, expect, it, vi} from 'vitest';

vi.mock('server-only', () => ({}));
import {PATCH as editDraft} from '../../src/app/api/atividades/[id]/route';
import {PATCH as editPlan} from '../../src/app/api/atividades/[id]/planejamento/route';
import {activities} from '../../src/lib/activities/service.server';
import {handleMutation} from '../../src/lib/auth/http.server';

import {POST as createPlan} from '../../src/app/api/atividades/[id]/planejamento/route';

const id='ba1f1bff-d311-4b95-bb15-66c7a33acb87';
const origin='http://127.0.0.1:3215';

function request(method: string, hostOrigin=origin, host=new URL(origin).host, body='{"versao_esperada":1}'): Request {
  const native=new Request(origin+'/api/atividades/'+id, {method,
    headers:{origin:hostOrigin,host,'content-type':'application/json'},
    body});
  // A hosting adapter can pass a Request-shaped instance from another implementation.
  return {method:native.method,headers:native.headers,body:native.body,
    url:native.url,[Symbol.toStringTag]:'Request'} as unknown as Request;
}

afterEach(()=>vi.restoreAllMocks());

it('edits an activity by consuming the original PATCH request body', async ()=>{
  const update=vi.spyOn(activities,'update').mockResolvedValue({id} as never);
  const r=await editDraft(request('PATCH'),{params:Promise.resolve({id})});
  expect(r.status).toBe(200);
  expect(update).toHaveBeenCalledWith(id,{versao_esperada:1});
});

it('edits the execution plan without reconstructing the hosting request', async ()=>{
  const update=vi.spyOn(activities,'updateExecutionPlan').mockResolvedValue({id} as never);
  const r=await editPlan(request('PATCH'),{params:Promise.resolve({id})});
  expect(r.status).toBe(200);
  expect(update).toHaveBeenCalledWith(id,{versao_esperada:1});
});

it('still refuses a cross-origin PATCH and a PATCH sent to a POST-only consumer', async ()=>{
  const update=vi.spyOn(activities,'update').mockResolvedValue({id} as never);
  const r=await editDraft(request('PATCH','https://other.invalid'),{params:Promise.resolve({id})});
  expect(r.status).toBe(403);
  expect(update).not.toHaveBeenCalled();
  const run=vi.fn();
  expect((await handleMutation(request('PATCH'),origin,run)).status).toBe(405);
  expect(run).not.toHaveBeenCalled();
});

it.each([
  { method: 'PATCH', site: 'https://other.invalid', host: '127.0.0.1:3215', body: '{}', status: 403 },
  { method: 'PATCH', site: origin, host: 'other.invalid', body: '{}', status: 403 },
  { method: 'POST', site: origin, host: '127.0.0.1:3215', body: '{}', status: 405 },
  { method: 'PATCH', site: origin, host: '127.0.0.1:3215', body: '{', status: 400 },
  { method: 'PATCH', site: origin, host: '127.0.0.1:3215', body: ' '.repeat(131073), status: 413 },
])('declines planning mutation before invoking the writer (HTTP $status)', async ({method, site, host, body, status}) => {
  const update=vi.spyOn(activities,'updateExecutionPlan');
  const response=await editPlan(request(method,site,host,body),{params:Promise.resolve({id})});
  expect(response.status).toBe(status);
  expect(update).not.toHaveBeenCalled();
});

it('accepts POST through the existing planning creation route', async () => {
  const create=vi.spyOn(activities,'createExecutionPlan').mockResolvedValue({id} as never);
  const response=await createPlan(request('POST',origin,undefined,'{"recursos":[]}'),{params:Promise.resolve({id})});
  expect(response.status).toBe(200);
  expect(create).toHaveBeenCalledWith(id,{recursos:[]});
});
