import {test}from'node:test';import assert from'node:assert/strict';
import{mkdtemp,writeFile,readFile,rm,symlink}from'node:fs/promises';import{tmpdir}from'node:os';import{join,resolve}from'node:path';import{createHash}from'node:crypto';import{spawnSync,execFileSync}from'node:child_process';
import fsPromises from'node:fs/promises';import{syncBuiltinESMExports}from'node:module';import{mkdir,utimes}from'node:fs/promises';
import{prepareRelease}from'../../scripts/prepare-release-manifest.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),source='a'.repeat(40);
const names=['tests','types','lint','build','public-artifacts'];
async function fixture(t){
 const root=await mkdtemp(join(tmpdir(),'digitap-eng10-test-'));t.after(()=>rm(root,{recursive:true,force:true}));
 await writeFile(join(root,'source.js'),'export const x=1;');await writeFile(join(root,'package-lock.json'),'{}');await writeFile(join(root,'artifact.txt'),'built');
 const plan={version:1,sourceCommit:source,gates:[],artifacts:[{path:'artifact.txt',sha256:sha('built')}]};
 for(const name of names){const path=name+'.json',body=JSON.stringify({name,sourceCommit:source,status:'PASS',exitCode:0,private:'SYNTHETIC_PRIVATE'});await writeFile(join(root,path),body);plan.gates.push({name,path,sha256:sha(body)});}
 const snapshot=async()=>({head:source,files:[{path:'source.js',sha256:sha('export const x=1;')},{path:'package-lock.json',sha256:sha('{}')}],matchesWorktree:sha(await readFile(join(root,'source.js')))===sha('export const x=1;'),dirty:true});
 return{root,plan,snapshot};
}
async function editGate(f,extra){const row=f.plan.gates[0],path=join(f.root,row.path),body=JSON.stringify({...JSON.parse(await readFile(path)),...extra});await writeFile(path,body);row.sha256=sha(body);}
test('valid linked source/evidence/artifacts prepare locally without publication authority',async t=>{
 const f=await fixture(t),r=await prepareRelease(f.root,f.plan,f.snapshot);
 assert.equal(r.status,'PREPARED_LOCAL');assert.equal(r.publication.authorized,false);assert.equal(r.sourceCommit,source);assert.equal(r.gates.length,5);
 assert(!JSON.stringify(r).includes('SYNTHETIC_PRIVATE'));assert.equal(r.worktree.hasChangesOutsideSource,true);
});
test('failed/missing required gate blocks; valid evidence remains intact',async t=>{
 const f=await fixture(t);await editGate(f,{exitCode:1,status:'FAIL'});
 const before=await readFile(join(f.root,'build.json'));let r=await prepareRelease(f.root,f.plan,f.snapshot);assert.equal(r.status,'FAIL');assert(r.blockers.includes('GATE_REJECTED:tests'));assert.deepEqual(await readFile(join(f.root,'build.json')),before);
 f.plan.gates=f.plan.gates.slice(1);r=await prepareRelease(f.root,f.plan,f.snapshot);assert.equal(r.status,'FAIL');assert(r.blockers.includes('INVALID_RECIPE'));
});
test('gate receipt must match source, name and explicit numeric exit0',async t=>{
 for(const change of [{sourceCommit:'b'.repeat(40)},{name:'other'},{exitCode:null}]){
  const f=await fixture(t);await editGate(f,change);const r=await prepareRelease(f.root,f.plan,f.snapshot);assert.equal(r.status,'FAIL');assert(r.blockers.includes('GATE_REJECTED:tests'));
 }
});
test('artifact or source working bytes drift blocks without changing source',async t=>{
 const f=await fixture(t);await writeFile(join(f.root,'artifact.txt'),'changed');assert.equal((await prepareRelease(f.root,f.plan,f.snapshot)).status,'FAIL');
 await writeFile(join(f.root,'artifact.txt'),'built');await writeFile(join(f.root,'source.js'),'changed');const r=await prepareRelease(f.root,f.plan,f.snapshot);assert.equal(r.status,'FAIL');assert(r.blockers.includes('SOURCE_DRIFT'));
});
test('HEAD mismatch blocks even with otherwise valid evidence',async t=>{
 const f=await fixture(t);const r=await prepareRelease(f.root,f.plan,async()=>({...await f.snapshot(),head:'b'.repeat(40)}));assert.equal(r.status,'FAIL');assert(r.blockers.includes('HEAD_MISMATCH'));
});
test('unknown authority fields, duplicate gates and absent evidence fail closed',async t=>{
 const f=await fixture(t);for(const p of [{...f.plan,authorize:true},{...f.plan,gates:[...f.plan.gates,f.plan.gates[0]]},{...f.plan,artifacts:[]}])assert.equal((await prepareRelease(f.root,p,f.snapshot)).status,'FAIL');
 f.plan.gates[0].path='absent.json';const r=await prepareRelease(f.root,f.plan,f.snapshot);assert.equal(r.status,'FAIL');assert(r.blockers.includes('ARTIFACT_CHECK_FAILED'));
});
test('CLI does not silently succeed by symlink, including preserve-symlinks-main',async t=>{
 const f=await fixture(t),alias=join(f.root,'release.mjs');await symlink(resolve('scripts/prepare-release-manifest.mjs'),alias);
 for(const flags of [[],['--preserve-symlinks-main']]){const r=spawnSync(process.execPath,[...flags,alias,'absent.json'],{cwd:f.root,encoding:'utf8'});assert.equal(r.status,1);assert.equal(JSON.parse(r.stdout).status,'FAIL');}
});

