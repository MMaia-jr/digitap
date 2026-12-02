// SPDX-License-Identifier: AGPL-3.0-only
// Link local evidence to committed release source. Never deploys or grants authority.
import {readFile,realpath,lstat}from'node:fs/promises';
import {execFileSync,spawnSync}from'node:child_process';
import {createHash}from'node:crypto';import{resolve,relative,sep}from'node:path';import{fileURLToPath,pathToFileURL}from'node:url';
const {verifyArtifacts}=await import(new URL('./verify-engineering-artifacts.mjs',pathToFileURL(await realpath(fileURLToPath(import.meta.url)))));
const required=['tests','types','lint','build','public-artifacts'];
const hash=b=>createHash('sha256').update(b).digest('hex');
const object=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k));
const file=e=>object(e,['path','sha256','json'])&&typeof e.path==='string'&&typeof e.sha256==='string'&&/^[a-f0-9]{64}$/.test(e.sha256)&&(e.json===undefined||typeof e.json==='boolean');
function valid(p){return object(p,['version','sourceCommit','gates','artifacts'])&&p.version===1&&/^[a-f0-9]{40}$/.test(p.sourceCommit)&&Array.isArray(p.gates)&&p.gates.length===required.length&&new Set(p.gates.map(g=>g?.name)).size===required.length&&p.gates.every(g=>object(g,['name','path','sha256'])&&required.includes(g.name)&&file({path:g.path,sha256:g.sha256}))&&Array.isArray(p.artifacts)&&p.artifacts.length>0&&p.artifacts.every(file);}
async function gitSnapshot(repo,commit){
 const root=await realpath(resolve(repo));
 const git=args=>execFileSync('git',['--no-optional-locks',...args],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:16000000});
 const head=git(['rev-parse','HEAD']).trim();if(head!==commit)return{head};
 const previous=JSON.parse(git(['show',commit+':operations/aut-01-release/source-package.json']));
 const roots=previous.files.map(f=>f.path).filter(p=>!p.includes('/'));
 const scope=['src','public',...roots],gateScope=[...scope,'tests','vitest.config.ts','eslint.config.mjs'];
 const list=paths=>git(['ls-tree','-rz',commit,'--',...paths]).split('\0').filter(Boolean).map(row=>{const[meta,path]=row.split('\t');if(!/^100(?:644|755) blob /.test(meta))throw Error('Unsupported source entry');return{path,executable:meta.startsWith('100755')};});
 const packagePaths=new Set(list(scope).map(f=>f.path).filter(p=>!p.endsWith('.md')));
 const files=[];let matchesWorktree=true;
 for(const entry of list(gateScope)){
  const bytes=execFileSync('git',['--no-optional-locks','show',commit+':'+entry.path],{cwd:root,maxBuffer:16000000,stdio:['ignore','pipe','pipe']});
  const expected=hash(bytes);if(packagePaths.has(entry.path))files.push({path:entry.path,sha256:expected});
  try{
   const path=resolve(root,entry.path),actual=await realpath(path),rel=relative(root,actual),info=await lstat(path);
   if(!info.isFile()||rel==='..'||rel.startsWith('..'+sep)||!!(info.mode&0o111)!==entry.executable||hash(await readFile(actual))!==expected)matchesWorktree=false;
  }catch{matchesWorktree=false;}
 }
 const staged=spawnSync('git',['--no-optional-locks','diff','--cached','--quiet',commit,'--',...gateScope],{cwd:root,stdio:'pipe'});
 if(staged.status!==0||git(['ls-files','--others','--exclude-standard','--',...gateScope]).trim()||git(['ls-files','--others','--ignored','--exclude-standard','--',...gateScope]).trim())matchesWorktree=false;
 return{head,files:files.sort((a,b)=>a.path.localeCompare(b.path)),matchesWorktree,dirty:!!git(['status','--porcelain=v1','--untracked-files=normal']).trim()};
}
export async function prepareRelease(repo,plan,snapshot=gitSnapshot){
 const result={version:1,status:'FAIL',publication:{authorized:false,remotePreflight:'NOT_RUN',hostedQA:'NOT_RUN'},blockers:[]};
 if(!valid(plan)){result.blockers.push('INVALID_RECIPE');return result;}
 result.sourceCommit=plan.sourceCommit;
 let state;try{state=await snapshot(repo,plan.sourceCommit);}catch{result.blockers.push('SOURCE_UNAVAILABLE');return result;}
 if(state?.head!==plan.sourceCommit){result.blockers.push('HEAD_MISMATCH');return result;}
 if(state.matchesWorktree!==true||!state.files?.length){result.blockers.push('SOURCE_DRIFT');return result;}
 if(!state.files.some(f=>f.path==='package-lock.json'&&/^[a-f0-9]{64}$/.test(f.sha256))){result.blockers.push('LOCKFILE_MISSING');return result;}
 const manifest={version:1,files:[...plan.gates.map(g=>({path:g.path,sha256:g.sha256,json:true})),...plan.artifacts]};
 const checked=await verifyArtifacts(repo,manifest);
 if(checked.status!=='PASS'){result.blockers.push('ARTIFACT_CHECK_FAILED');return result;}
 const gates=[];
 for(const entry of plan.gates){
  let g;try{const bytes=await readFile(resolve(repo,entry.path));if(hash(bytes)!==entry.sha256)throw Error('receipt changed');g=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{result.blockers.push('GATE_REJECTED:'+entry.name);continue;}
  if(!g||typeof g!=='object'||Array.isArray(g)||g.name!==entry.name||g.sourceCommit!==plan.sourceCommit||g.status!=='PASS'||g.exitCode!==0){result.blockers.push('GATE_REJECTED:'+entry.name);continue;}
  gates.push({name:entry.name,status:'PASS',exitCode:0,evidence:{path:entry.path,sha256:entry.sha256}});
 }
 result.gates=gates;
 if(result.blockers.length)return result;
 return{...result,status:'PREPARED_LOCAL',sourceCommit:plan.sourceCommit,sourceDigest:hash(JSON.stringify(state.files)),sourceFiles:state.files,worktree:{sourceMatchesCommit:true,hasChangesOutsideSource:state.dirty},dependencyLockSha256:state.files.find(f=>f.path==='package-lock.json')?.sha256??null,gates,artifacts:plan.artifacts.map(a=>({path:a.path,sha256:a.sha256})),node:process.version};
}
async function main(){
 let result;try{
  const path=process.argv[2];if(process.argv.length!==3||!path)throw Error('recipe required');
  const check=await verifyArtifacts(process.cwd(),{version:1,files:[{path,json:true}]});if(check.status!=='PASS')throw Error('invalid recipe');
  result=await prepareRelease(process.cwd(),JSON.parse(await readFile(path,'utf8')));
 }catch{result={version:1,status:'FAIL',publication:{authorized:false},blockers:['INVALID_RECIPE']};}
 console.log(JSON.stringify(result,null,2));process.exitCode=result.status==='PREPARED_LOCAL'?0:1;
}
if(process.argv[1]){let entry;try{entry=await realpath(resolve(process.argv[1]));}catch{/* Node rejects missing entry. */}if(entry===await realpath(fileURLToPath(import.meta.url)))await main();}
