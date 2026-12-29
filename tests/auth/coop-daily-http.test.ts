import { expect, it, vi } from 'vitest';

vi.mock('server-only',()=>({}));
const calls=vi.hoisted(()=>({daily:vi.fn()}));
vi.mock('../../src/lib/discussions/coop-browser-admission.server',()=>({
  browserAdmissionScope:()=>({ownerId:'a',projectId:'b',groupId:'c',activityId:'d'}),
  dailyBrowserOperation:calls.daily,
}));
vi.mock('../../src/lib/discussions/codex-config',()=>({
  codexPilotEnabled:()=>false,cooperationMcpEnabled:()=>true,
}));
vi.mock('../../src/lib/discussions/codex.server',()=>({createCodexGroupOperation:()=>vi.fn()}));
vi.mock('../../src/lib/discussions/coop-web.server',()=>({
  createCooperationWeb:()=>vi.fn(),createWebCooperationOperation:()=>vi.fn(),
}));
vi.mock('../../src/lib/discussions/coop-memory.server',()=>({memoryGrant:()=>undefined}));
vi.mock('../../src/lib/discussions/coop-handoff.server',()=>({
  authorizedLocalReviews:()=>[],isAuthorizedLocalMuseRegrant:()=>false,
}));
vi.mock('../../src/lib/discussions/coop-admission.server',()=>({
  cooperationWindow:()=>undefined,isAuthorizedMuseFirst:()=>false,
}));
vi.mock('../../src/lib/discussions/coop-mcp.server',()=>({createCooperationMcp:()=>vi.fn()}));
vi.mock('../../src/lib/database.server',()=>({withCooperationTransaction:vi.fn()}));
vi.mock('../../src/lib/supabase/config.server',()=>({
  appOrigin:()=> 'https://beta.example',mutationOrigins:()=>[],
}));

import { POST } from '../../src/app/api/beta/codex/route';

const source='11111111-1111-4111-8111-111111111111';
const secret='a'.repeat(64);
function request(headers:Record<string,string>={}) {
  return new Request('https://beta.example/api/beta/codex',{
    method:'POST',headers:{origin:'https://beta.example',host:'beta.example',
      'content-type':'application/json','x-digitap-coop-daily':'1',
      'x-digitap-coop-source':source,
      cookie:`__Host-digitap-coop-remember=${secret}`,...headers},
    body:JSON.stringify({action:'read'}),
  });
}

it('usa a sessão diária somente pelo cookie e pelo destino canônico',async()=>{
  calls.daily.mockReset().mockResolvedValue({request:{id:source}});
  const accepted=await POST(request());
  expect(accepted.status).toBe(200);
  expect(await accepted.json()).toEqual({message:'Operação registrada.',result:{request:{id:source}}});
  expect(calls.daily).toHaveBeenCalledWith(expect.objectContaining({activityId:'d'}),secret,source,
    {action:'read'},expect.any(Function));
  const bearer=await POST(request({authorization:`Bearer ${secret}`}));
  expect(bearer.status).toBe(401);
  const wrongOrigin=await POST(request({origin:'https://other.example'}));
  expect(wrongOrigin.status).toBe(403);
  const missingCookie=await POST(request({cookie:''}));
  expect(missingCookie.status).toBe(401);
  expect(calls.daily).toHaveBeenCalledTimes(1);
});
