import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,mkdir,symlink,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {verifyArtifacts} from '../../scripts/verify-engineering-artifacts.mjs';
const hash=value=>createHash('sha256').update(value).digest('hex');
const plan=files=>({version:1,files});
async function fixture(t){
  const outer=await mkdtemp(join(tmpdir(),'digitap-eng09-'));
  const root=join(outer,'project');await mkdir(root);
  t.after(()=>rm(outer,{recursive:true,force:true}));
  await writeFile(join(root,'data.json'),'{"count":1}');
  return {root,outer};
}
test('checks explicit JSON/hash/links read-only and repeats deterministically',async t=>{
  const {root}=await fixture(t);await writeFile(join(root,'README.md'),'[data](data.json#section) [web](https://example.invalid)');
  const manifest=plan([{path:'data.json',json:true,sha256:hash('{"count":1}')},{path:'README.md',links:true}]);
  const first=await verifyArtifacts(root,manifest);
  assert.equal(first.status,'PASS');assert.equal(first.files.length,2);
  assert.deepEqual(await verifyArtifacts(root,manifest),first);
  assert.equal(await readFile(join(root,'data.json'),'utf8'),'{"count":1}');
});
test('bad hash fails one artifact but preserves the independently valid result',async t=>{
  const {root}=await fixture(t);await writeFile(join(root,'other.json'),'{}');
  const result=await verifyArtifacts(root,plan([{path:'data.json',json:true},{path:'other.json',sha256:'0'.repeat(64)}]));
  assert.equal(result.status,'FAIL');assert.equal(result.files[0].status,'PASS');
  assert.equal(result.files[1].issues[0].code,'HASH_MISMATCH');
});
test('invalid JSON reports no raw private content',async t=>{
  const {root}=await fixture(t);await writeFile(join(root,'bad.json'),'PRIVATE_SYNTHETIC invalid');
  const result=await verifyArtifacts(root,plan([{path:'bad.json',json:true}]));
  assert.equal(result.status,'FAIL');assert.equal(result.files[0].issues[0].code,'INVALID_JSON');
  assert(!JSON.stringify(result).includes('PRIVATE_SYNTHETIC'));
});
test('missing file blocks, without swallowing the failure',async t=>{
  const {root}=await fixture(t);const result=await verifyArtifacts(root,plan([{path:'missing.json'}]));
  assert.equal(result.status,'FAIL');assert.equal(result.files[0].issues[0].code,'MISSING_FILE');
});
test('broken local references fail; examples in fenced code are ignored',async t=>{
  const {root}=await fixture(t);await writeFile(join(root,'README.md'),'```md\n[example](not-real.md)\n```\n[missing](absent.md)');
  const result=await verifyArtifacts(root,plan([{path:'README.md',links:true}]));
  assert.equal(result.status,'FAIL');assert.deepEqual(result.files[0].issues,[{code:'BROKEN_LINK',link:1}]);
});
test('rejects invalid schema, duplicate entries and unsafe source paths',async t=>{
  const {root}=await fixture(t);
  for(const manifest of [{version:2,files:[]},plan([]),{...plan([{path:'data.json'}]),execute:true},plan([{path:'data.json',extra:true}]),plan([{path:'data.json'},{path:'data.json'}]),plan([{path:'../secret'}]),plan([{path:'/tmp/secret'}]),plan([{path:'data.json',sha256:'bad'}])]){
    assert.equal((await verifyArtifacts(root,manifest)).status,'FAIL');
  }
});
test('static symlink escape and canonical hidden credential paths are rejected',async t=>{
  const {root,outer}=await fixture(t);await writeFile(join(outer,'secret'),'SYNTHETIC');await symlink(join(outer,'secret'),join(root,'escape'));
  await writeFile(join(root,'.env'),'SYNTHETIC');await symlink(join(root,'.env'),join(root,'alias'));
  for(const path of ['escape','.env','alias']){
    const result=await verifyArtifacts(root,plan([{path}]));assert.equal(result.status,'FAIL');assert(!JSON.stringify(result).includes('SYNTHETIC'));
  }
});
test('local link cannot escape root through traversal or symlink',async t=>{
  const {root,outer}=await fixture(t);await writeFile(join(outer,'secret'),'SYNTHETIC');await symlink(join(outer,'secret'),join(root,'alias'));
  for(const target of ['../secret','alias']){
    await writeFile(join(root,'README.md'),`[bad](${target})`);
    const result=await verifyArtifacts(root,plan([{path:'README.md',links:true}]));assert.equal(result.status,'FAIL');
  }
});
test('CLI exits nonzero for failure and zero for valid manifest',async t=>{
  const {root}=await fixture(t);const cli=resolve('scripts/verify-engineering-artifacts.mjs');
  for(const [manifest,status] of [[plan([{path:'missing'}]),1],[plan([{path:'data.json',json:true}]),0]]){
    await writeFile(join(root,'plan.json'),JSON.stringify(manifest));
    const result=spawnSync(process.execPath,[cli,'plan.json'],{cwd:root,encoding:'utf8'});
    assert.equal(result.status,status);assert.equal(JSON.parse(result.stdout).status,status===0?'PASS':'FAIL');
  }
});

