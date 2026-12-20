import assert from 'node:assert/strict';
import test from 'node:test';
import {admitBetaOnline} from '../../scripts/beta-online-preflight.mjs';

const expected={poolerEndpoint:'postgresql://pool.example.invalid:6543/postgres',environment:2,projectId:'beta',productionProjectId:'prod',supabaseRef:'b'.repeat(20),
  productionSupabaseRef:'p'.repeat(20),tree:'a'.repeat(40),target:'preview',
  appOrigin:'https://beta.example.invalid',productionOrigin:'https://prod.example.invalid'};
const observation=()=>({databaseUrl:'postgresql://postgres.'+expected.supabaseRef+':fixture@pool.example.invalid:6543/postgres',productionGitHub:{projectRef:expected.productionSupabaseRef,repository:'MMaia-jr/digitap',deployToProduction:false,evidence:'fixture',observedOn:'2026-12-17'},projectId:'beta',tree:expected.tree,target:'preview',appOrigin:expected.appOrigin,
  resources:Object.fromEntries(['auth','storage','database','receipt','revocation'].map(k=>[k,expected.supabaseRef])),
  callbacks:[expected.appOrigin+'/auth/confirm'],authSignupDisabled:true,accessMode:'invite-only',tlsVerified:true,
  bucketsVerified:true,rlsVerified:true,migrationContentVerified:true,restoreVerified:true,automaticEffects:'disabled'});

test('the reference itself must identify production before it can exclude it',()=>{
  for(const key of ['productionProjectId','productionSupabaseRef','productionOrigin']){
    const reference={...expected};delete reference[key];
    assert.equal(admitBetaOnline(reference,observation()).status,'BLOCKED',key);
  }
});

test('all sixteen writer reader receipt revocation destinations must match the independent Beta reference',()=>{
  for(let mask=0;mask<16;mask++){
    const value=observation();
    ['database','auth','receipt','revocation'].forEach((key,index)=>{
      if(mask&(1<<index))value.resources[key]=expected.productionSupabaseRef;
    });
    assert.equal(admitBetaOnline(expected,value).status,mask?'BLOCKED':'PASS');
  }
});

test('unknown destinations, candidate drift and missing recovery evidence fail closed',()=>{
  for(const [key,value] of Object.entries({projectId:undefined,tree:'f'.repeat(40),target:'production',
    appOrigin:expected.productionOrigin,restoreVerified:false,migrationContentVerified:false,accessMode:'open',
    tlsVerified:false,bucketsVerified:false,rlsVerified:false,automaticEffects:'unknown',
    callbacks:['https://other.example.invalid/auth/confirm']})){
    const result=admitBetaOnline(expected,{...observation(),[key]:value});
    assert.equal(result.status,'BLOCKED',key);
    assert.ok(!JSON.stringify(result).includes('other.example'));
  }
});

test('production Supabase observation and remaining automatic effects have separate gates',()=>{
  const productionGitHub = {projectRef:expected.productionSupabaseRef, repository:'MMaia-jr/digitap',
    deployToProduction:false,evidence:'7806728414',observedOn:'2026-12-17'};
  const result=admitBetaOnline(expected,{...observation(),productionGitHub,automaticEffects:'unknown'});
  assert.ok(result.verified.includes('PRODUCTION_GITHUB'));
  assert.ok(result.issues.includes('AUTOMATION'));
  for(const invalid of [undefined,{...productionGitHub,projectRef:expected.supabaseRef},{...productionGitHub,deployToProduction:true}])
    assert.ok(admitBetaOnline(expected,{...observation(),productionGitHub:invalid}).issues.includes('PRODUCTION_GITHUB'));
});

test('shared pooler identity changes with the SQL login even on the same endpoint',async()=>{
  const {poolerTargetsReference}=await import('../../scripts/beta-online-preflight.mjs');
  const endpoint='postgresql://pool.example.invalid:6543/postgres';
  const dsn=ref=>'postgresql://postgres.'+ref+':fixture@pool.example.invalid:6543/postgres';
  assert.equal(poolerTargetsReference(expected,endpoint,dsn(expected.supabaseRef)),true);
  for(const raw of [undefined,'[REDACTED]',dsn(expected.productionSupabaseRef),dsn(expected.supabaseRef)+'?sslmode=disable'])
    assert.equal(poolerTargetsReference(expected,endpoint,raw),false);
});
