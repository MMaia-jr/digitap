import {expect,it} from 'vitest';
import {advance,view,type CooperationEvent} from '../../src/lib/cooperation/domain';
const now=new Date('2026-11-26T23:00:00Z');
const context={requester:'loja',provider:'tecnica'};
const provider={subject:'tecnica',account:'conta-tecnica'};
const requester={subject:'loja',account:'conta-loja'};
const offer={kind:'proposta',expected:0,text:'Reparo da ferramenta e teste na bancada.',amount:24000,expires:'2026-11-30',modality:'remunerada'} as const;
const accept={kind:'aceite',expected:1} as const;
const append=(events:CooperationEvent[],actor:typeof provider,input:Parameters<typeof advance>[3])=>[...events,advance(events,context,actor,input,now)];
it('accepts only reciprocal explicit decisions on the same version',()=>{
 const first=append([],provider,offer);
 expect(view(first,now).agreement).toBe(false);
 const one=append(first,provider,accept);
 expect(view(one,now).agreement).toBe(false);
 expect(()=>append(one,{...requester,account:provider.account},accept)).toThrow();
 expect(view(append(one,requester,accept),now).agreement).toBe(true);
});
it('keeps revisions, requires renewed acceptance and rejects expired versions',()=>{
 const one=append(append([],provider,offer),provider,accept);
 const revised=append(one,requester,{...offer,expected:1,amount:25000});
 expect(revised.map(event=>event.version)).toEqual([1,1,2]);
 expect(()=>append(revised,provider,accept)).toThrow();
 expect(view(revised,now).accepted).toEqual([]);
 expect(()=>advance(revised,context,provider,{...accept,expected:2},new Date('2026-12-01T12:00:00Z'))).toThrow();
});
it('records payment independently and targets the precise declared execution for receipt',()=>{
 const accepted=append(append(append([],provider,offer),provider,accept),requester,accept);
 const paid=append(accepted,requester,{kind:'pagamento',expected:1,amount:24000,occurred:'2026-11-26',text:'Pagamento sintético declarado.'});
 expect(()=>append(paid,requester,{kind:'recebimento',expected:1,target:4,text:'Recebimento parcial.'})).toThrow();
 const executed=append(paid,provider,{kind:'realizacao',expected:1,text:'Teste da ferramenta efetuado.',occurred:'2026-11-26'});
 expect(append(executed,requester,{kind:'recebimento',expected:1,target:5,text:'Recebi a ferramenta e revisei o teste.',occurred:'2026-11-26'})).toHaveLength(6);
});
it('accepts a contribution without a price and keeps a separate bilateral lane',()=>{
 const community={...offer,modality:'voluntaria',amount:undefined} as const;
 expect(()=>append([],provider,{...community,amount:1})).toThrow();
 const history=append(append(append([],provider,community),provider,accept),requester,accept);
 expect(view(history,now).agreement).toBe(true);
 expect(view([],now).agreement).toBe(false);
 expect(()=>append(history,requester,{kind:'pagamento',expected:1,amount:1,text:'Declaração',occurred:'2026-11-26'})).toThrow();
});
it('keeps recusal and withdrawal separate and prevents either from erasing an agreement',()=>{
 const open=append([],provider,offer);
 expect(()=>append(open,provider,{kind:'recusa',expected:1})).toThrow();
 expect(view(append(open,requester,{kind:'recusa',expected:1}),now).status).toBe('recusa');
 expect(view(append(open,provider,{kind:'desistencia',expected:1}),now).status).toBe('desistencia');
 const history=append(append(open,provider,accept),requester,accept);
 expect(()=>append(history,provider,{...offer,expected:1})).toThrow();
});
