import {describe,expect,it} from 'vitest';
import {qualificationIngress} from '../../src/lib/sql-tls-observation.mjs';

const canonical='beta-homolog.digitap.com.br';
const generated='deployment.vercel.app';
const env={VERCEL_URL:generated,APP_ORIGIN:'https://'+canonical,DIGITAP_BETA_PERIMETER:'closed'};
const req=(authority:string, forwarded=authority, scheme='https')=>new Request(scheme+'://'+authority+'/api/public/atividades/test',{
 headers:{host:authority,'x-forwarded-host':forwarded},
});

describe('admissão do recibo SQL/TLS na rota de homologação',()=>{
 it('reconhece somente o host canônico no perímetro fechado',()=>{
  expect(qualificationIngress(req(canonical),env)).toBe('closed');
  expect(qualificationIngress(req(generated),env)).toBeNull();
  expect(qualificationIngress(req(canonical,generated),env)).toBeNull();
  expect(qualificationIngress(req(canonical,canonical,'http'),env)).toBeNull();
  expect(qualificationIngress(req(canonical),{...env,APP_ORIGIN:'https://other.example'})).toBeNull();
 });
 it('preserva o ensaio histórico vinculado à URL gerada',()=>{
  const previous={VERCEL_URL:generated};
  expect(qualificationIngress(req(generated),previous)).toBe('generated');
  expect(qualificationIngress(req(canonical),previous)).toBeNull();
 });
});
