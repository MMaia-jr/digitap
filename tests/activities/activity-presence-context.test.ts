import {expect,it,vi} from 'vitest';
import type {Sql,Transaction} from '../../src/lib/database.server';
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:vi.fn()}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:vi.fn()}));
import {createActivityService} from '../../src/lib/activities/service.server';
const pf='10000000-0000-4000-8000-000000000001',collective='20000000-0000-4000-8000-000000000001',foreign='30000000-0000-4000-8000-000000000001',id='40000000-0000-4000-8000-000000000001',account='50000000-0000-4000-8000-000000000001',user='60000000-0000-4000-8000-000000000001';
const draft={titulo:'Contexto escolhido',descricao:'Exercício sintético de contexto explícito.',inicio_previsto:'2030-01-02T12:00:00Z',orientacao_acesso:'Somente QA local.'};
const project='70000000-0000-4000-8000-000000000001';
function setup(subjectId?:string,revoked=false,projectActive=false){
 const q=vi.fn(async(text:string,values?:unknown[])=>{
  if(text.includes('from public.contas_acesso'))return{rows:[{id:account,auth_user_id:user,papel:'publicador',situacao:'ativa',organizacao_id:null}]};
  if(text.includes("s.tipo='coletivo_informal'"))return{rows:revoked?[]:[{id:collective}]};
  if(text.includes('from public.pessoas_fisicas'))return{rows:[{id:pf}]};
  if(text.includes('from public.projetos p'))return{rows:projectActive&&values?.[0]===project&&values?.[1]===pf?[{id:project}]:[]};
  if(text.startsWith('select sujeito_id from public.atividades'))return{rows:[{sujeito_id:pf}]};
  if(text.includes('insert into public.atividades'))return{rows:[{id,...draft,inicio_previsto:draft.inicio_previsto,criado_por_sujeito_id:values?.[0],estado_editorial:'rascunho',versao_submetida:1}]};
  if(text.includes('from public.atividades')&&text.includes('where id=$1'))return{rows:values?.[1]===pf?[{id,...draft,estado_editorial:'rascunho',versao_submetida:1}]:[]};
  return{rows:[],rowCount:0};
 });
 const tx=(async(run:(sql:Sql)=>Promise<unknown>)=>run({query:q} as unknown as Sql)) as Transaction;
 const service=createActivityService({subjectId,verifyUser:async()=>({id:user,email_confirmed_at:'confirmed'}),transaction:tx,now:()=>new Date('2030-01-01T00:00:00Z')});
 return{service,q};
}
it('uses the explicit personal presence instead of the first collective link',async()=>{const s=setup(pf);await s.service.create(draft);const insert=s.q.mock.calls.find(([sql])=>sql.includes('insert into public.atividades'));expect(insert?.[1]?.[0]).toBe(pf);expect(insert?.[1]?.[1]).toBe(account);});
it('lists only the explicitly selected personal context',async()=>{const s=setup(pf);await s.service.list();const list=s.q.mock.calls.find(([sql])=>sql.includes('from public.atividades')&&sql.includes('order by'));expect(list?.[1]?.[0]).toBe(pf);});
it('preserves creation under an explicitly authorized collective',async()=>{const s=setup(collective);await s.service.create(draft);expect(s.q.mock.calls.find(([sql])=>sql.includes('insert into public.atividades'))?.[1]?.[0]).toBe(collective);});
it('does not substitute another presence when the chosen one is unauthorized',async()=>{const s=setup(foreign);await expect(s.service.create(draft)).rejects.toMatchObject({status:404});expect(s.q.mock.calls.some(([sql])=>sql.includes('insert into public.atividades'))).toBe(false);});
it('revoked collective authority cannot fall back to a personal write',async()=>{const s=setup(collective,true);await expect(s.service.create(draft)).rejects.toMatchObject({status:404});expect(s.q.mock.calls.some(([sql])=>sql.includes('insert into public.atividades'))).toBe(false);});
it('recovers an existing personal activity even when the actor also administers a collective',async()=>{const s=setup();await expect(s.service.get(id)).resolves.toMatchObject({id});});
it('requires a choice for an unscoped creation when PF and collective are both available',async()=>{const s=setup();await expect(s.service.create(draft)).rejects.toMatchObject({status:422});expect(s.q.mock.calls.some(([sql])=>sql.includes('insert into public.atividades'))).toBe(false);});
it('does not choose a collective implicitly for an ambiguous unscoped list',async()=>{const s=setup();await expect(s.service.list()).rejects.toMatchObject({status:422});});
it('COOP-02 criação explícita reconfirma colaboração ativa e mantém projeto correto no insert',async()=>{
 const s=setup(pf,false,true);await s.service.create({...draft,projeto_id:project});
 const check=s.q.mock.calls.find(([sql])=>sql.includes('from public.projetos p'));
 expect(check?.[0]).toContain("v.status='ativo'");expect(check?.[1]).toEqual([project,pf,null]);
 const insert=s.q.mock.calls.find(([sql])=>sql.includes('insert into public.atividades'));
 expect(insert?.[1]?.[7]).toBe(project);
 expect(s.q.mock.calls.findIndex(([sql])=>sql.includes('from public.projetos p'))).toBeLessThan(s.q.mock.calls.findIndex(([sql])=>sql.includes('insert into public.atividades')));
});
it.each(['revoked','foreign'])('COOP-02 requisição manipulada com projeto %s é rejeitada antes da persistência',async kind=>{
 const s=setup(pf,false,kind==='foreign');const requested=kind==='foreign'?foreign:project;
 await expect(s.service.create({...draft,projeto_id:requested})).rejects.toMatchObject({status:422,fields:{projeto_id:expect.any(String)}});
 expect(s.q.mock.calls.some(([sql])=>sql.includes('insert into public.atividades'))).toBe(false);
});

it('projects the creation date only for the private lists that request it',async()=>{
 const {service,q}=setup(pf);
 const created=new Date('2026-12-19T15:00:00Z');
 const base=q.getMockImplementation()!;
 q.mockImplementation(async(sql,args)=>{
  if(sql.includes('from public.atividades')&&sql.includes('order by criada_em')){
   const row={id,...draft,estado_editorial:'rascunho',versao_submetida:1};
   return {rows:[sql.includes(',criada_em,')?{...row,criada_em:created}:row]};
  }
  return base(sql,args);
 });
 await expect(service.list({includeCreatedAt:true})).resolves.toMatchObject([{id,criada_em:created.toISOString()}]);
 const selected=q.mock.calls.find(([sql])=>sql.includes(',criada_em,'));
 expect(selected?.[1]).toEqual([pf,account]);
 const [defaultItem]=await service.list();
 expect(defaultItem).not.toHaveProperty('criada_em');
});
