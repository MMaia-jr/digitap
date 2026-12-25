import { describe, expect, it, vi } from 'vitest';
import { issueBetaInvitation, type AdmissionStore, type Invitation } from '../../src/lib/beta-admissions/issue';

const owner='30000000-0000-4000-8000-000000000001';
const first='30000000-0000-4000-8000-000000000010';
const second='30000000-0000-4000-8000-000000000011';
const member='30000000-0000-4000-8000-000000000021';
const contact='participante@example.invalid';

function setup(){
 const rows=new Map<string,Invitation>();
 const store:AdmissionStore={
  async current(id){return rows.get(id)!;},
  async reserve(id,email){
   const existing=rows.get(id);
   if(existing)return {entry:existing,created:false};
   if(rows.size>=1)throw Error('capacity');
   const entry:Invitation={id,email,status:'reserved',userId:null};
   rows.set(id,entry);
   return {entry,created:true};
  },
  async dispatch(id,userId,send){
   const entry=rows.get(id);
   if(entry?.status!=='sending'||entry.userId!==userId)return null;
   return store.advance(id,'sending',await send());
  },
  async advance(id,expected,state,userId){
   const old=rows.get(id);
   if(!old||old.status!==expected||old.status==='revoked')return null;
   const entry={...old,status:state,userId:userId??old.userId};
   rows.set(id,entry);
   return entry;
  },
 };
 const verify=vi.fn(async()=>{});
 const register=vi.fn(async()=>({userId:member}));
 const send=vi.fn(async()=>({userId:member}));
 const issue=(id=first,email=contact)=>issueBetaInvitation({id,email,actor:owner},store,{register,verify,send});
 return {rows,issue,register,verify,send};
}

describe('convite Beta, efeitos e gerações',()=>{
 it('reserva antes do provedor e consome a mesma operação uma vez',async()=>{
  const x=setup();
  x.register.mockImplementation(async()=>{expect(x.rows.get(first)?.status).toBe('reserved');return {userId:member};});
  x.send.mockImplementation(async()=>{expect(x.rows.get(first)?.status).toBe('sending');return {userId:member};});
  const [initial,retry]=await Promise.all([x.issue(),x.issue()]);
  expect(initial.status).toBe('provider_accepted');
  expect(retry.id).toBe(first);
  expect(x.send).toHaveBeenCalledExactlyOnceWith(contact,member,first);
 });
 it('não despacha segundo convite quando as duas reservas disputam a última vaga',async()=>{
  const x=setup();
  const results=await Promise.allSettled([x.issue(),x.issue(second,'outra@example.invalid')]);
  expect(results.map(r=>r.status)).toEqual(['fulfilled','rejected']);
  expect(x.send).toHaveBeenCalledOnce();
 });
 it('mantém uma tentativa incerta ocupando vaga e não reenvia em retry',async()=>{
  const x=setup();
  x.send.mockRejectedValueOnce(new Error('transport details'));
  expect((await x.issue()).status).toBe('uncertain');
  expect((await x.issue()).status).toBe('uncertain');
  await expect(x.issue(second,'outra@example.invalid')).rejects.toThrow('capacity');
  expect(x.send).toHaveBeenCalledOnce();
 });
 it('recusa mudar o destinatário ao reutilizar uma chave de operação',async()=>{
  const x=setup();
  await x.issue();
  await expect(x.issue(first,'outra@example.invalid')).rejects.toThrow();
  expect(x.send).toHaveBeenCalledOnce();
 });
 it('não inicia o envio quando a revogação vence durante a consulta da identidade',async()=>{
  const x=setup();
  x.verify.mockImplementationOnce(async()=>{
   x.rows.set(first,{...x.rows.get(first)!,status:'revoked'});
  });
  expect((await x.issue()).status).toBe('revoked');
  expect(x.send).not.toHaveBeenCalled();
 });
 it('um recebimento tardio não recupera a vaga revogada nem altera uma nova geração',async()=>{
  const x=setup();
  x.send.mockImplementationOnce(async()=>{
   const original=x.rows.get(first)!;
   x.rows.delete(first);
   x.rows.set(second,{...original,id:second,status:'reserved'});
   x.rows.set(first,{...original,status:'revoked'});
   return {userId:member};
  });
  expect((await x.issue()).status).toBe('revoked');
  expect(x.rows.get(second)?.status).toBe('reserved');
 });
});
