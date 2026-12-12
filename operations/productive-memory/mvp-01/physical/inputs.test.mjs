import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const input=await import('./inputs.mjs').catch(()=>({}));
const root='/private/tmp/digitap-mvp01-homolog-20261210-unit/';
const secrets={databasePassword:'SYNTHETIC_DATABASE_PASSWORD_1234567890',jwtSecret:'SYNTHETIC_JWT_SECRET_1234567890_abcdefgh',publishableKey:'sb_publishable_SYNTHETIC_1234567890',secretKey:'sb_secret_SYNTHETIC_1234567890'};
const bundle=()=>input.prepareInputs({privateRoot:root,secrets,now:1900000000});
test('pure fresh profile prepares six pinned native services and secret-free argv',()=>{
 assert.equal(typeof input.prepareInputs,'function');const p=bundle();
 assert.deepEqual(Object.keys(p.services).sort(),['auth','db','kong','mail','rest','storage']);
 for(const [role,s] of Object.entries(p.services)){
  assert.equal(s.hostname,role);assert.equal(s.container_name,p.project+'-'+role);assert.deepEqual(s.ports,[]);
  assert.equal(s.mem_limit,role==='db'?'768m':'384m');assert.equal(s.pids_limit,128);assert.equal(s.cpus,.5);
  const argv=input.serviceCreateArgv(p,role);assert.ok(argv.includes('--dns'));assert.ok(argv.includes('127.0.0.1'));
  for(const secret of Object.values(secrets))assert.equal(JSON.stringify(argv).includes(secret),false);
 }
 assert.deepEqual(p.services.auth.volumes,[]);assert.equal(p.services.db.volumes.length,3);assert.equal(p.services.storage.volumes.length,1);
});
test('canonical native DB/auth/rest/storage role secrets and JWTs agree',()=>{
 const p=bundle(),e=p.env;
 assert.equal(e.db.POSTGRES_PASSWORD,secrets.databasePassword);assert.equal(e.db.JWT_SECRET,secrets.jwtSecret);
 assert.ok(e.auth.GOTRUE_DB_DATABASE_URL.includes('supabase_auth_admin:'));
 assert.ok(e.rest.PGRST_DB_URI.includes('authenticator:'));assert.ok(e.storage.DATABASE_URL.includes('supabase_storage_admin:'));
 assert.equal(e.auth.GOTRUE_SMTP_HOST,'mail');assert.equal(e.auth.GOTRUE_SMTP_PORT,'1025');
 for(const role of ['anon','service_role']){const token=role==='anon'?e.storage.ANON_KEY:e.storage.SERVICE_KEY;assert.equal(JSON.parse(Buffer.from(token.split('.')[1],'base64url')).role,role);}
 assert.equal(e.storage.POSTGREST_URL,'http://rest:3000');assert.equal(e.storage.STORAGE_BACKEND,'file');
 assert.equal(e.kong.KONG_ADMIN_LISTEN,'off');assert.equal(e.kong.KONG_DATABASE,'off');
});
test('pinned native Kong subset preserves human Bearer and translates both opaque keys',()=>{
 const p=bundle(),yaml=Buffer.from(p.env.kong.DIGITAP_KONG_CONFIG_BASE64,'base64').toString();
 for(const name of ['auth-v1-open','auth-v1-open-callback','auth-v1-open-authorize','auth-v1','rest-v1','storage-v1'])assert.ok(yaml.includes('name: '+name+'\n'));
 for(const path of ['/pg/','/rest-admin/','/mcp','/analytics/','/functions/','/realtime/','/graphql/','/storage/v1/s3/'])assert.equal(yaml.includes(path),false);
 assert.equal((yaml.match(/Authorization: /g)??[]).length,6);
 assert.ok(yaml.includes("headers.authorization:sub(1, 10) ~= 'Bearer sb_'"));
 assert.ok(yaml.includes("headers.apikey == '"+secrets.secretKey+"'"));assert.ok(yaml.includes("headers.apikey == '"+secrets.publishableKey+"'"));
 assert.ok(yaml.includes('url: http://auth:9999/'));assert.ok(yaml.includes('url: http://rest:3000/'));assert.ok(yaml.includes('url: http://storage:5000/'));
 assert.equal(yaml.includes('{{ .'),false);assert.ok(p.services.kong.command[1].includes('base64 -d'));
 assert.ok(p.services.kong.command[1].includes('umask 077'));assert.equal(JSON.stringify(p.services.kong.command).includes(secrets.secretKey),false);
});
test('private writer uses only0700 directories,0600 exclusive files and no old input reads',()=>{
 const calls=[],io={mkdirSync:(path,options)=>calls.push({kind:'dir',path,options}),writeFileSync:(path,text,options)=>calls.push({kind:'file',path,text,options})};
 const p=bundle();input.writePrivateInputs(p,io);
 assert.equal(calls.filter(c=>c.kind==='dir').length,3);
 for(const c of calls){assert.ok(c.path.startsWith(root));assert.equal(c.options.mode,c.kind==='dir'?0o700:0o600);if(c.kind==='file')assert.equal(c.options.flag,'wx');}
 assert.deepEqual(JSON.parse(calls.find(c=>c.path===root+'app-env.private.json').text),p.appEnv);
 const markers=JSON.parse(calls.find(c=>c.path===root+'inputs/native-markers.private.json').text);
 for(const secret of Object.values(secrets))assert.ok(markers.includes(secret));
 for(const c of calls.filter(c=>c.path.endsWith('.env')))assert.equal(c.text.split('\n').some(l=>l&&!/^[A-Z0-9_]+=.*$/.test(l)),false);
 const source=readFileSync(new URL('./inputs.mjs',import.meta.url),'utf8');assert.equal(source.includes('process.env'),false);assert.equal(source.includes('execFile'),false);
});
test('rejects foreign namespace, injection, missing credentials and unsafe roots',()=>{
 for(const privateRoot of ['/tmp/other/','/private/tmp/digitap-convergencia01-20261210-unit/',root+'../other/'])assert.throws(()=>input.prepareInputs({privateRoot,secrets,now:1900000000}));
 for(const value of ['too-short','contains\nnewline_1234567890','bad\'quote_12345678901234567890'])assert.throws(()=>input.prepareInputs({privateRoot:root,secrets:{...secrets,jwtSecret:value},now:1900000000}));
 assert.throws(()=>input.prepareInputs({privateRoot:root,secrets:null,now:1900000000}));
 assert.throws(()=>input.generateFreshSecrets({executionAuthorized:false}));
});

