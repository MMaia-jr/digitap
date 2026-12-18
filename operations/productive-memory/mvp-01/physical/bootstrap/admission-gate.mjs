import {createHash} from 'node:crypto';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {parseReviewedArgv,splitReviewedArgv} from './native-observer.mjs';
import {namespace,images,patchedSha256,publicPostinitSha256} from './create-args-mvp.mjs';
const sourceSha256='eb6a57848a73dfbc3b8e40edbadcc7a933f1099ac62cef8c138a18115655b745';
const fail=reason=>{throw Error('MVP01_NATIVE_ADMISSION:'+reason);};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function artifact(ref,privateRoot){
 if(!ref||typeof ref.path!=='string'||!ref.path.startsWith(privateRoot+'evidence/')||ref.path.includes('/../')||!/^([a-f0-9]{64})$/.test(ref.sha256??''))fail('artifact-scope');
 const s=lstatSync(ref.path);if(!s.isFile()||s.isSymbolicLink()||(s.mode&0o777)!==0o600||realpathSync(ref.path)!==ref.path)fail('artifact-file');
 const bytes=readFileSync(ref.path);if(!bytes.length||sha(bytes)!==ref.sha256)fail('artifact-hash');return bytes.toString('utf8');
}
// Reads private raw native artifacts; never prints them or returns their content.
// markerValues must contain every generated bootstrap/postinit/runtime secret.
export function admitNativeReceipt(r,{privateRoot,markerValues}){
 if(!new RegExp('^/private/tmp/'+namespace+'-[A-Za-z0-9_-]+/$').test(privateRoot??'')||!Array.isArray(markerValues)||markerValues.length<1||markerValues.some(x=>typeof x!=='string'||x.length<16))fail('private-input');
 if(r?.version!==1||r.status!=='PASS'||r.execution!=='NATIVE_POSTGRESQL'||r.namespace!==namespace||r.image!==images.db||r.sourceSha256!==sourceSha256||r.patchedSha256!==patchedSha256||r.postinitSha256!==publicPostinitSha256||r.maxConcurrentDatabases!==1||r.scans?.logs!==true||r.scans?.argv!==true)fail('identity');
 if(!Array.isArray(r.branches)||r.branches.length!==2||new Set(r.branches.map(b=>b.branch)).size!==2)fail('branches');
 const fingerprints=[];
 for(const b of r.branches){
  if(!['unset','set'].includes(b.branch)||b.nativeBootstrapExit!==0||b.probeExit!==0||b.correctPasswordExit!==0||b.wrongPasswordExit!==2||b.invalidSecretOperationExit!==3||b.ordinaryAuditSentinelSeen!==true||b.nativeSchemaEquivalent!==true||b.argvCoverage!=='REVIEWED_NATIVE_CLIENTS'||b.toolsHealthy!==true)fail('native-outcome');
  if(!/^192\.168\.240\.(?:[2-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-4])$/.test(b.backendAddress??''))fail('authentication-route');
  const a=b.artifacts??{},logs=artifact(a.logs,privateRoot),argv=artifact(a.argv,privateRoot),schema=artifact(a.schema,privateRoot),roles=artifact(a.roles,privateRoot),probe=artifact(a.probe,privateRoot);
  for(const text of [logs,argv,probe]){
   for(const marker of markerValues){for(const form of [marker,encodeURIComponent(marker),Buffer.from(marker).toString('base64')])if(text.includes(form))fail('secret-disclosure');}
   if(/(?:ALTER\s+(?:USER|ROLE)|CREATE\s+(?:USER|ROLE))[^\r\n]*\bPASSWORD\b/i.test(text))fail('password-sql');
   if(/tool failed|command not found|No such file|permission denied|EPERM|ECONNREFUSED|MVP01_.*ACCEPTED/i.test(text))fail('tool-failure');
  }
  const topology=b.topology;if(!Array.isArray(topology)||!topology.some(x=>x.kind==='init-scripts')||!topology.some(x=>x.kind==='migrations')||new Set(topology.map(x=>x.path)).size!==topology.length)fail('native-topology');
  const nativeExpected=b.branch==='set'?4:topology.length+4;
  const frames=splitReviewedArgv(Buffer.from(argv,'utf8'));if(frames.length!==3)fail('collector-phases');
  const parsed=['bootstrap','probe','readback'].map((phase,index)=>parseReviewedArgv(frames[index],{phase,expected:phase==='bootstrap'?nativeExpected:phase==='probe'?6:1,markers:markerValues,topology:phase==='bootstrap'?topology:undefined}));
  if(parsed.some(x=>x.uid!==b.collectorOwnerUid)||b.collectorMode!=='600'||b.expectedReviewedCalls!==nativeExpected+7)fail('collector-metadata');
  if(!logs.includes('MVP01_ORDINARY_MIGRATION_AUDIT_SENTINEL')||!logs.includes('MVP01_ORDINARY_CLIENT_AUDIT_SENTINEL'))fail('unobserved-audit');
  if(!probe.includes('MVP01_CLIENT_ADDRESS '+b.backendAddress+'\n')||!probe.includes('MVP01_SERVER_ADDRESS '+b.backendAddress+'\n')||!probe.includes('password authentication failed for user "supabase_admin"')||!logs.includes('password authentication failed for user "supabase_admin"'))fail('password-authentication-unobserved');
  for(const marker of ['MVP01_CORRECT_PASSWORD_OK','MVP01_WRONG_PASSWORD_REJECTED','MVP01_INVALID_SECRET_OPERATION_REJECTED','DIGITAP_BOOTSTRAP_PASSWORD_FAILED','MVP01_PROBE_COMPLETE'])if(!probe.includes(marker))fail('probe-marker');
  const auditBefore=probe.match(/^MVP01_AUDIT_BEFORE (\{[^\r\n]+\})$/m),auditAfter=probe.match(/^MVP01_AUDIT_AFTER (\{[^\r\n]+\})$/m);
  if(!auditBefore||!auditAfter)fail('audit-readback');
  let before,after;try{before=JSON.parse(auditBefore[1]);after=JSON.parse(auditAfter[1]);}catch{fail('audit-json');}
  if(JSON.stringify(before)!==JSON.stringify(after)||Object.keys(before).length!==8||(before.log_statement!=='all'&&(!before['pgaudit.log']||before['pgaudit.log']==='none')))fail('audit-policy-changed');
  let s,rr;try{s=JSON.parse(schema);rr=JSON.parse(roles);}catch{fail('native-readback-json');}
  if(!s.schemas||!['auth','storage','extensions'].every(x=>s.schemas.includes(x))||!Array.isArray(s.relations)||!s.relations.includes('auth.users')||!s.extensions?.includes('pg_stat_statements'))fail('native-schema');
  if(!Array.isArray(rr)||!['postgres','supabase_admin','authenticator','anon','authenticated','service_role','supabase_auth_admin','supabase_storage_admin'].every(x=>rr.some(v=>v.name===x))||rr.some(v=>Object.keys(v).some(k=>/password|secret/i.test(k))))fail('native-roles');
  // Canonical full schema dump hash is supplied as an independently captured artifact.
  const dump=artifact(a.schemaDump,privateRoot);if(!dump.includes('CREATE SCHEMA auth')||!dump.includes('CREATE SCHEMA storage')||!dump.includes('CREATE SCHEMA supabase_functions')||!dump.includes('CREATE SCHEMA _analytics')||!dump.includes('CREATE SCHEMA _supavisor')||!dump.includes('MVP01_AUX_SCHEMA_DUMP_BEGIN')||!dump.includes('MVP01_AUX_SCHEMA_DUMP_END')||s.nativeDbmateLedger!==(b.branch==='set'))fail('native-dump');
  const {nativeDbmateLedger,...nativeSchema}=s;
  fingerprints.push(sha(JSON.stringify({schema:nativeSchema,roles:rr,dump,topology})));
 }
 if(fingerprints[0]!==fingerprints[1])fail('branch-equivalence');
 return {status:'PASS',execution:'NATIVE_POSTGRESQL',namespace,branchCount:2,physicalNativePrivacy:true};
}
export function nativeSecrecyReceiptGate(receipt,plan){
 try{return {pass:true,...admitNativeReceipt(receipt,plan)};}catch(error){return {pass:false,status:'BLOCKED',reason:error.message};}
}
