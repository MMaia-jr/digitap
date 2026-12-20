import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {child} from '../../scripts/megazord-terminal.mjs';
const env={PATH:process.env.PATH};
function output(){return join(mkdtempSync(join(tmpdir(),'mz-diagnostic-')),'child.json');}
test('preserva exit code e stderr originais sanitizados em recibo privado',async()=>{
 const path=output();let failure;
 try{await child(process.execPath,['-e',"process.stderr.write('Error: image unavailable at bootstrap\\n');process.exit(17)"],process.cwd(),env,10000,false,{path,label:'supabase.start'});}catch(e){failure=e;}
 assert.equal(failure?.code,'CHILD_FAILED');const r=JSON.parse(readFileSync(path));assert.equal(r.exitCode,17);assert.equal(r.signal,null);assert.equal(r.stderr,'Error: image unavailable at bootstrap\n');assert.equal(failure.diagnosticLog,path);assert.equal(statSync(path).mode&0o077,0);
});
test('não grava senhas, JWTs, chaves, URLs com credenciais nem segredos conhecidos',async()=>{
 const path=output(),secret='private-fixture-value';
 const text='Error: bootstrap stopped\nSUPABASE_SECRET_KEY=sb_secret_fixture123\npassword="pass-fixture"\npostgresql://postgres:db-fixture@127.0.0.1:59852/postgres\nBearer opaque-fixture\neyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJmaXh0dXJlIn0.signatureFixture\n'+secret;
 await assert.rejects(child(process.execPath,['-e','process.stderr.write('+JSON.stringify(text)+');process.exit(3)'],process.cwd(),env,10000,false,{path,label:'supabase.start',redact:[secret]}));
 const r=JSON.parse(readFileSync(path)),serialized=JSON.stringify(r);assert.ok(r.stderr.includes('Error: bootstrap stopped'));for(const value of [secret,'sb_secret_fixture123','pass-fixture','db-fixture','opaque-fixture','signatureFixture'])assert.equal(serialized.includes(value),false);
});
test('sucesso conserva stdout para status JSON sem gravar credenciais no log',async()=>{
 const path=output();const value=await child(process.execPath,['-e',"process.stdout.write('{\"SECRET_KEY\":\"sb_secret_fixture123\"}')"],process.cwd(),env,10000,false,{path,label:'supabase.status'});
 assert.equal(JSON.parse(value).SECRET_KEY,'sb_secret_fixture123');const r=JSON.parse(readFileSync(path));assert.equal(r.exitCode,0);assert.equal(JSON.stringify(r).includes('sb_secret_fixture123'),false);
});
test('distingue saída excedida de exit code não zero',async()=>{
 const path=output();let failure;try{await child(process.execPath,['-e',"process.stdout.write('x'.repeat(9*1024*1024))"],process.cwd(),env,10000,false,{path,label:'synthetic.output'});}catch(e){failure=e;}
 assert.equal(failure?.code,'CHILD_OUTPUT_LIMIT');const r=JSON.parse(readFileSync(path));assert.equal(r.reason,'output_limit');assert.equal(r.stdoutTruncated,true);
});