// Cooperative continuation: pure renewal recipe, never real credential writes.
test('renewal retains the four original secrets and changes only derived JWT input files',()=>{
 const old=bundle(),markers=JSON.parse(old.files.find(f=>f.path.endsWith('native-markers.private.json')).content);
 assert.equal(typeof input.planSyntheticTokenRenewal,'function');
 const plan=input.planSyntheticTokenRenewal({privateRoot:root,markers,now:1900100000});
 assert.deepEqual(plan.files.map(f=>f.path.slice(root.length)).sort(),['inputs/kong.env','inputs/storage.env']);
 assert.deepEqual(plan.markers.slice(0,4),markers.slice(0,4));
 assert.notEqual(plan.markers[4],markers[4]);assert.notEqual(plan.markers[5],markers[5]);
 for(const f of old.files.filter(f=>!['inputs/kong.env','inputs/storage.env','inputs/native-markers.private.json'].includes(f.path.slice(root.length))))assert.equal(plan.unchanged.find(x=>x.path===f.path).sha256,createHash('sha256').update(f.content).digest('hex'));
 assert.equal(plan.expiresAt,1900100000+86400);
 for(const marker of [...markers,...plan.markers])assert.equal(JSON.stringify(plan.evidence).includes(marker),false);
});
test('renewal rejects foreign roots, corrupt old JWTs, backwards time and changed keys',()=>{
 const markers=JSON.parse(bundle().files.find(f=>f.path.endsWith('native-markers.private.json')).content);
 assert.equal(typeof input.planSyntheticTokenRenewal,'function');
 for(const change of [m=>m[4]+='tampered',m=>m[0]='short',m=>m[1]='OTHER_JWT_SIGNING_SECRET_1234567890',m=>m[5]=m[4]]){
  const changed=[...markers];change(changed);assert.throws(()=>input.planSyntheticTokenRenewal({privateRoot:root,markers:changed,now:1900100000}));
 }
 assert.throws(()=>input.planSyntheticTokenRenewal({privateRoot:'/tmp/foreign/',markers,now:1900100000}));
 assert.throws(()=>input.planSyntheticTokenRenewal({privateRoot:root,markers,now:1800000000}));
});
