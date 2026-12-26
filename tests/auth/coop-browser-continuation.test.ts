import { beforeEach, expect, it, vi } from 'vitest';
vi.mock('server-only',()=>({}));

const ids = {
  owner:'11111111-1111-4111-8111-111111111111',
  project:'22222222-2222-4222-8222-222222222222',
  group:'33333333-3333-4333-8333-333333333333',
  activity:'44444444-4444-4444-8444-444444444444',
  request:'55555555-5555-4555-8555-555555555555',
  human:'66666666-6666-4666-8666-666666666666',
  codex:'77777777-7777-4777-8777-777777777777',
  binding:'88888888-8888-4888-8888-888888888888',
  mandate:'99999999-9999-4999-8999-999999999999',
};
const fixture=vi.hoisted(()=>({queries:[] as [string,unknown[]|undefined][],validPair:true}));
const viewer={conta_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  sujeito_id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',titular_projeto:true};
vi.mock('../../src/lib/database.server',()=>({withTransaction:async <T>(fn:(sql:{query:(sql:string,args?:unknown[])=>Promise<unknown>})=>Promise<T>)=>
  fn({query:async(sql:string,args?:unknown[])=>{
    fixture.queries.push([sql,args]);
    if(sql.includes('from public.atividades a'))return {rowCount:1,rows:[{}]};
    if(sql.includes('from digitap_beta.coop_browser_requests where id='))return {rows:[{
      id:'55555555-5555-4555-8555-555555555555',agent:'Muse/TxAI',status:'pending',
      session_digest:'d'.repeat(64),claim_deadline:new Date(Date.now()+60_000),continuation_id:null,
    }]};
    if(sql.includes('left join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id'))return {rows:[{
      author:'Titular',subject_id:viewer.sujeito_id,account_id:viewer.conta_id,mandate_id:null,
    }]};
    if(sql.includes('select c.id from public.comentarios_grupo_privado c'))return {rows:fixture.validPair?[{id:'77777777-7777-4777-8777-777777777777'}]:[]};
    if(sql.includes('insert into public.vinculos_clientes_coop'))return {rows:[{id:'88888888-8888-4888-8888-888888888888'}]};
    if(sql.includes('insert into public.mandatos_codex_grupo'))return {rows:[{id:'99999999-9999-4999-8999-999999999999'}]};
    return {rows:[],rowCount:1};
  }}),
}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:async()=>({auth:{getUser:async()=>({
  data:{user:{id:'11111111-1111-4111-8111-111111111111',email_confirmed_at:'now'}},error:null,
})}})}));
vi.mock('../../src/lib/beta-admissions/admission.server',()=>({requireBetaOwner:async()=>{}}));
vi.mock('../../src/lib/discussions/service.server',()=>({
  access:async()=>viewer,permittedGroup:async()=>({id:'33333333-3333-4333-8333-333333333333'}),
}));
import { decideBrowserAdmission } from '../../src/lib/discussions/coop-browser-admission.server';

const scope={ownerId:ids.owner,projectId:ids.project,groupId:ids.group,activityId:ids.activity};
beforeEach(()=>{fixture.queries=[];fixture.validPair=true;});

it('vincula nova fonte humana e resposta histórica exata em mandato Muse de revisão',async()=>{
  expect(await decideBrowserAdmission(scope,ids.request,'approve',ids.human,5,undefined,ids.codex))
    .toEqual({status:'approved'});
  const chain=fixture.queries.find(([sql])=>sql.includes('select c.id from public.comentarios_grupo_privado c'));
  expect(chain?.[1]).toEqual([ids.codex,ids.group,ids.activity,viewer.conta_id,viewer.sujeito_id,ids.human]);
  expect(chain?.[0]).toContain("cm.finalidade='responder'");
  expect(chain?.[0]).toContain("mm.finalidade='solicitar'");
  expect(chain?.[0]).toContain('human.id<>$6');
  expect(chain?.[0]).toContain("human.tipo='comentario'");
  const insert=fixture.queries.find(([sql])=>sql.includes('insert into public.mandatos_codex_grupo'));
  expect(insert?.[1]).toEqual([ids.group,ids.codex,'d'.repeat(64),5,expect.any(Date),
    'Muse/TxAI','revisar',ids.binding]);
  const update=fixture.queries.find(([sql])=>sql.includes('update digitap_beta.coop_browser_requests set status='));
  expect(update?.[1]).toEqual([ids.request,ids.human,ids.binding,ids.mandate,ids.owner,5,false,ids.codex,false]);
});

it('recusa par histórico sem cadeia de autoria e não emite concessão',async()=>{
  fixture.validPair=false;
  await expect(decideBrowserAdmission(scope,ids.request,'approve',ids.human,5,undefined,ids.codex))
    .rejects.toMatchObject({status:404});
  expect(fixture.queries.some(([sql])=>sql.includes('insert into public.mandatos_codex_grupo'))).toBe(false);
});
