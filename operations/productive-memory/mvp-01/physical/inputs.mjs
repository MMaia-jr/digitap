import {createHash,createHmac,randomBytes} from 'node:crypto';
import * as fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createMvpArgs,namespace,images,observedSource,observedSha256,publicPostinitSource,publicPostinitSha256} from './bootstrap/create-args-mvp.mjs';
import {nativeInitEntrypoint,nativeInitCommand,requiredNativeEnv} from './bootstrap/native-init-plan.mjs';
const templateFile=fileURLToPath(new URL('./native-templates.json',import.meta.url));
export const nativeTemplatesSha256='08c95dec7b9b441ba816688eb044d9384fb63e0f76721b122ef5514a59597e61';
const deny=()=>{throw Error('MVP01_INPUT_SCOPE');};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const privatePath=root=>{if(typeof root!=='string'||!new RegExp('^/private/tmp/'+namespace+'-[A-Za-z0-9_-]+/$').test(root))deny();return root;};
function templates(){
 const raw=fs.readFileSync(templateFile);if(sha(raw)!==nativeTemplatesSha256)deny();const p=JSON.parse(raw);
 for(const t of Object.values(p.templates))if(sha(t.text)!==t.sha256)deny();
 return p.templates;
}
function checkedSecrets(s){
 if(!s||Object.keys(s).sort().join()!==['databasePassword','jwtSecret','publishableKey','secretKey'].sort().join())deny();
 for(const v of Object.values(s))if(typeof v!=='string'||v.length<24||v.length>256||!/^[A-Za-z0-9_-]+$/.test(v))deny();
 if(s.jwtSecret.length<32||!s.publishableKey.startsWith('sb_publishable_')||!s.secretKey.startsWith('sb_secret_')||new Set(Object.values(s)).size!==4)deny();
 return s;
}
const jwt=(role,key,now)=>{const header=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),body=Buffer.from(JSON.stringify({iss:'supabase',role,iat:now,exp:now+86400})).toString('base64url');return header+'.'+body+'.'+createHmac('sha256',key).update(header+'.'+body).digest('base64url');};
// Exact public CLI YDo expression. A real user Bearer always wins over opaque apikeys.
export function nativeBearerToken({secretKey,publishableKey,serviceRoleKey,anonKey}){
 return `$((headers.authorization ~= nil and headers.authorization:sub(1, 10) ~= 'Bearer sb_' and headers.authorization) or (headers.apikey == '${secretKey}' and 'Bearer ${serviceRoleKey}') or (headers.apikey == '${publishableKey}' and 'Bearer ${anonKey}') or headers.apikey)`;
}
function kongSubset(t,keys){
 const wanted=['auth-v1-open','auth-v1-open-callback','auth-v1-open-authorize','auth-v1','rest-v1','storage-v1'];
 const blocks=t.eBn.text.split(/\n(?=  - name: )/),prefix=blocks.shift(),selected=blocks.filter(b=>wanted.includes(/^  - name: ([^\n]+)/.exec(b)?.[1]));
 if(selected.length!==6||!prefix.startsWith('_format_version:'))deny();
 // Native template includes boundary comments for the next service; remove only comments.
 let out=prefix+'\n'+selected.join('\n');out=out.split('\n').filter(line=>!/^\s*#/.test(line)).join('\n');
 const replacements={GotrueId:'auth',RestId:'rest',StorageId:'storage',BearerToken:nativeBearerToken(keys)};
 out=out.replace(/{{ \.([A-Za-z]+) }}/g,(_,key)=>{if(!Object.hasOwn(replacements,key))deny();return replacements[key];});
 if(out.includes('{{')||/\/rest-admin\/|\/pg\/|\/mcp|\/analytics\/|\/functions\/|\/realtime\/|\/graphql\/|\/storage\/v1\/s3\//.test(out))deny();
 return out;
}
function envText(env){
 return Object.entries(env).map(([key,value])=>{if(!/^[A-Z][A-Z0-9_]*$/.test(key)||typeof value!=='string'||/[\r\n\0]/.test(value))deny();return key+'='+value+'\n';}).join('');
}
// Pure rendering: reads only hash-pinned public templates; never reads an old env.
export function prepareInputs({privateRoot,secrets,now}){
 privatePath(privateRoot);checkedSecrets(secrets);if(!Number.isSafeInteger(now)||now<=0)deny();const t=templates();
 const {databasePassword,jwtSecret,publishableKey,secretKey}=secrets,anonKey=jwt('anon',jwtSecret,now),serviceRoleKey=jwt('service_role',jwtSecret,now);
 const api='http://127.0.0.1:59651',origin='http://127.0.0.1:3215',dbUrl=user=>'postgresql://'+user+':'+databasePassword+'@db:5432/postgres';
 const kongYaml=kongSubset(t,{publishableKey,secretKey,anonKey,serviceRoleKey});
 const env={
  db:{...requiredNativeEnv,POSTGRES_PASSWORD:databasePassword,PGPASSWORD:databasePassword,JWT_SECRET:jwtSecret,JWT_EXP:'3600'},
  auth:{GOTRUE_API_HOST:'0.0.0.0',GOTRUE_API_PORT:'9999',GOTRUE_DB_DRIVER:'postgres',GOTRUE_DB_DATABASE_URL:dbUrl('supabase_auth_admin'),DATABASE_URL:dbUrl('supabase_auth_admin'),GOTRUE_DB_MAX_POOL_SIZE:'2',GOTRUE_DB_MAX_IDLE_POOL_SIZE:'2',GOTRUE_SITE_URL:origin,API_EXTERNAL_URL:api+'/auth/v1',GOTRUE_URI_ALLOW_LIST:origin+'/**',GOTRUE_JWT_SECRET:jwtSecret,GOTRUE_JWT_EXP:'3600',GOTRUE_JWT_AUD:'authenticated',GOTRUE_JWT_ADMIN_ROLES:'service_role',GOTRUE_JWT_DEFAULT_GROUP_NAME:'authenticated',GOTRUE_JWT_ISSUER:api+'/auth/v1',GOTRUE_JWT_VALIDMETHODS:'HS256',GOTRUE_JWT_VALID_METHODS:'HS256',GOTRUE_DISABLE_SIGNUP:'false',GOTRUE_EXTERNAL_EMAIL_ENABLED:'true',GOTRUE_MAILER_AUTOCONFIRM:'false',GOTRUE_SMTP_HOST:'mail',GOTRUE_SMTP_PORT:'1025',GOTRUE_SMTP_ADMIN_EMAIL:'noreply@example.invalid',GOTRUE_SMTP_SENDER_NAME:'DigItap MVP01 synthetic',GOTRUE_MAILER_URLPATHS_INVITE:'/auth/v1/verify',GOTRUE_MAILER_URLPATHS_CONFIRMATION:'/auth/v1/verify',GOTRUE_MAILER_URLPATHS_RECOVERY:'/auth/v1/verify',GOTRUE_MAILER_URLPATHS_EMAIL_CHANGE:'/auth/v1/verify',GOTRUE_OAUTH_SERVER_ENABLED:'false'},
  rest:{PGRST_DB_URI:dbUrl('authenticator'),PGRST_DB_SCHEMAS:'public,graphql_public',PGRST_DB_EXTRA_SEARCH_PATH:'public,extensions',PGRST_DB_ANON_ROLE:'anon',PGRST_JWT_SECRET:jwtSecret,PGRST_DB_POOL:'2',PGRST_DB_MAX_ROWS:'1000',PGRST_SERVER_HOST:'0.0.0.0',PGRST_SERVER_PORT:'3000',PGRST_ADMIN_SERVER_PORT:'3001',PGRST_OPENAPI_SERVER_PROXY_URI:api+'/rest/v1',PGRST_LOG_LEVEL:'info'},
  storage:{DATABASE_URL:dbUrl('supabase_storage_admin'),DATABASE_SEARCH_PATH:'storage',SERVER_HOST:'0.0.0.0',STORAGE_PORT:'5000',PORT:'5000',ANON_KEY:anonKey,SERVICE_KEY:serviceRoleKey,AUTH_JWT_SECRET:jwtSecret,PGRST_JWT_SECRET:jwtSecret,POSTGREST_URL:'http://rest:3000',STORAGE_BACKEND:'file',FILE_STORAGE_BACKEND_PATH:'/mnt',STORAGE_FILE_BACKEND_PATH:'/mnt',TENANT_ID:namespace,REGION:'local',GLOBAL_S3_BUCKET:'stub',DB_HOST:'db',DB_PORT:'5432',DB_USER:'supabase_storage_admin',DB_PASSWORD:databasePassword,DB_NAME:'postgres',NODE_ENV:'development',FILE_SIZE_LIMIT:'52428800',TUS_URL_PATH:'/storage/v1/upload/resumable',S3_PROTOCOL_ENABLED:'false',IMAGE_TRANSFORMATION_ENABLED:'false',VECTOR_ENABLED:'false'},
  kong:{KONG_DATABASE:'off',KONG_DECLARATIVE_CONFIG:'/tmp/digitap-kong.yml',DIGITAP_KONG_CONFIG_BASE64:Buffer.from(kongYaml).toString('base64'),KONG_PROXY_LISTEN:'0.0.0.0:8000',KONG_ADMIN_LISTEN:'off',KONG_STATUS_LISTEN:'off',KONG_DNS_ORDER:'LAST,A,CNAME',KONG_DNS_NOT_FOUND_TTL:'1',KONG_DNS_VALID_TTL:'5',KONG_PLUGINS:'request-transformer,cors',KONG_NGINX_WORKER_PROCESSES:'1',KONG_NGINX_PROXY_PROXY_BUFFER_SIZE:'160k',KONG_NGINX_PROXY_PROXY_BUFFERS:'64 160k',KONG_PROXY_ACCESS_LOG:'off',KONG_ADMIN_ACCESS_LOG:'off',KONG_LOG_LEVEL:'warn'},
  mail:{MP_SMTP_BIND_ADDR:'0.0.0.0:1025',MP_UI_BIND_ADDR:'0.0.0.0:8025',MP_LOG_LEVEL:'warn'}
 };
 const services=Object.fromEntries(Object.entries(images).map(([role,image])=>[role,{container_name:namespace+'-'+role,hostname:role,image,labels:{'com.supabase.cli.project':namespace},networks:{local:{aliases:[role]}},ports:[],volumes:[],pids_limit:128,mem_limit:role==='db'?'768m':'384m',cpus:.5}]));
 services.db.volumes=[{type:'volume',source:'db',target:'/var/lib/postgresql/data'},{type:'bind',source:observedSource,target:'/docker-entrypoint-initdb.d/migrate.sh',read_only:true,sha256:observedSha256},{type:'bind',source:publicPostinitSource,target:'/etc/postgresql.schema.sql',read_only:true,sha256:publicPostinitSha256}];
 services.db.entrypoint=[...nativeInitEntrypoint];services.db.command=[...nativeInitCommand];
 services.storage.volumes=[{type:'volume',source:'storage',target:'/mnt'}];
 services.kong.entrypoint=['sh'];services.kong.command=['-c','set -eu; umask 077; printf \'%s\' "$DIGITAP_KONG_CONFIG_BASE64" | base64 -d > /tmp/digitap-kong.yml; exec /docker-entrypoint.sh kong docker-start'];
 const appEnv={APP_ORIGIN:origin,NEXT_PUBLIC_SUPABASE_URL:api,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:publishableKey,SUPABASE_SECRET_KEY:secretKey,SUPABASE_DB_URL:'postgresql://postgres:'+databasePassword+'@127.0.0.1:59652/postgres'};
 const markerValues=[...Object.values(secrets),anonKey,serviceRoleKey];
 const files=[...Object.entries(env).map(([role,e])=>({path:privateRoot+'inputs/'+role+'.env',content:envText(e)})),{path:privateRoot+'app-env.private.json',content:JSON.stringify(appEnv)+'\n'},{path:privateRoot+'inputs/native-markers.private.json',content:JSON.stringify(markerValues)+'\n'},{path:privateRoot+'inputs/services.private.json',content:JSON.stringify(services)+'\n'}];
 return {version:1,project:namespace,privateRoot,postinitSha256:publicPostinitSha256,services,env,appEnv,files};
}
export function serviceCreateArgv(bundle,role){if(bundle.project!==namespace||!Object.hasOwn(bundle.services,role))deny();return createMvpArgs(role,bundle.services[role],bundle);}
export function writePrivateInputs(bundle,io=fs){
 privatePath(bundle.privateRoot);if(bundle.project!==namespace)deny();
 // Nonrecursive mkdir refuses any preexisting root, including symlinks.
 io.mkdirSync(bundle.privateRoot,{mode:0o700});io.mkdirSync(bundle.privateRoot+'inputs',{mode:0o700});io.mkdirSync(bundle.privateRoot+'evidence',{mode:0o700});
 for(const f of bundle.files){if(!f.path.startsWith(bundle.privateRoot)||f.path.includes('/../'))deny();io.writeFileSync(f.path,f.content,{mode:0o600,flag:'wx'});}
 return {privateRoot:bundle.privateRoot,fileCount:bundle.files.length};
}
// These two functions are command recipes for a later separately authorized run.
// Neither executes during module loading or unit tests.
export function generateFreshSecrets({executionAuthorized}={}){
 if(executionAuthorized!==true)throw Error('MVP01_EXECUTION_AUTHORIZATION_REQUIRED');
 return {databasePassword:randomBytes(32).toString('base64url'),jwtSecret:randomBytes(48).toString('base64url'),publishableKey:'sb_publishable_'+randomBytes(24).toString('base64url'),secretKey:'sb_secret_'+randomBytes(32).toString('base64url')};
}
export function materializeProtectedInputs(privateRoot,{executionAuthorized}={}){
 privatePath(privateRoot);const secrets=generateFreshSecrets({executionAuthorized}),bundle=prepareInputs({privateRoot,secrets,now:Math.floor(Date.now()/1000)});writePrivateInputs(bundle);return bundle;
}

// Pure renewal plan for the existing synthetic profile. No writes and no key generation.
// The runtime separately verifies the original input hashes before admitting this plan.
export function planSyntheticTokenRenewal({privateRoot,markers,now}){
 privatePath(privateRoot);
 if(!Array.isArray(markers)||markers.length!==6||new Set(markers).size!==6)deny();
 const secrets={databasePassword:markers[0],jwtSecret:markers[1],publishableKey:markers[2],secretKey:markers[3]};
 checkedSecrets(secrets);
 let oldTime;
 try{oldTime=JSON.parse(Buffer.from(markers[4].split('.')[1],'base64url')).iat;}catch{deny();}
 if(!Number.isSafeInteger(oldTime)||!Number.isSafeInteger(now)||now<oldTime)deny();
 const before=prepareInputs({privateRoot,secrets,now:oldTime});
 const original=JSON.parse(before.files.find(f=>f.path.endsWith('native-markers.private.json')).content);
 if(JSON.stringify(original)!==JSON.stringify(markers))deny();
 const after=prepareInputs({privateRoot,secrets,now});
 const renewed=JSON.parse(after.files.find(f=>f.path.endsWith('native-markers.private.json')).content);
 const paths=['inputs/storage.env','inputs/kong.env'];
 const files=paths.map(name=>{
  const old=before.files.find(f=>f.path===privateRoot+name),next=after.files.find(f=>f.path===old.path);
  return {...next,beforeSha256:sha(old.content),afterSha256:sha(next.content)};
 });
 const unchanged=before.files.filter(f=>!paths.includes(f.path.slice(privateRoot.length))&&!f.path.endsWith('native-markers.private.json')).map(f=>{
  const next=after.files.find(n=>n.path===f.path);if(f.content!==next.content)deny();return{path:f.path,sha256:sha(f.content)};
 });
 return{files,markers:renewed,unchanged,expiresAt:now+86400,evidence:{version:1,roles:['anon','service_role'],issuedAt:now,expiresAt:now+86400,unchangedSecrets:4,changedPaths:[...paths,'inputs/native-markers.private.json']}};
}
