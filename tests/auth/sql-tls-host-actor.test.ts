import {afterEach,describe,expect,it,vi} from 'vitest';
import {protectedDetailTransaction} from '../../src/lib/database.server';

const fixture=vi.hoisted(()=>({
 getUser:vi.fn(),
 connect:vi.fn(),
}));
vi.mock('server-only',()=>({}));
vi.mock('pg',()=>({Pool:class{on(){} connect(){return fixture.connect();}}}));
vi.mock('../../src/lib/supabase/server',()=>({
 userClient:async()=>({auth:{getUser:fixture.getUser}}),
}));

const host='beta-homolog.digitap.com.br';
const activity='11111111-1111-4111-8111-111111111111';
const member='22222222-2222-4222-8222-222222222222';
function closeBeta(){
 vi.stubEnv('VERCEL','1');
 vi.stubEnv('VERCEL_PROJECT_ID','prj_4VYoWBzr1DrF52gD67qTxzL1Lcma');
 vi.stubEnv('VERCEL_URL','deployment.vercel.app');
 vi.stubEnv('APP_ORIGIN','https://'+host);
 vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
 vi.stubEnv('DIGITAP_BETA_PARTICIPANT_IDS',member);
 vi.stubEnv('DIGITAP_QUALIFICATION_DETAIL_ID',activity);
 const request=new Request('https://'+host+'/api/public/atividades/'+activity,{headers:{host}});
 return {request};
}
afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks();});
describe('recibo TLS hospedado com autorização própria',()=>{
 it.each([
  {id:member},
  {id:activity,email_confirmed_at:'2026-12-19T17:00:00Z'},
 ])('recusa identidade sem admissão efetiva antes do SQL',async user=>{
  const {request}=closeBeta();
  fixture.getUser.mockResolvedValue({data:{user},error:null});
  const confirm=vi.fn();
  const transaction=protectedDetailTransaction(request,activity,confirm,confirm);
  expect(transaction).toBeTypeOf('function');
  await expect(transaction!(async()=>null)).rejects.toThrow('Beta SQL/TLS qualification refused');
  expect(fixture.connect).not.toHaveBeenCalled();
  expect(confirm).not.toHaveBeenCalled();
 });
 it('recusa o ID não selecionado sem autenticar ou emitir recibo',()=>{
  const {request}=closeBeta();
  const confirm=vi.fn();
  expect(protectedDetailTransaction(request,member,confirm,confirm)).toBeUndefined();
  expect(fixture.getUser).not.toHaveBeenCalled();
  expect(confirm).not.toHaveBeenCalled();
 });
});