test('CLI invoked by symlink still validates and emits the correct status',async t=>{
  const {root}=await fixture(t);const alias=join(root,'verify.mjs');
  await symlink(resolve('scripts/verify-engineering-artifacts.mjs'),alias);
  for(const flags of [[],['--preserve-symlinks-main']])for(const [manifest,status] of [[plan([{path:'missing'}]),1],[plan([{path:'data.json',json:true}]),0]]){
    await writeFile(join(root,'plan.json'),JSON.stringify(manifest));
    const result=spawnSync(process.execPath,[...flags,alias,'plan.json'],{cwd:root,encoding:'utf8'});
    assert.equal(result.status,status);assert.equal(JSON.parse(result.stdout).status,status===0?'PASS':'FAIL');
  }
});
test('broken links expose only ordinal, never private destination/query/fragment',async t=>{
  const {root}=await fixture(t);await writeFile(join(root,'README.md'),'[bad](missing?PRIVATE_QUERY#PRIVATE_FRAGMENT)');
  const result=await verifyArtifacts(root,plan([{path:'README.md',links:true}]));
  assert.equal(result.status,'FAIL');assert.deepEqual(result.files[0].issues,[{code:'BROKEN_LINK',link:1}]);
  assert(!JSON.stringify(result).includes('PRIVATE_'));
});
test('supported Markdown excludes long/open fences, inline code and bracket-free prose',async t=>{
  const {root}=await fixture(t);
  for(const text of ['````md\n```\n[fake](missing)\n```\n````','```md\n[fake](missing)','`[fake](missing)`','ordinary prose ](missing)']){
    await writeFile(join(root,'README.md'),text);
    assert.equal((await verifyArtifacts(root,plan([{path:'README.md',links:true}]))).status,'PASS');
  }
});
test('JSON rejects invalid UTF-8 without exporting source bytes',async t=>{
  const {root}=await fixture(t);await writeFile(join(root,'bad.json'),Buffer.from([0x22,0xff,0x22]));
  const result=await verifyArtifacts(root,plan([{path:'bad.json',json:true}]));
  assert.equal(result.status,'FAIL');assert.equal(result.files[0].issues[0].code,'INVALID_JSON');
});
test('links in an in-root symlink use the canonical source directory',async t=>{
  const {root}=await fixture(t);await mkdir(join(root,'docs'));
  await writeFile(join(root,'docs','inside.json'),'{}');
  await writeFile(join(root,'docs','note.md'),'[inside](inside.json)');
  await symlink(join(root,'docs','note.md'),join(root,'alias.md'));
  assert.equal((await verifyArtifacts(root,plan([{path:'alias.md',links:true}]))).status,'PASS');
});
