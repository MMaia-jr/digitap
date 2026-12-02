import {expect,it,vi} from 'vitest';
import {ActivityError} from '../../src/lib/activities/domain';
import type {PublicActivity} from '../../src/lib/activities/publication';
vi.mock('server-only',()=>({}));
const {get}=vi.hoisted(()=>({get:vi.fn()}));
vi.mock('../../src/lib/queries/records.server',()=>({publicRecords:{get}}));
import {portfolioEvidence} from '../../src/lib/queries/portfolio.server';

it('lê evidências com concorrência limitada, preservando autorização, ordem e falha parcial',async()=>{
 const activities=['a','b','c','d'].map(id=>({id})) as PublicActivity[];
 const controls=new Map<string,{resolve:(value:unknown)=>void;reject:(error:unknown)=>void}>();
 let active=0,peak=0;
 get.mockImplementation((id:string)=>{active++;peak=Math.max(peak,active);return new Promise((resolve,reject)=>controls.set(id,{resolve,reject})).finally(()=>active--);});
 const pending=portfolioEvidence(activities);
 try{
  await Promise.resolve();
  expect(get).toHaveBeenCalledTimes(2);
  controls.get('b')!.resolve({publicada_em:'2026-11-26',origem_informacao:'Declaração sintética',estado_apuracao:'declarado'});
  await vi.waitFor(()=>expect(controls.has('c')).toBe(true));
  controls.get('c')!.reject(new ActivityError(404,'Registro privado ou retirado.'));
  await vi.waitFor(()=>expect(controls.has('d')).toBe(true));
  controls.get('d')!.reject(new ActivityError(503,'Indisponível.'));
  controls.get('a')!.resolve({publicada_em:'2026-11-27',origem_informacao:'Declaração sintética',estado_apuracao:'declarado'});
  const result=await pending;
  expect(result.items.map(item=>item.activity.id)).toEqual(['a','b']);
  expect(result.unavailable).toBe(true);
  expect(peak).toBeLessThanOrEqual(2);
 }finally{
  // Encerra promises mesmo no RED, sem recursos ou dados externos.
  for(const c of controls.values())c.resolve({publicada_em:'2026-11-27',origem_informacao:'Exercício'});
 }
});
