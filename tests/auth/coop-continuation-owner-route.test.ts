import { expect, it, vi } from 'vitest';
vi.mock('server-only',()=>({}));
const calls=vi.hoisted(()=>({decide:vi.fn(), localAnswers:vi.fn()}));
vi.mock('../../src/lib/discussions/coop-browser-admission.server',()=>({
  browserAdmissionScope:()=>({ownerId:'11111111-1111-4111-8111-111111111111',
    projectId:'22222222-2222-4222-8222-222222222222',
    groupId:'33333333-3333-4333-8333-333333333333',
    activityId:'44444444-4444-4444-8444-444444444444'}),
  listBrowserAdmissions:async()=>({
    requests:[{id:'55555555-5555-4555-8555-555555555555',agent:'Muse/TxAI',
      status:'pending',created_at:new Date(),claim_deadline:new Date(Date.now()+60_000),
      continuation_id:null}],
    sources:[{id:'66666666-6666-4666-8666-666666666666',author:'Marcos',
      text:'Autorizo esta continuação'},
      {id:'77777777-7777-4777-8777-777777777777',author:'Codex',
        text:'Resposta anterior preservada'}],
    relations:[],activityTitle:'Cooperação para desenvolver o DigItap',
    continuations:[{id:'77777777-7777-4777-8777-777777777777',text:'Resposta anterior preservada',requester:'Muse/TxAI'}],
  }),
  decideBrowserAdmission:calls.decide,
  localAnswers:calls.localAnswers,
}));
vi.mock('../../src/lib/supabase/config.server',()=>({appOrigin:()=> 'https://beta.example.invalid'}));
import { GET,POST } from '../../src/app/meu-espaco/beta/coop/route';

const origin='https://beta.example.invalid';
const request=(init:RequestInit={})=>new Request(origin+'/meu-espaco/beta/coop',{
  ...init,headers:{host:'beta.example.invalid',...init.headers},
});

it('titular seleciona fonte humana e resposta anterior separadamente',async()=>{
  calls.decide.mockResolvedValue({status:'approved'});
  const view=await GET(request());
  const html=await view.text();
  expect(html).toContain('Continuar este trabalho');
  expect(html).toContain('Resposta anterior preservada');
  const cookie=view.headers.get('set-cookie')!.split(';')[0];
  const csrf=cookie.split('=')[1];
  const response=await POST(request({method:'POST',headers:{
    origin,'content-type':'application/x-www-form-urlencoded',cookie,
  },body:new URLSearchParams({
    action:'approve',csrf,id:'55555555-5555-4555-8555-555555555555',
    source:'66666666-6666-4666-8666-666666666666',
    continuation:'77777777-7777-4777-8777-777777777777',minutes:'5',relation:'',
  })}));
  expect(response.status).toBe(303);
  expect(calls.decide).toHaveBeenCalledWith(expect.anything(),
    '55555555-5555-4555-8555-555555555555','approve',
    '66666666-6666-4666-8666-666666666666',5,undefined,
    '77777777-7777-4777-8777-777777777777',false);
});

it('escolha de executor fica com o titular e exige CSRF',async()=>{
  vi.stubEnv('DIGITAP_ALE_LOCAL_RESPONSE','enabled');
  const source='66666666-6666-4666-8666-666666666666';
  const mandate='55555555-5555-4555-8555-555555555555';
  const answer={source,mandate,hash:'a'.repeat(64),body:'<demanda>',participant:mandate,
    executors:[{executor:'response:hermes',receipt:'E7-hermes'},{executor:'response:terceiro',receipt:'E7-terceiro'}]};
  calls.localAnswers.mockResolvedValue([answer]);
  try{
    const view=await GET(request());
    const html=await view.text();
    expect(html).toContain('&lt;demanda&gt;');
    expect(html).toContain('disponibilidade desconhecida');
    expect(html).toContain('<option value="">Escolha um executor</option>');
    expect(html).toContain('response:hermes');
    expect(html).toContain('response:terceiro');
    const cookie=view.headers.get('set-cookie')!.split(';')[0];
    const csrf=cookie.split('=')[1];
    const submit=(token:string)=>POST(request({method:'POST',headers:{
      origin,'content-type':'application/x-www-form-urlencoded',cookie,
    },body:new URLSearchParams({
      action:'authorizeLocalResponse',csrf:token,source,hash:answer.hash,
      selection:mandate+'|response:terceiro',commit:'b'.repeat(40),
    })}));
    expect((await submit('a'.repeat(64))).status).toBe(403);
    expect(calls.localAnswers).toHaveBeenCalledTimes(1);
    expect((await submit(csrf)).status).toBe(303);
    expect(calls.localAnswers).toHaveBeenLastCalledWith({
      action:'authorize',source,mandate,executor:'response:terceiro',hash:answer.hash,commit:'b'.repeat(40),
    });
  }finally{
    vi.unstubAllEnvs();
    calls.localAnswers.mockReset();
  }
});
