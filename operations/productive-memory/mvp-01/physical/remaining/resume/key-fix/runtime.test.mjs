import{runtimeFixture}from'../../../../../../../tests/fixtures/native-runtime.synthetic.mjs';
import{test}from'node:test';import assert from'node:assert/strict';import *as module from'./runtime.mjs';import{principalId}from'../engine.mjs';
test('rollback preserves foreign state but permits own created-to-exited transition',()=>{assert.equal(typeof module.preservationGate,'function');const own={id:principalId,name:'own-db',image:'pinned',state:'created'},foreign={id:'b'.repeat(64),name:'other-project',image:'other',state:'running'};assert.equal(module.preservationGate([own,foreign],[{...own,state:'exited'},foreign],[principalId]),true);assert.equal(module.preservationGate([own,foreign],[own,{...foreign,state:'exited'}],[principalId]),false);assert.equal(module.preservationGate([own],[{...own,image:'foreign'}],[principalId]),false);});
test('unknown create result cannot be adopted or stopped by finding its name',async()=>{const r=runtimeFixture();r.record.pendingCreation='auth';r.persist=()=>{};r.invoke=()=>({status:1,stdout:'',stderr:''});const calls=[];r.docker=args=>{calls.push(args);return'a'.repeat(64);};r.inspect=()=>({running:true});r.assertRole=()=>{};r.logs=()=>'';const result=await r.rollback();assert.equal(result.pass,false);assert.equal(r.managed.size,0);assert.equal(calls.some(x=>x[0]==='stop'),false);});
test('human report cannot copy arbitrary content into public operational evidence',()=>{assert.equal(typeof module.safeHumanReview,'function');assert.deepEqual(module.safeHumanReview({reviewed:true,acceptance:'PRIVATE_TEXT',learningReuse:{secret:'private'}}),{reviewed:true,acceptance:'PENDING',learningReuse:'NOT_DEMONSTRATED'});});
test('empty archive admission excludes files and unexpected nested paths',()=>{assert.equal(module.emptyArchiveListing('./\n','drwx------ synthetic ./\n'),true);assert.equal(module.emptyArchiveListing('./\n./file\n','drwx------ synthetic ./\n-rw------- synthetic ./file\n'),false);assert.equal(module.emptyArchiveListing('./\n','-rw------- synthetic ./\n'),false);});
test('QA may reference only this run, never another mission or traversal',()=>{assert.equal(typeof module.qaEvidencePathAllowed,'function');assert.equal(module.qaEvidencePathAllowed(process.cwd()+'/operations/evidence/mvp-01-keyfix-20261210/desktop.png'),true);for(const p of [process.cwd()+'/operations/evidence/other-mission/report.json',process.cwd()+'/operations/evidence/mvp-01-keyfix-20261210/../other/file'])assert.equal(module.qaEvidencePathAllowed(p),false);});
test('reviewer public metadata is a bounded executor ID, never free text',()=>{assert.equal(typeof module.validReviewerId,'function');assert.equal(module.validReviewerId('/root/mvp_qa'),true);for(const value of ['PRIVATE NARRATIVE',{},'/root/../outside','/root/'+ 'a'.repeat(200)])assert.equal(module.validReviewerId(value),false);});


test('synthetic renewal is forbidden before native secrecy and never writes during preparation',async()=>{
 const r=runtimeFixture({consumerContinuation:true});
 assert.equal(typeof r.renewSyntheticInputs,'function');
 r.tokenRenewal={};r.protectedWrite=()=>{throw Error('UNEXPECTED_WRITE');};
 assert.throws(()=>r.renewSyntheticInputs(),e=>e.resumeCode==='TOKEN_RENEWAL_PHASE');
});
test('renewal writes only two derived envs and a complete private marker registry after validated baseline',async()=>{
 const {prepareInputs,planSyntheticTokenRenewal}=await import('../../../inputs.mjs');
 const root=module.privateRoot,secrets={databasePassword:'SYNTHETIC_DATABASE_PASSWORD_1234567890',jwtSecret:'SYNTHETIC_JWT_SECRET_1234567890_abcdefgh',publishableKey:'sb_publishable_SYNTHETIC_1234567890',secretKey:'sb_secret_SYNTHETIC_1234567890'};
 const original=prepareInputs({privateRoot:root,secrets,now:1900000000});
 const markers=JSON.parse(original.files.find(f=>f.path.endsWith('native-markers.private.json')).content);
 const r=runtimeFixture({consumerContinuation:true});r.persist=()=>{};r.nativeSecrecyPassed=true;
 r.tokenRenewal=planSyntheticTokenRenewal({privateRoot:root,markers,now:1900100000});r.originalMarkers=markers;r.markers=[...markers,'0'.repeat(64),'1'.repeat(64)];
 const files=new Map(original.files.map(f=>[f.path,Buffer.from(f.content)]));r.inputHashes=original.files.map(f=>({path:f.path.slice(root.length),sha256:module.digest(f.content)}));
 const writes=[];r.privateFile=path=>{assert.ok(files.has(path));return files.get(path);};r.protectedWrite=(path,content)=>{writes.push(path);files.set(path,Buffer.from(content));};
 r.renewSyntheticInputs();
 assert.deepEqual(writes.filter(p=>!p.startsWith(r.raw)).sort(),[root+'inputs/kong.env',root+'inputs/native-markers.private.json',root+'inputs/storage.env']);
 for(const secret of markers.slice(0,4))assert.ok(r.markers.includes(secret));for(const secret of markers.slice(4))assert.ok(r.markers.includes(secret));
 for(const token of r.tokenRenewal.markers.slice(4))assert.ok(r.markers.includes(token));
 assert.equal(r.markers.length,10);assert.equal(r.record.tokenRenewal.unchangedSecrets,4);
 for(const value of r.markers)assert.equal(JSON.stringify(r.record).includes(value),false);
 assert.equal(r.tokenEndAt,(1900100000+86400)*1000-30000);
 r.checkInputs();
});

