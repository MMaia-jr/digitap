vi.mock('server-only',()=>({}));
import {beforeEach,expect,it,vi} from 'vitest';
import {createAuthorRecords} from '../../src/lib/activities/author-records.server';
const activity='d0400000-0000-4000-8000-000000000009',subject='d0200000-0000-4000-8000-000000000001';
const query=vi.fn(),owner=vi.fn(),published=vi.fn();
const transaction=vi.fn(async op=>op({query}));
const actor=vi.fn();
const service=createAuthorRecords({transaction:transaction as never,actor,owner,published});
beforeEach(()=>{vi.resetAllMocks();transaction.mockImplementation(async op=>op({query}));actor.mockResolvedValue({id:'user-a',email_confirmed_at:'yes'});owner.mockResolvedValue({conta_id:'account-a',pode_publicar_relato:true});published.mockResolvedValue({id:activity});query.mockResolvedValue({rows:[{id:'record-a',versao:1}]});});
it('R02 cada autor salva perspectiva ligada à mesma atividade sem criar outro evento',async()=>{
 await service.save(activity,{sujeito_id:subject,texto:'Compartilhei uma prática de cultivo e quero retomar a conversa.',publica:false,versao:0});
 expect(owner).toHaveBeenCalledWith(expect.anything(),'user-a',subject,true);
 expect(query).toHaveBeenCalledWith(expect.stringContaining('insert into public.registros_autorais'),[activity,subject,'account-a','Compartilhei uma prática de cultivo e quero retomar a conversa.',false]);
 expect(query.mock.calls.some(([sql])=>sql.includes('insert into public.atividades'))).toBe(false);
});
it('outro titular não pode escrever pela presença do autor',async()=>{
 owner.mockResolvedValue(null);
 await expect(service.save(activity,{sujeito_id:subject,texto:'Uma perspectiva que outra pessoa tentou atribuir.',publica:true,versao:0})).rejects.toMatchObject({status:403});
 expect(query).not.toHaveBeenCalled();
});
it('titular institucional com escopo de edição pode guardar relato privado e precisa de escopo de publicação para divulgá-lo',async()=>{
 owner.mockResolvedValue({conta_id:'account-a',tipo:'organizacao',pode_publicar_relato:false});
 const draft={sujeito_id:subject,texto:'Uma perspectiva revisada pelo titular responsável.',versao:0};
 await expect(service.save(activity,{...draft,publica:true})).rejects.toMatchObject({status:403});
 expect(query).not.toHaveBeenCalled();
 await expect(service.save(activity,{...draft,publica:false})).resolves.toMatchObject({versao:1});
});
it('revisão concorrente exige versão vigente sem sobrescrever',async()=>{
 query.mockResolvedValue({rows:[]});
 await expect(service.save(activity,{sujeito_id:subject,texto:'Uma perspectiva revisada pelo titular responsável.',publica:false,versao:2})).rejects.toMatchObject({status:409});
});
it('leitura pública e privada mantém predicado de visibilidade e identidade',async()=>{
 await service.list(activity);
 expect(query).toHaveBeenCalledWith(expect.stringContaining('(r.publica and'),[activity,'user-a']);
 expect(query.mock.calls[0][0]).toContain('c.auth_user_id=$2');
 expect(query.mock.calls[0][0]).toContain("o.estado_validacao='validada'");
});

it('portfólio recupera relato público pela atividade original e ignora publicação retirada',async()=>{
 query.mockResolvedValue({rows:[{id:'relato',atividade_id:activity,sujeito_id:subject,texto:'Minha contribuição.',publica:true}]});
 published.mockResolvedValue({id:activity,titulo:'Oficina comum'});
 const items=await service.bySubject(subject);
 expect(items).toHaveLength(1);expect(items[0].atividade_titulo).toBe('Oficina comum');
 expect(query).toHaveBeenCalledWith(expect.stringContaining("o.estado_validacao='validada'"),[subject,false]);
 published.mockRejectedValue(new (await import('../../src/lib/activities/domain')).ActivityError(404,'Retirada'));
 expect(await service.bySubject(subject)).toEqual([]);
});
it('consulta a atividade pública com a conexão da autoria já devolvida ao pool',async()=>{
 let transactionOpen=false;
 transaction.mockImplementation(async op=>{
  transactionOpen=true;
  try{return await op({query});}finally{transactionOpen=false;}
 });
 query.mockResolvedValue({rows:[{atividade_id:activity,sujeito_id:subject,publica:true}]});
 published.mockImplementation(async()=>{
  expect(transactionOpen).toBe(false);
  return {id:activity,titulo:'Oficina comum'};
 });
 expect(await service.bySubject(subject)).toHaveLength(1);
});
it('gestão da presença recusa relatos privados de outro titular',async()=>{
 owner.mockResolvedValue(null);
 await expect(service.bySubject(subject,true)).rejects.toMatchObject({status:403});
 expect(query).not.toHaveBeenCalled();
});
it('vínculo que perdeu autorização nunca entrega texto privado mesmo com linha retornada',async()=>{
 query.mockResolvedValue({rows:[{id:'relato',sujeito_id:subject,publica:false,texto:'Conteúdo privado'}]});
 owner.mockResolvedValue(null);
 expect(await service.list(activity)).toEqual([]);
});
