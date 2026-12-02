// SPDX-License-Identifier: AGPL-3.0-only
// Read-only verification of explicitly selected local artifacts, not a sandbox.
import {readFile,realpath,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,isAbsolute,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const keys=(value,allowed)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(k=>allowed.includes(k));
const restricted=path=>path.split(sep).some(p=>p.startsWith('.')&&!['.agents','.sitrep-data.json'].includes(p));
const inside=(root,path)=>{const rel=relative(root,path);return rel!==''&&rel!=='..'&&!rel.startsWith('..'+sep)&&!isAbsolute(rel);};
const safeEntry=path=>typeof path==='string'&&path.length>0&&!isAbsolute(path)&&!/[\\:\u0000-\u001f]/.test(path)&&path.split('/').every(p=>p&&p!=='.'&&p!=='..');
function validManifest(m){
  if(!keys(m,['version','files'])||m.version!==1||!Array.isArray(m.files)||!m.files.length)return false;
  const seen=new Set();
  return m.files.every(e=>{
    if(!keys(e,['path','sha256','json','links'])||!safeEntry(e.path)||seen.has(e.path))return false;
    seen.add(e.path);
    return(e.sha256===undefined||typeof e.sha256==='string'&&/^[a-f0-9]{64}$/i.test(e.sha256))&&['json','links'].every(k=>e[k]===undefined||typeof e[k]==='boolean');
  });
}
async function localFile(root,target){
  if(!inside(root,target)||restricted(relative(root,target)))throw Error('RESTRICTED_PATH');
  let actual;
  try{actual=await realpath(target);}catch{throw Error('MISSING_FILE');}
  if(!inside(root,actual)||restricted(relative(root,actual)))throw Error('RESTRICTED_PATH');
  if(!(await stat(actual)).isFile())throw Error('NOT_FILE');
  return actual;
}
function localLinks(text){
  // Supported subset: simple inline links, fences and inline code, not full Markdown.
  const prose=[];let fence=null;
  for(const line of text.split(/\r?\n/)){
    const marker=line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if(fence){
      if(marker&&marker[1][0]===fence.char&&marker[1].length>=fence.length&&!marker[2].trim())fence=null;
      continue;
    }
    if(marker){fence={char:marker[1][0],length:marker[1].length};continue;}
    prose.push(line.replace(/(`+).*?\1/g,''));
  }
  return [...prose.join('\n').matchAll(/\[[^\]\n]*\]\(([^)\n]+)\)/g)].map(m=>m[1].trim()).filter(x=>x&&!x.startsWith('#')&&!/^(https?:|mailto:|tel:)/i.test(x));
}
const parseJson=body=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body));
export async function verifyArtifacts(repo,manifest){
  const report={version:1,status:'FAIL',files:[],issues:[]};
  if(!validManifest(manifest)){report.issues.push({code:'INVALID_MANIFEST'});return report;}
  let root;
  try{root=await realpath(resolve(repo));}catch{report.issues.push({code:'INVALID_ROOT'});return report;}
  for(const entry of manifest.files){
    const item={path:entry.path,status:'FAIL',issues:[]};report.files.push(item);
    let actual,body;
    try{actual=await localFile(root,resolve(root,entry.path));body=await readFile(actual);}
    catch(error){item.issues.push({code:['MISSING_FILE','RESTRICTED_PATH','NOT_FILE'].includes(error.message)?error.message:'READ_ERROR'});continue;}
    item.sha256=createHash('sha256').update(body).digest('hex');
    if(entry.sha256&&entry.sha256.toLowerCase()!==item.sha256)item.issues.push({code:'HASH_MISMATCH'});
    if(entry.json){try{parseJson(body);}catch{item.issues.push({code:'INVALID_JSON'});}}
    if(entry.links)for(const [index,target] of localLinks(body.toString('utf8')).entries()){
      try{
        const link=decodeURIComponent(target.split('#')[0].replace(/^<|>$/g,''));
        if(!link||isAbsolute(link)||/^[a-z][a-z0-9+.-]*:/i.test(link))throw Error('INVALID_LINK');
        await localFile(root,resolve(dirname(actual),link));
      }catch{item.issues.push({code:'BROKEN_LINK',link:index+1});}
    }
    item.status=item.issues.length?'FAIL':'PASS';
  }
  report.status=report.files.every(f=>f.status==='PASS')?'PASS':'FAIL';return report;
}
async function main(){
  let report;
  try{
    const root=await realpath(process.cwd()),path=process.argv[2];
    if(!safeEntry(path)||process.argv.length!==3)throw Error('INVALID_MANIFEST');
    const source=await localFile(root,resolve(root,path));
    const manifest=parseJson(await readFile(source));report=await verifyArtifacts(root,manifest);
  }catch{report={version:1,status:'FAIL',files:[],issues:[{code:'INVALID_MANIFEST'}]};}
  console.log(JSON.stringify(report,null,2));process.exitCode=report.status==='PASS'?0:1;
}
if(process.argv[1]){
  let entry;try{entry=await realpath(resolve(process.argv[1]));}catch{ /* Node normally rejects a missing entry before import. */ }
  if(entry===await realpath(fileURLToPath(import.meta.url)))await main();
}