test('native browser recipe pins loopback, private profile and preserved sandbox',()=>{
 assert.equal(typeof module.nativeBrowserRecipe,'function');
 const p=module.nativeBrowserRecipe(module.privateRoot+'evidence/remaining01/consumer-exe-proof01/chrome-profile');
 assert.deepEqual(p.slice(0,5),['/usr/bin/open','-n','-a','/Applications/Google Chrome.app','--args']);
 assert.ok(p.includes('--remote-debugging-address=127.0.0.1'));assert.ok(p.includes('--remote-debugging-port=9331'));
 assert.equal(p.some(v=>v.includes('no-sandbox')||v.includes('disable-setuid-sandbox')),false);
 assert.throws(()=>module.nativeBrowserRecipe('/tmp/personal-profile'));
});

test('accepted native browser launch without admitted identity cannot report rollback PASS',async()=>{
 const r=runtimeFixture({consumerContinuation:true});r.persist=()=>{};r.browserLaunchAttempted=true;
 r.invoke=()=>({status:1,stdout:'',stderr:''});
 const result=await r.rollback();assert.equal(result.pass,false);assert.equal(r.record.browserRollback,'LAUNCH_IDENTITY_UNPROVEN');
});

test('independent QA cannot admit an otherwise positive report without two-party cooperation',async()=>{
 const r=runtimeFixture({consumerContinuation:true});r.event=()=>{};r.runtimeHash='synthetic';
 r.awaitDecision=async()=>({status:'PASS',independent:true,runtimeSha256:'synthetic',desktop:true,mobile:true,reviewer:'/root/reviewer',evidence:[{},{}]});
 await assert.rejects(()=>r.qa(),e=>e.resumeCode==='INDEPENDENT_QA_PENDING_OR_FAILED');
});
test('native fixture rejects foreign endpoints and missing required admission before browser allocation',async()=>{
 const {nativeBrowserTest}=await import('../../../../../../../tests/fixtures/native-browser.mjs');
 const base={extend:()=>{throw Error('BROWSER_ALLOCATION_UNEXPECTED');}};
 assert.throws(()=>nativeBrowserTest(base,'http://0.0.0.0:9331'));
 assert.throws(()=>nativeBrowserTest(base,undefined,{required:true}),/NATIVE_BROWSER_REQUIRED/);
 assert.equal(nativeBrowserTest(base,undefined),base);
});

test('Auth phase rechecks token lifetime before any start or create effect',async()=>{
 const r=runtimeFixture({consumerContinuation:true});r.nativeAdmitted=true;r.event=()=>{};r.inspect=()=>({running:false});r.tokenEndAt=Date.now()-1;
 r.capacity=()=>{throw Error('EFFECT_BEFORE_EXPIRY_GATE');};
 await assert.rejects(()=>r.nativeSchema(),e=>e.resumeCode==='RUNTIME_TOKEN_EXPIRY');
});

test('real runtime constructor refuses absent private state before any operational command',async()=>{
 const {mkdtempSync,readdirSync}=await import('node:fs'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{spawnSync}=await import('node:child_process');
 const cwd=mkdtempSync(join(tmpdir(),'digitap-public-no-private-state-'));
 const source=new URL('./runtime.mjs',import.meta.url).href;
 const child=spawnSync(process.execPath,['--input-type=module','-e',`import{ResumeRuntime}from${JSON.stringify(source)};new ResumeRuntime('synthetic',{consumerContinuation:true});`],{cwd,env:{PATH:process.env.PATH,NODE_ENV:'test'},encoding:'utf8'});
 assert.equal(child.status,1);assert.ok(child.stderr.includes('ENOENT'));assert.deepEqual(readdirSync(cwd),[]);
});
