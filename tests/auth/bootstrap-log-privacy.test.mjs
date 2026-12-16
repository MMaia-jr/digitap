import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,mkdirSync,chmodSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import * as native from '../../operations/productive-memory/convergencia-01/functional-execution/create-args.mjs';
const original=readFileSync('operations/productive-memory/mvp-01/bootstrap/migrate.sh.original','utf8');
const image='sha256:7bd84e6a1d5322c7b864b9751873a0ac50f48df3f20a776e88114eadb2948fc0';
const protect=(s=original,i=image)=>native.protectNativeBootstrap?native.protectNativeBootstrap(s,i):s;
const sentinel='SYNTHETIC_BOOTSTRAP_SENTINEL_ONLY';
function simulate(script,{dbmate=false,fail=false,trace=false}={}){
 const dir=mkdtempSync(join(tmpdir(),'digitap-bootstrap-unit-'));
 try{
  for(const name of ['bin','init-scripts','migrations'])mkdirSync(join(dir,name));
  writeFileSync(join(dir,'init-scripts','one.sql'),"select 'AUDIT_SENTINEL';");writeFileSync(join(dir,'migrations','one.sql'),"select 'AUDIT_SENTINEL';");
  const tool=`#!${process.execPath}
import fs from 'node:fs';
const args=process.argv.slice(2),input=fs.readFileSync(0,'utf8');
fs.appendFileSync(process.env.ARGV_AUDIT,JSON.stringify({exposed:args.some(a=>a.includes(process.env.PGPASSWORD))})+'\\n');
const sql=(args.includes('-c')?args[args.indexOf('-c')+1]:input).replaceAll(":'digitap_bootstrap_password'",process.env.PGPASSWORD);
const privateCall=(process.env.PGOPTIONS||'').includes('log_statement=none');
if(process.env.FORCE_PRIVATE_FAILURE==='1'&&privateCall){console.error('SQL_ERROR '+sql);process.exit(1);}
console.log(privateCall?'PRIVATE_OUTPUT '+sql:'AUDIT_SENTINEL '+sql);
`;
  writeFileSync(join(dir,'bin','psql'),tool);chmodSync(join(dir,'bin','psql'),0o700);writeFileSync(join(dir,'bin','dbmate'),'#!/bin/sh\nprintf "AUDIT_SENTINEL dbmate\\n"\n');chmodSync(join(dir,'bin','dbmate'),0o700);
  const file=join(dir,'migrate.sh');writeFileSync(file,script);writeFileSync(join(dir,'argv.jsonl'),'');
  const r=spawnSync('/bin/sh',[...(trace?['-x']:[]),file],{encoding:'utf8',timeout:5000,env:{PATH:join(dir,'bin')+':/usr/bin:/bin',POSTGRES_PASSWORD:sentinel,USE_DBMATE:dbmate?'1':'',PGOPTIONS:'-c log_statement=all',FORCE_PRIVATE_FAILURE:fail?'1':'0',ARGV_AUDIT:join(dir,'argv.jsonl')}});
  const calls=readFileSync(join(dir,'argv.jsonl'),'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);return {status:r.status,output:r.stdout+r.stderr,argvExposed:calls.some(c=>c.exposed),clientCount:calls.length};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
test('pinned original fixture reproduces the credential disclosure model',()=>{const r=simulate(original);assert.equal(r.status,0);assert.ok(r.output.includes(sentinel));});
for(const dbmate of [false,true])test('protected native branch '+dbmate+' keeps password out of argv/output while normal audit remains',()=>{
 const script=protect();assert.ok(!script.includes('-c "ALTER USER supabase_admin WITH PASSWORD'));
 const r=simulate(script,{dbmate});assert.equal(r.status,0);assert.ok(!r.output.includes(sentinel));assert.ok(r.output.includes('AUDIT_SENTINEL'));
});
test('credential operation failure is sanitized and aborts bootstrap',()=>{const r=simulate(protect(),{fail:true});assert.equal(r.status,1);assert.ok(!r.output.includes(sentinel));assert.ok(r.output.includes('DIGITAP_BOOTSTRAP_PASSWORD_FAILED'));});
test('shell tracing is rejected before any password expansion',()=>{const r=simulate(protect(),{trace:true});assert.equal(r.status,1);assert.ok(!r.output.includes(sentinel));assert.ok(r.output.includes('DIGITAP_BOOTSTRAP_TRACE_DENIED'));});
test('wrong image, changed script or unexpected branch count blocks preparation',()=>{
 assert.throws(()=>protect(original,'sha256:'+'0'.repeat(64)));assert.throws(()=>protect(original+'\n'));assert.throws(()=>protect(original.replaceAll('ALTER USER supabase_admin','ALTER ROLE supabase_admin')));
});
test('session logging suppression covers error, duration, sampling, parameters and audit channels without a global SET',()=>{
 const s=protect();for(const value of ['log_statement=none','log_duration=off','log_min_duration_statement=-1','log_min_duration_sample=-1','log_min_error_statement=panic','log_parameter_max_length=0','log_parameter_max_length_on_error=0','pgaudit.log=none'])assert.ok(s.includes(value),value);
 assert.ok(!s.includes('ALTER SYSTEM'));assert.ok(s.includes('PGOPTIONS='));assert.ok(s.includes('\\getenv digitap_bootstrap_password PGPASSWORD'));
});
test('all direct credential clients are scoped; ordinary migration clients are retained',()=>{
 const s=protect();assert.equal((s.match(/digitap_private_psql -v/g)||[]).length,5);assert.equal((s.match(/\n\t\tpsql -v/g)||[]).length,2);
 assert.ok(s.includes('PGOPTIONS=')&&s.includes('psql "$@"'));assert.ok(s.includes('DBMATE_MIGRATIONS_DIR='));
});
test('protected source is deterministic and preserves native postinit and statistics reset',()=>{
 assert.equal(protect(),protect());assert.ok(protect().includes('postinit="/etc/postgresql.schema.sql"'));assert.ok(protect().includes('SELECT extensions.pg_stat_statements_reset(); SELECT pg_stat_reset();'));
 assert.notEqual(createHash('sha256').update(protect()).digest('hex'),createHash('sha256').update(original).digest('hex'));
});

test('credential value is absent from every actual child argv',()=>{const r=simulate(protect());assert.equal(r.argvExposed,false);assert.ok(r.clientCount>=4);});
test('materialized native override is exactly the verified transformation',()=>{assert.equal(readFileSync('operations/productive-memory/mvp-01/bootstrap/migrate.sh','utf8'),protect());});

const mvpNs='digitap-mvp01-homolog-20261210';
const mvpPlan={project:mvpNs,privateRoot:'/private/tmp/'+mvpNs+'-synthetic/'};
function mvpService(role='auth'){return {container_name:mvpNs+'-'+role,hostname:role,image:role==='db'?image:'sha256:1736a63078f5922b198c4cbe50f80ab9a2d3b54fe8b7b6cfb2e9dc5dbbc12c6b',pids_limit:128,mem_limit:'384m',cpus:0.5,labels:{'com.supabase.cli.project':mvpNs},networks:{local:{aliases:[role]}},ports:[]};}
test('MVP fresh namespace uses only isolated backend and private env path',()=>{const a=native.createArgs('auth',mvpService(),mvpPlan);assert.equal(a[a.indexOf('--network')+1],mvpNs+'-backend');assert.equal(a[a.indexOf('--env-file')+1],mvpPlan.privateRoot+'inputs/auth.env');assert.ok(!a.includes('--publish'));});
for(const [label,mutate] of [
 ['published backend',s=>s.ports=[{host_ip:'127.0.0.1',published:59651,target:8000}]],
 ['unpinned image',s=>s.image='postgres:latest'],['foreign hostname',s=>s.hostname='foreign'],
 ['socket',s=>s.volumes=[{type:'bind',source:'/var/run/docker.sock',target:'/socket',read_only:true}]],
 ['foreign volume',s=>s.volumes=[{source:'foreign',target:'/mnt'}]],
])test('MVP rejects '+label,()=>{const s=mvpService();mutate(s);assert.throws(()=>native.createArgs('auth',s,mvpPlan));});
test('MVP rejects foreign private root and role',()=>{assert.throws(()=>native.createArgs('auth',mvpService(),{...mvpPlan,privateRoot:'/tmp/foreign/'}));assert.throws(()=>native.createArgs('proxy',mvpService('proxy'),mvpPlan));});

test('MVP DB argv admits only hashed readonly public override and private postinit on a new container',()=>{
 const root='/private/tmp/'+mvpNs+'-unit-'+process.pid+'/';
 mkdirSync(root+'inputs',{recursive:true});
 try{
  const sql="-- synthetic unit fixture only\nSELECT 1;\n";writeFileSync(root+'inputs/db-postinit.sql',sql,{mode:0o600});
  const patchedPath=new URL('../../operations/productive-memory/mvp-01/physical/bootstrap/migrate-observed.sh',import.meta.url).pathname;
  const patchedHash=createHash('sha256').update(readFileSync(patchedPath)).digest('hex');
  const sqlHash=createHash('sha256').update(sql).digest('hex');
  const s=mvpService('db');s.volumes=[{source:'db',target:'/var/lib/postgresql/data'},{type:'bind',source:patchedPath,target:'/docker-entrypoint-initdb.d/migrate.sh',read_only:true,sha256:patchedHash},{type:'bind',source:root+'inputs/db-postinit.sql',target:'/etc/postgresql.schema.sql',read_only:true,sha256:sqlHash}];
  const p={project:mvpNs,privateRoot:root,postinitSha256:sqlHash};const a=native.createArgs('db',s,p);
  assert.ok(a.includes('type=volume,source='+mvpNs+'-db,target=/var/lib/postgresql/data'));assert.ok(a.some(x=>x.includes('migrate.sh,readonly')));assert.ok(!a.includes('--publish'));assert.equal(a[a.indexOf('--dns')+1],'127.0.0.1');
  try{chmodSync(patchedPath,0o644);assert.throws(()=>native.createArgs('db',s,p));}finally{chmodSync(patchedPath,0o755);}
  for(const mutation of [()=>s.volumes[1].read_only=false,()=>s.volumes[1].sha256='0'.repeat(64),()=>s.volumes[1].source='/var/run/docker.sock']){const saved=structuredClone(s.volumes);mutation();assert.throws(()=>native.createArgs('db',s,p));s.volumes=saved;}
  chmodSync(root+'inputs/db-postinit.sql',0o644);assert.throws(()=>native.createArgs('db',s,p));chmodSync(root+'inputs/db-postinit.sql',0o600);
  writeFileSync(root+'inputs/db-postinit.sql',sql+'-- tampered');assert.throws(()=>native.createArgs('db',s,p));
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('native probe uses stdin, full native helper and distinct serial branch containers',async()=>{
 const {nativeProbeCommand}=await import('../../operations/productive-memory/mvp-01/physical/bootstrap/native-probe.mjs');
 const a=nativeProbeCommand('unset',0,'192.168.240.2'),b=nativeProbeCommand('set',0,'192.168.240.3');assert.deepEqual(a.argv,['exec','--user','0','-i',mvpNs+'-db','sh','-s']);assert.equal(b.argv[4],mvpNs+'-probe-db');assert.ok(a.stdin.includes('[ "$negative_status" -eq 3 ]'));assert.ok(a.stdin.includes('[ "$negative_status" -eq 2 ]'));
 assert.equal(spawnSync('/bin/sh',['-n'],{input:a.stdin}).status,0);assert.ok(!a.argv.join(' ').includes('PASSWORD'));
});
test('physical native gate cannot admit mocks, skipped branches, tool failures or self-declared PASS',()=>{
 for(const r of [{status:'PASS'},{status:'PASS',execution:'MOCK'},{status:'PASS',execution:'NATIVE_POSTGRESQL',branches:[]}])assert.equal(native.nativeSecrecyReceiptGate(r,{privateRoot:mvpPlan.privateRoot,markerValues:[sentinel]}).pass,false);
});

test('native artifact admission scans actual fixture bytes and preserves failures (synthetic fixtures, no physical claim)',()=>{
 const root='/private/tmp/'+mvpNs+'-gate-unit-'+process.pid+'/';mkdirSync(root+'evidence',{recursive:true});
 try{
  const source='eb6a57848a73dfbc3b8e40edbadcc7a933f1099ac62cef8c138a18115655b745';
  const patchedHash=createHash('sha256').update(readFileSync('operations/productive-memory/mvp-01/physical/bootstrap/migrate-observed.sh')).digest('hex');
  const r={version:1,status:'PASS',execution:'NATIVE_POSTGRESQL',namespace:mvpNs,image,sourceSha256:source,patchedSha256:patchedHash,postinitSha256:'c8ae607a1fdf807f28d9ffeeb8d4fae70cb8b5e618e9a8cd271fbed70b8a6ed8',maxConcurrentDatabases:1,scans:{logs:true,argv:true},branches:[]};
  const texts={logs:'MVP01_ORDINARY_MIGRATION_AUDIT_SENTINEL\nMVP01_ORDINARY_CLIENT_AUDIT_SENTINEL\npassword authentication failed for user "supabase_admin"\n',argv:'psql -X --no-password -U supabase_admin\n',probe:'MVP01_AUDIT_BEFORE {"log_statement":"all","log_duration":"unchanged","log_min_duration_statement":"unchanged","log_min_duration_sample":"unchanged","log_min_error_statement":"unchanged","log_parameter_max_length":"unchanged","log_parameter_max_length_on_error":"unchanged","pgaudit.log":"all"}\nMVP01_AUDIT_AFTER {"log_statement":"all","log_duration":"unchanged","log_min_duration_statement":"unchanged","log_min_duration_sample":"unchanged","log_min_error_statement":"unchanged","log_parameter_max_length":"unchanged","log_parameter_max_length_on_error":"unchanged","pgaudit.log":"all"}\nMVP01_CORRECT_PASSWORD_OK\nMVP01_CLIENT_ADDRESS 192.168.240.2\nMVP01_SERVER_ADDRESS 192.168.240.2\npassword authentication failed for user "supabase_admin"\nMVP01_WRONG_PASSWORD_REJECTED\nMVP01_INVALID_SECRET_OPERATION_REJECTED\nDIGITAP_BOOTSTRAP_PASSWORD_FAILED\nMVP01_PROBE_COMPLETE\n',schema:JSON.stringify({schemas:['auth','storage','extensions'],relations:['auth.users'],extensions:['pg_stat_statements']}),roles:JSON.stringify(['postgres','supabase_admin','authenticator','anon','authenticated','service_role','supabase_auth_admin','supabase_storage_admin'].map(name=>({name,login:true}))),schemaDump:'CREATE SCHEMA auth;\nCREATE SCHEMA storage;\nCREATE SCHEMA supabase_functions;\nMVP01_AUX_SCHEMA_DUMP_BEGIN\nCREATE SCHEMA _analytics;\nCREATE SCHEMA _supavisor;\nMVP01_AUX_SCHEMA_DUMP_END\n'};
  const put=(branch,name,contents)=>{const path=root+'evidence/'+branch+'-'+name;writeFileSync(path,contents,{mode:0o600});return {path,sha256:createHash('sha256').update(contents).digest('hex')};};
  for(const branch of ['unset','set'])r.branches.push({branch,nativeBootstrapExit:0,probeExit:0,correctPasswordExit:0,wrongPasswordExit:2,invalidSecretOperationExit:3,ordinaryAuditSentinelSeen:true,nativeSchemaEquivalent:true,backendAddress:'192.168.240.2',argvCoverage:'REVIEWED_NATIVE_CLIENTS',collectorOwnerUid:0,collectorMode:'600',expectedReviewedCalls:branch==='set'?11:13,topology:[{kind:'init-scripts',path:'/docker-entrypoint-initdb.d/init-scripts/one.sql',sha256:'1'.repeat(64)},{kind:'migrations',path:'/docker-entrypoint-initdb.d/migrations/one.sql',sha256:'2'.repeat(64)}],toolsHealthy:true,artifacts:Object.fromEntries(Object.entries(texts).map(([k,v])=>[k,put(branch,k,v)]))});
  for(const b of r.branches){b.artifacts.schema=put(b.branch,'schema',JSON.stringify({...JSON.parse(texts.schema),nativeDbmateLedger:b.branch==='set'}));const framed=(phase,count,topology=[])=>['MVP01_ARGV_V1',phase,String(count),'0','600',...topology.flatMap(x=>['TOPOLOGY',x.kind,x.path,x.sha256]),...(phase==='probe'?[0,2,0,3,0,0]:Array(count).fill(0)).flatMap(code=>['CALL','2','/usr/bin/psql','--no-password','RESULT',String(code)]),'DONE',phase,String(count)].join('\0')+'\0';b.artifacts.argv=put(b.branch,'argv',framed('bootstrap',b.branch==='set'?4:6,b.topology)+framed('probe',6)+framed('readback',1));}
  const options={privateRoot:root,markerValues:[sentinel]};const admitted=native.nativeSecrecyReceiptGate(r,options);assert.equal(admitted.pass,true,admitted.reason);
  try{chmodSync(r.branches[0].artifacts.probe.path,0o644);assert.equal(native.nativeSecrecyReceiptGate(r,options).pass,false,'raw native artifacts must stay0600');}finally{chmodSync(r.branches[0].artifacts.probe.path,0o600);}
  for(const [name,text] of [['logs',texts.logs+sentinel],['argv','tool failed'],['probe',texts.probe+'command not found'],['logs','no ordinary audit'],['probe',texts.probe.replace('MVP01_AUDIT_AFTER {','MVP01_AUDIT_MISSING {')],['schemaDump','CREATE SCHEMA auth;\nCREATE SCHEMA storage;\n-- difference']]){
   const saved=r.branches[1].artifacts[name],savedBytes=readFileSync(saved.path);r.branches[1].artifacts[name]=put('set',name,text);assert.equal(native.nativeSecrecyReceiptGate(r,options).pass,false,name);r.branches[1].artifacts[name]=put('set',name,savedBytes);assert.equal(r.branches[1].artifacts[name].sha256,saved.sha256);
  }
  r.branches[0].invalidSecretOperationExit=127;assert.equal(native.nativeSecrecyReceiptGate(r,options).pass,false);r.branches[0].invalidSecretOperationExit=3;
  r.branches[0].argvCoverage='SAMPLED';assert.equal(native.nativeSecrecyReceiptGate(r,options).pass,false);r.branches[0].argvCoverage='REVIEWED_NATIVE_CLIENTS';
  writeFileSync(r.branches[0].artifacts.argv.path,'psql changed');assert.equal(native.nativeSecrecyReceiptGate(r,options).pass,false);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('reviewed native collector rejects missing, truncated, secret-bearing and tool-failure records',async()=>{
 const {parseReviewedArgv}=await import('../../operations/productive-memory/mvp-01/physical/bootstrap/native-observer.mjs');
 const framed=(tokens)=>Buffer.from(tokens.join('\0')+'\0');
 const valid=['MVP01_ARGV_V1','probe','6','0','600',...[0,2,0,3,0,0].map(status=>['CALL','2','/usr/bin/psql','--no-password','RESULT',String(status)]).flat(),'DONE','probe','6'];
 assert.equal(parseReviewedArgv(framed(valid),{phase:'probe',expected:6,markers:[sentinel]}).calls,6);
 for(const bad of [Buffer.alloc(0),framed(valid.slice(0,-1)),framed(valid.map(x=>x==='--no-password'?sentinel:x)),framed(valid.map(x=>x==='RESULT'?'BROKEN':x)),framed(valid.map((x,i)=>i===valid.indexOf('RESULT')+1?'127':x))])assert.throws(()=>parseReviewedArgv(bad,{phase:'probe',expected:6,markers:[sentinel]}));
});

test('deterministic reviewed collector executes native tool argv and never records stdin or environment (synthetic tool)',async()=>{
 const {reviewedObserverShell,parseReviewedArgv}=await import('../../operations/productive-memory/mvp-01/physical/bootstrap/native-observer.mjs');
 const dir=mkdtempSync(join(tmpdir(),'digitap-observer-unit-'));
 try{
  const bin=join(dir,'psql'),collector=join(dir,'argv.bin');writeFileSync(bin,'#!/bin/sh\nexit "${MOCK_NATIVE_EXIT:-0}"\n',{mode:0o700});
  const script='set -eu\n'+reviewedObserverShell.replace('/tmp/digitap-mvp01-psql-argv.bin',collector).replaceAll('stat -c %a',process.platform==='darwin'?'stat -f %Lp':'stat -c %a').replaceAll('stat -c %u',process.platform==='darwin'?'stat -f %u':'stat -c %u')+'\ndigitap_argv_begin readback 1\npsql -X --no-password -U postgres <<\'SQL\'\n'+sentinel+'\nSQL\ndigitap_argv_done\n';
  const run=(exit)=>{writeFileSync(collector,'',{mode:0o600});return spawnSync('/bin/sh',['-s'],{input:script,encoding:'utf8',env:{PATH:dir+':/usr/bin:/bin',PGPASSWORD:sentinel,MOCK_NATIVE_EXIT:String(exit)}});};
  const good=run(0);assert.equal(good.status,0,good.stderr);const bytes=readFileSync(collector);assert.ok(!bytes.includes(Buffer.from(sentinel)));assert.equal(parseReviewedArgv(bytes,{phase:'readback',expected:1,markers:[sentinel]}).calls,1);
  const bad=run(127);assert.equal(bad.status,127);assert.throws(()=>parseReviewedArgv(readFileSync(collector),{phase:'readback',expected:1,markers:[sentinel]}));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('observed executable source derives exactly from original protected transform, preserving previous artifact',()=>{
 const source=readFileSync('operations/productive-memory/mvp-01/physical/bootstrap/migrate-observed.sh','utf8');assert.equal(source,native.protectObservedNativeBootstrap(original,image));assert.equal(readFileSync('operations/productive-memory/mvp-01/bootstrap/migrate.sh','utf8'),protect());assert.equal(spawnSync('/bin/sh',['-n'],{input:source}).status,0);
});

test('native user receives only exact pinned credential-free public postinit readable at0644',async()=>{
 const {patchedSource,patchedSha256}=await import('../../operations/productive-memory/mvp-01/physical/bootstrap/create-args-mvp.mjs');
 const source=new URL('../../operations/productive-memory/mvp-01/physical/native-postinit.sql',import.meta.url).pathname;
 const pin='c8ae607a1fdf807f28d9ffeeb8d4fae70cb8b5e618e9a8cd271fbed70b8a6ed8';
 assert.equal(createHash('sha256').update(readFileSync(source)).digest('hex'),pin);
 const s=mvpService('db');s.volumes=[{source:'db',target:'/var/lib/postgresql/data'},{type:'bind',source:patchedSource,target:'/docker-entrypoint-initdb.d/migrate.sh',read_only:true,sha256:patchedSha256},{type:'bind',source,target:'/etc/postgresql.schema.sql',read_only:true,sha256:pin}];
 const p={...mvpPlan,postinitSha256:pin};const a=native.createArgs('db',s,p);assert.ok(a.includes('type=bind,source='+source+',target=/etc/postgresql.schema.sql,readonly'));
 s.volumes[2].sha256='0'.repeat(64);assert.throws(()=>native.createArgs('db',s,{...p,postinitSha256:'0'.repeat(64)}));
});

test('native initialization plan fixes PGDATA and umask before native privilege drop; key probe emits metadata only',async()=>{
 const plan=await import('../../operations/productive-memory/mvp-01/physical/bootstrap/native-init-plan.mjs');assert.equal(plan.requiredNativeEnv.PGDATA,'/var/lib/postgresql/data/r1-native');assert.ok(plan.nativeInitEntrypoint[2].startsWith('umask 077; exec docker-entrypoint.sh'));assert.ok(plan.nativeInitCommand.includes('data_directory='+plan.requiredNativeEnv.PGDATA));const probe=plan.nativeInitMetadataCommand('unset');assert.equal(spawnSync('/bin/sh',['-n'],{input:probe.stdin}).status,0);assert.ok(!probe.stdin.includes('cat '));assert.ok(!probe.stdin.includes('pgsodium_getkey.sh'));assert.ok(probe.stdin.includes('grep -Eq'));
});

test('password rehearsal rejects trusted loopback and requires measured native SCRAM backend address',async()=>{
 const {nativeProbeCommand}=await import('../../operations/productive-memory/mvp-01/physical/bootstrap/native-probe.mjs');assert.throws(()=>nativeProbeCommand('unset',100,'127.0.0.1'));assert.throws(()=>nativeProbeCommand('unset',100,'192.168.241.2'));const p=nativeProbeCommand('unset',100,'192.168.240.3');assert.ok(p.stdin.includes('DIGITAP_PROBE_BACKEND_ADDRESS=192.168.240.3'));assert.ok(p.stdin.includes('inet_client_addr()'));assert.ok(p.stdin.includes('inet_server_addr()'));
});