test('receipt hash and status must come from the same bytes, not two rotating versions',async t=>{
 const f=await fixture(t);await editGate(f,{status:'FAIL',exitCode:1});
 const target=await fsPromises.realpath(join(f.root,'tests.json')),original=fsPromises.readFile;let reads=0;
 fsPromises.readFile=async function(path,...args){const bytes=await original(path,...args);if(resolve(String(path))===target&&++reads===1)await writeFile(target,JSON.stringify({name:'tests',sourceCommit:source,status:'PASS',exitCode:0}));return bytes;};syncBuiltinESMExports();
 try{const r=await prepareRelease(f.root,f.plan,f.snapshot);assert(reads>=1);assert.equal(r.status,'FAIL');assert(r.blockers.includes('GATE_REJECTED:tests'));}
 finally{fsPromises.readFile=original;syncBuiltinESMExports();}
});
test('null receipt and missing lock are explicit failures, not thrown or prepared',async t=>{
 const f=await fixture(t);await writeFile(join(f.root,'tests.json'),'null');f.plan.gates[0].sha256=sha('null');
 const r=await prepareRelease(f.root,f.plan,f.snapshot);assert.equal(r.status,'FAIL');assert(r.blockers.includes('GATE_REJECTED:tests'));
 const other=await fixture(t),noLock=async()=>({...await other.snapshot(),files:(await other.snapshot()).files.filter(x=>x.path!=='package-lock.json')});
 assert.equal((await prepareRelease(other.root,other.plan,noLock)).status,'FAIL');
});
async function gitFixture(t){
 const f=await fixture(t);await mkdir(join(f.root,'src'));await mkdir(join(f.root,'operations/aut-01-release'),{recursive:true});
 await writeFile(join(f.root,'src/a.js'),'export const x=1;');await writeFile(join(f.root,'package.json'),'{"name":"synthetic"}');
 await writeFile(join(f.root,'operations/aut-01-release/source-package.json'),JSON.stringify({files:[{path:'package.json'},{path:'package-lock.json'}]}));
 const env={PATH:'/usr/bin:/bin',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null'};
 const git=(...args)=>execFileSync('/usr/bin/git',['--no-optional-locks','-c','core.hooksPath=/dev/null',...args],{cwd:f.root,env,encoding:'utf8',stdio:['ignore','pipe','pipe']});
 git('init','--quiet','--template=');git('add','src','package.json','package-lock.json','operations/aut-01-release/source-package.json');
 git('-c','user.name=Synthetic','-c','user.email=synthetic@example.invalid','-c','commit.gpgsign=false','commit','-qm','fixture');
 f.plan.sourceCommit=git('rev-parse','HEAD').trim();
 for(const g of f.plan.gates){const body=JSON.stringify({name:g.name,sourceCommit:f.plan.sourceCommit,status:'PASS',exitCode:0});await writeFile(join(f.root,g.path),body);g.sha256=sha(body);}
 await writeFile(join(f.root,'recipe.json'),JSON.stringify(f.plan));
 const cli=()=>{const r=spawnSync(process.execPath,[resolve('scripts/prepare-release-manifest.mjs'),'recipe.json'],{cwd:f.root,env,encoding:'utf8'});return{exit:r.status,report:JSON.parse(r.stdout)};};return{...f,git,cli};
}
test('real Git CLI succeeds, leaves index unchanged and detects assume-unchanged byte drift',async t=>{
 const f=await gitFixture(t),path=join(f.root,'src/a.js');await utimes(path,new Date('2000-01-01'),new Date('2000-01-01'));
 const before=await readFile(join(f.root,'.git/index'));const ok=f.cli();assert.equal(ok.exit,0);assert.equal(ok.report.status,'PREPARED_LOCAL');assert.deepEqual(await readFile(join(f.root,'.git/index')),before);
 f.git('update-index','--assume-unchanged','src/a.js');await writeFile(path,'export const x=2;');
 const bad=f.cli();assert.equal(bad.exit,1);assert.equal(bad.report.status,'FAIL');assert(bad.report.blockers.includes('SOURCE_DRIFT'));
});
test('ignored additions under source are not silently treated as a clean tested tree',async t=>{
 const f=await gitFixture(t);await writeFile(join(f.root,'.gitignore'),'src/ignored.js\n');await writeFile(join(f.root,'src/ignored.js'),'synthetic');
 const r=f.cli();assert.equal(r.exit,1);assert(r.report.blockers.includes('SOURCE_DRIFT'));
});
