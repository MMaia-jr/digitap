import {it,expect,vi} from 'vitest';
vi.mock('server-only',()=>({}));
vi.mock('../../src/lib/commerce/presences.server',()=>({commercialPresence:vi.fn(async()=>null)}));
vi.mock('../../src/lib/queries/profiles.server',()=>({profileUser:vi.fn(),ownedProfile:vi.fn(async()=>null)}));
import {createCommerceService} from '../../src/lib/commerce/service.server';
import {commercialPresence} from '../../src/lib/commerce/presences.server';
import type {Sql} from '../../src/lib/database.server';
import type {Negotiation} from '../../src/lib/cooperation/negotiations.server';
import type {CooperationEvent} from '../../src/lib/cooperation/domain';
it('visitante não consulta pedidos ou valores privados',async()=>{const tx=vi.fn();const s=createCommerceService({actor:async()=>null,transaction:tx});await expect(s.read('10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002')).rejects.toMatchObject({status:401});expect(tx).not.toHaveBeenCalled();});
it('troca de presença recusa acesso antes de consultar o pedido',async()=>{const query=vi.fn();const s=createCommerceService({actor:async()=>({id:'auth',email_confirmed_at:'ok'}),transaction:async fn=>fn({query})});await expect(s.read('10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002')).rejects.toMatchObject({status:404});expect(query.mock.calls.every(([sql])=>String(sql).includes('pg_advisory_xact_lock'))).toBe(true);});
it('não permite anexar relato de outra atividade como evidência comercial sem contrato de autorização',async()=>{const tx=vi.fn();const s=createCommerceService({actor:async()=>({id:'auth',email_confirmed_at:'ok'}),transaction:tx});await expect(s.act('10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003',{kind:'realizacao',expected:1,requestId:'10000000-0000-4000-8000-000000000004',text:'Declaração',occurred:'2026-11-27',authorRecord:'10000000-0000-4000-8000-000000000005'})).rejects.toMatchObject({status:422});expect(tx).not.toHaveBeenCalled();});

it('comércio usa a identidade compartilhada, preserva cotação/aceites/retry e isola compras',async()=>{
 const id=(n:number)=>`d1260000-0000-4000-8000-${String(n).padStart(12,'0')}`;
 const buyer=id(1),provider=id(2),account=id(3),p1=id(4),p2=id(5);
 const negotiations:Negotiation[]=[],events:(CooperationEvent&{requestId:string})[]=[],quotes:{purchase:string;provider_id:string;version:number;request_version:number;expires:string;delivery:string;quality:string;payment:string;freight:string;freight_cents:null;total_cents:number;created_at:string}[]=[];
 const roots=[p1,p2].map(id=>({id,buyer_id:buyer,account_id:buyer,version:1,state:'open',selected_provider_id:null as string|null,selected_quote_version:null as number|null,origin_id:null}));
 vi.mocked(commercialPresence).mockImplementation(async (_sql,_auth,sid)=>({id:sid,conta_id:sid===buyer?buyer:account,tipo:'pessoa_fisica',canEdit:true,canSend:true,escopos:['editar','enviar']} as never));
 const query=vi.fn(async(sql:string,v:unknown[]=[])=>{
  if(sql.includes('pg_advisory'))return{rows:[]};
  if(sql.includes('from public.commercial_requests'))return{rows:roots.filter(r=>r.id===v[0])};
  if(sql.includes('from public.commercial_access'))return{rows:[{provider_id:provider,active:true}]};
  if(sql.includes('from public.commercial_revisions'))return{rows:[{title:'Pedido',delivery_from:'2099-01-01',delivery_by:'2099-12-31',quality:'Qualidade',baseline_cents:null}]};
  if(sql.includes('from public.commercial_items'))return{rows:[{description:'Item',quantity_milli:'1000',unit:'un'}]};
  if(sql.startsWith('insert into public.cooperation_negotiations')){
   const [id,activity_id,need_id,purchase_id,requester_id,provider_id,interest_id,legacy,started_by_account_id,start_request_id]=v;const n={id,activity_id,need_id,purchase_id,requester_id,provider_id,interest_id,legacy,started_by_account_id,start_request_id} as Negotiation;negotiations.push(n);return{rows:[n]};
  }
  if(sql.includes('from public.cooperation_negotiations'))return{rows:negotiations.filter(n=>sql.includes('where id=$1')?n.id===v[0]:n.purchase_id===v[0]&&n.provider_id===v[1])};
  if(sql.includes('from public.cooperation_events')){expect(sql).toContain('where negotiation_id=$1');return{rows:events.filter(e=>e.negotiationId===v[0])};}
  if(sql.startsWith('insert into public.cooperation_events')){
   expect(sql).toContain('negotiation_id');const[nid,,,,,,subject,actorAccount,sequence,requestId,kind,version,payload,created]=v;
   const e={negotiationId:nid,sequence,legacySequence:200+events.length,requestId,kind,version,payload:JSON.parse(String(payload)),created,subject,account:actorAccount} as CooperationEvent&{requestId:string};events.push(e);return{rows:[{sequence:e.legacySequence}]};
  }
  if(sql.startsWith('insert into public.commercial_quotes')){quotes.push({purchase:String(v[0]),provider_id:String(v[2]),version:Number(v[3]),request_version:Number(v[1]),expires:String(v[5]),delivery:String(v[6]),quality:String(v[7]),payment:String(v[8]),freight:String(v[9]),freight_cents:null,total_cents:Number(v[11]),created_at:'2026-12-06T12:00:00Z'});return{rows:[]};}
  if(sql.startsWith('insert into public.commercial_quote_items'))return{rows:[]};
  if(sql.includes('from public.commercial_quote_items'))return{rows:[{position:1,quantity_milli:'1000',unit:'un',unit_cents:'100'}]};
  if(sql.includes('from public.commercial_quotes'))return{rows:quotes.filter(q=>q.purchase===v[0]&&q.provider_id===v[1]&&q.version===v[2])};
  if(sql.startsWith('update public.commercial_requests')){const r=roots.find(r=>r.id===v[0])!;r.state='selected';r.selected_provider_id=String(v[1]);r.selected_quote_version=Number(v[2]);return{rows:[]};}
  throw Error('Unexpected commerce query: '+sql);
 });
 const s=createCommerceService({transaction:fn=>fn({query} as unknown as Sql),actor:async()=>({id:id(9),email_confirmed_at:'synthetic'})});
 const quote={expires:'2099-12-31',delivery:'2099-02-01',quality:'Qualidade',payment:'Após entrega',freight:'included',items:[{position:1,quantity:'1',unit:'un',unitCents:100}],totalCents:100};
 try{
  await s.quote(provider,p1,1,0,quote);await s.quote(provider,p2,1,0,quote);
  expect(negotiations).toHaveLength(2);expect(negotiations[0].id).not.toBe(negotiations[1].id);
  expect(events.map(e=>[e.sequence,e.version])).toEqual([[1,1],[1,1]]);
  await s.act(buyer,p1,provider,{kind:'aceite',expected:1,requestId:id(20)});
  await s.act(provider,p1,provider,{kind:'aceite',expected:1,requestId:id(21)});
  expect(await s.act(provider,p1,provider,{kind:'aceite',expected:1,requestId:id(21)})).toMatchObject({repeated:true});
  expect(events.filter(e=>e.negotiationId===negotiations[1].id)).toHaveLength(1);
  expect(query.mock.calls.some(([sql])=>sql.includes('cooperation_negotiations')&&sql.includes('for update'))).toBe(true);
 }finally{vi.mocked(commercialPresence).mockResolvedValue(null);}
});
