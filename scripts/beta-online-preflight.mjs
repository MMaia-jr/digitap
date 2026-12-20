import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

// Independent custody reference must come from reviewed provider metadata.
// An observed deployment must never establish its own expected identity.
export function poolerTargetsReference(expected, endpoint, raw) {
  try {
    const approved=new URL(endpoint);
    const actual=new URL(raw);
    return /^[a-z]{20}$/.test(expected.supabaseRef) && expected.environment===2 &&
      expected.supabaseRef!==expected.productionSupabaseRef &&
      approved.protocol==='postgresql:' && !approved.username && !approved.password &&
      approved.port==='6543' && approved.pathname==='/postgres' && !approved.search && !approved.hash &&
      actual.protocol===approved.protocol && actual.host===approved.host &&
      actual.pathname===approved.pathname && !actual.search && !actual.hash &&
      actual.password.length>0 && decodeURIComponent(actual.username)==='postgres.'+expected.supabaseRef;
  } catch { return false; }
}

export function admitBetaOnline(expected, observed) {
  const issues=[];
  const check=(condition,code)=>{if(!condition)issues.push(code);};
  const proofFields=['PROJECT','TREE','TARGET','RESOURCE_AUTH','RESOURCE_STORAGE','RESOURCE_DATABASE',
    'RESOURCE_RECEIPT','RESOURCE_REVOCATION','APP_ORIGIN','SIGNUP','PARTICIPANT_ADMISSION',
    'CALLBACKS','DATABASE_TLS','POOLER_BINDING','BUCKETS','RLS','MIGRATION_CONTENT','RESTORE','PRODUCTION_GITHUB','AUTOMATION'];
  check(typeof expected?.productionProjectId==='string' && expected.productionProjectId.length>0 &&
    /^[a-z]{20}$/.test(expected?.productionSupabaseRef??'') &&
    /^https:\/\/[a-z0-9.-]+$/.test(expected?.productionOrigin??''),'PRODUCTION_REFERENCE');
  check(expected?.environment===2,'REFERENCE_ENVIRONMENT');
  check(typeof expected?.projectId==='string' && expected.projectId!==expected?.productionProjectId,'REFERENCE_PROJECT');
  check(typeof expected?.supabaseRef==='string' && /^[a-z]{20}$/.test(expected.supabaseRef) &&
    expected.supabaseRef!==expected?.productionSupabaseRef,'REFERENCE_DATABASE');
  check(/^[a-f0-9]{40}$/.test(expected?.tree??''),'REFERENCE_TREE');
  check(observed?.projectId===expected?.projectId,'PROJECT');
  check(observed?.tree===expected?.tree,'TREE');
  check(observed?.target===expected?.target && ['preview','production'].includes(expected?.target),'TARGET');
  for(const name of ['auth','storage','database','receipt','revocation']) {
    check(observed?.resources?.[name]===expected?.supabaseRef,'RESOURCE_'+name.toUpperCase());
  }
  check(observed?.appOrigin===expected?.appOrigin && /^https:\/\/[a-z0-9.-]+$/.test(expected?.appOrigin??'') &&
    observed.appOrigin!==expected?.productionOrigin,'APP_ORIGIN');
  check(observed?.authSignupDisabled===true,'SIGNUP');
  check(observed?.accessMode==='invite-only','PARTICIPANT_ADMISSION');
  check(Array.isArray(observed?.callbacks) && observed.callbacks.length>0 &&
    observed.callbacks.every(url=>{
      try{return new URL(url).origin===expected.appOrigin && !url.includes('*');}catch{return false;}
    }),'CALLBACKS');
  check(poolerTargetsReference(expected,expected?.poolerEndpoint,observed?.databaseUrl),'POOLER_BINDING');
  check(observed?.tlsVerified===true,'DATABASE_TLS');
  check(observed?.bucketsVerified===true,'BUCKETS');
  check(observed?.rlsVerified===true,'RLS');
  check(observed?.migrationContentVerified===true,'MIGRATION_CONTENT');
  check(observed?.restoreVerified===true,'RESTORE');
  const integration=observed?.productionGitHub;
  check(integration?.projectRef===expected?.productionSupabaseRef &&
    integration?.repository==='MMaia-jr/digitap' && integration?.deployToProduction===false &&
    typeof integration?.evidence==='string' && integration.evidence.trim().length>0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(integration?.observedOn??''),'PRODUCTION_GITHUB');
  check(observed?.automaticEffects==='disabled','AUTOMATION');
  return {version:1,environment:2,status:issues.length?'BLOCKED':'PASS',
    verified:proofFields.filter(code=>!issues.includes(code)),issues};
}

// Deliberately no write, deploy, SQL execution or migration command.
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    if(process.argv.length!==4)throw Error('INPUT');
    const reference=JSON.parse(readFileSync(process.argv[2],'utf8'));
    const bytes=readFileSync(process.argv[3]);
    const result=admitBetaOnline(reference,JSON.parse(bytes));
    console.log(JSON.stringify({...result,observationSha256:createHash('sha256').update(bytes).digest('hex')}));
    process.exitCode=result.status==='PASS'?0:1;
  }catch{
    console.log(JSON.stringify({version:1,status:'BLOCKED',issues:['PRIVATE_INPUT_UNAVAILABLE']}));
    process.exitCode=1;
  }
}
