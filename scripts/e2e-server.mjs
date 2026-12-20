import { parseEnv } from 'node:util';
import { execFileSync,spawn } from 'node:child_process';
import { mkdirSync,appendFileSync,existsSync,realpathSync,readFileSync,lstatSync,readdirSync,openSync,writeFileSync,closeSync,constants } from 'node:fs';
import { createServer } from 'node:net';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {resolve,dirname} from 'node:path';
import {StringDecoder} from 'node:string_decoder';
import {createHash} from 'node:crypto';

const mzRoot='/Users/alexandrechagasleaocryptoboy/projects/digitap-megazord-01-20261205';
const mzProject='mz-homolog-20261205-01';
const requireMZ=(condition,code)=>{if(!condition)throw Error('MZ_'+code);};

const sha256=body=>createHash('sha256').update(body).digest('hex');
const mzManifestPath='supabase/homologation-manifest.json';
const mzServices=['db','kong','storage','auth','rest','inbucket'];
const mzVolumes=['db','storage'].map(role=>'supabase_'+role+'_'+mzProject);
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
const fingerprint=value=>sha256(JSON.stringify(canonical(value)));
const pinnedFile=(root,path)=>{
 const target=resolve(root,path);
 requireMZ(realpathSync(target)===target&&!lstatSync(target).isSymbolicLink()&&lstatSync(target).isFile(),'PINNED_PATH');
 return readFileSync(target);
};

// Static lock only. This does not connect to PostgreSQL or apply SQL.
export function validateMegazordMigrations(manifest,root=mzRoot){
 requireMZ(manifest?.version===1&&manifest.projectId===mzProject&&manifest.state==='STATIC_ONLY_NOT_APPLIED','MIGRATION_MANIFEST');
 const previous='operations/megazord-01/mz-prod-01/infrastructure-manifest.json';
 requireMZ(manifest.previousManifest?.path===previous&&sha256(pinnedFile(root,previous))===manifest.previousManifest.sha256,'HISTORICAL_MANIFEST');
 const historical=JSON.parse(pinnedFile(root,previous)).migrations.entries;
 const actual=readdirSync(resolve(root,'supabase/migrations')).filter(x=>x.endsWith('.sql')).sort();
 requireMZ(actual.length===26&&manifest.migrations?.length===26&&historical.length===25,'MIGRATION_SET');
 let last='';
 for(const [index,entry] of manifest.migrations.entries()){
  const name=actual[index];
  requireMZ(/^\d{14}_[a-z0-9_]+\.sql$/.test(name)&&name.slice(0,14)>last&&entry.path==='supabase/migrations/'+name,'MIGRATION_ORDER');
  requireMZ(/^[a-f0-9]{64}$/.test(entry.sha256)&&sha256(pinnedFile(root,entry.path))===entry.sha256,'MIGRATION_HASH');
  if(index<25)requireMZ(entry.path===historical[index].path&&entry.sha256===historical[index].sha256,'HISTORICAL_MIGRATION');
  last=name.slice(0,14);
 }
 requireMZ(actual[25]==='20261206120000_cooperation_negotiations.sql','MIGRATION_ADDITION');
 requireMZ(manifest.templates?.length===2,'TEMPLATE_MANIFEST');
 for(const [i,name] of ['confirmation','recovery'].entries()){
  const entry=manifest.templates[i];
  requireMZ(entry.path==='supabase/templates/'+name+'.html'&&sha256(pinnedFile(root,entry.path))===entry.sha256,'TEMPLATE_HASH');
 }
 return manifest;
}

export function megazordInventoryIdentity(inventory){
 // Deliberately exclude Env/credentials; identity covers requested AND effective
 // mappings, mounts, starts and ownership metadata, not merely mutable names.
 return fingerprint({containers:inventory.containers.map(c=>({id:c.Id,name:c.Name,image:c.Image,created:c.Created,started:c.State?.StartedAt,labels:c.Config?.Labels,host:c.HostConfig,mounts:c.Mounts,networks:c.NetworkSettings?.Networks,ports:c.NetworkSettings?.Ports})).sort((a,b)=>a.id.localeCompare(b.id)),
  volumes:[...inventory.volumes].sort((a,b)=>a.Name.localeCompare(b.Name)),networks:[...inventory.networks].sort((a,b)=>a.Id.localeCompare(b.Id))});
}

function megazordSource(root,read){
 const manifest=validateMegazordMigrations(JSON.parse(pinnedFile(root,mzManifestPath)),root);
 const walk=path=>readdirSync(resolve(root,path),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path+'/'+e.name):[path+'/'+e.name]);
 requireMZ(JSON.parse(pinnedFile(root,'node_modules/supabase/package.json')).version==='3.0.0','CLI_VERSION');
 const paths=[...walk('src'),...walk('tests/e2e'),'tests/auth/mz-e2e-harness.test.ts','tests/auth/mz-homologation-profile.test.ts','node_modules/supabase/package.json','node_modules/supabase/dist/supabase.js','package.json','package-lock.json','scripts/e2e-server.mjs','supabase/config.toml',mzManifestPath,...manifest.migrations.map(m=>m.path),...manifest.templates.map(t=>t.path)].sort();
 const head=read('git',['rev-parse','HEAD']).trim();requireMZ(/^[a-f0-9]{40}$/.test(head),'SOURCE_HEAD');
 return {head,sha256:fingerprint(paths.map(path=>({path,sha256:sha256(pinnedFile(root,path))})))};
}

// This isolated project uses CLI defaults. Accept only the existing simple,
// one-line TOML form: quoted/dotted keys, inline tables and multiline values are
// deliberately refused rather than guessing whether they override templates.
export function validateMegazordTemplateConfig(config){
 for(const raw of config.split(/\r?\n/)){
  const line=raw.trim();if(!line||line.startsWith('#'))continue;
  if(line.startsWith('[')){
   const section=line.match(/^\[([a-z0-9_-]+(?:\.[a-z0-9_-]+)*)\]$/);
   requireMZ(section&&!section[1].split('.').includes('template'),'TEMPLATE_CONFIG');
  }else{
   const entry=line.match(/^([a-z][a-z0-9_]*)\s*=\s*(.+)$/);
   requireMZ(entry&&!['template','content_path'].includes(entry[1])&&!/^(?:\{|"{3}|'{3})/.test(entry[2]),'TEMPLATE_CONFIG');
  }
 }
}

// Megazord-only extension of the official supervisor. No provisioning occurs here.
export function validateMegazordEnvironment({root,realRoot,sourceRoot,realSourceRoot,env,config,envFiles,deploymentLink}){
 requireMZ([root,realRoot,sourceRoot,realSourceRoot].every(p=>p===mzRoot),'ROOT');
 requireMZ(env.DIGITAP_LOCAL_PROFILE==='megazord'&&env.NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE==='megazord','PROFILE');
 requireMZ(env.APP_ORIGIN==='http://127.0.0.1:3215'&&env.NEXT_PUBLIC_SUPABASE_URL==='http://127.0.0.1:59951','ORIGIN');
 requireMZ(env.NODE_ENV!=='production'&&!Object.keys(env).some(k=>(k==='VERCEL'||k.startsWith('VERCEL_'))&&env[k]!==undefined),'DEPLOYMENT');
 requireMZ(!deploymentLink&&!envFiles.length,'CONFIG_FILES');
 requireMZ(/^project_id = "mz-homolog-20261205-01"$/m.test(config),'PROJECT');
 validateMegazordTemplateConfig(config);
 requireMZ(!['NODE_OPTIONS','AI_GATEWAY_API_KEY','SUPABASE_DB_URL','DATABASE_URL','SUPABASE_SECRET_KEY','SUPABASE_SERVICE_ROLE_KEY','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','NEXT_PUBLIC_SUPABASE_ANON_KEY','SUPABASE_ACCESS_TOKEN','DOCKER_HOST','DOCKER_CONTEXT','DIGITAP_G4_03B_GATEWAY_REAL','DIGITAP_G4_03B_GATEWAY_MOCK'].some(k=>Boolean(env[k])),'INHERITED_SECRET_OR_TRANSPORT');
 requireMZ(env.A_PRACA_ALLOW_FIXTURE_CLEANUP==='1','FIXTURE_AUTHORIZATION');
 requireMZ(/^operations\/evidence\/mz-prod-01-[a-zA-Z0-9-]+$/.test(env.A_PRACA_EVIDENCE_DIR??''),'EVIDENCE_PATH');
 requireMZ(env.MZ_RUNTIME_RECEIPT===env.A_PRACA_EVIDENCE_DIR+'/runtime.json','RECEIPT_PATH');
 requireMZ(env.SUPABASE_PRIVATE_EVIDENCE_BUCKET===undefined||env.SUPABASE_PRIVATE_EVIDENCE_BUCKET==='digitap-portfolio-media','BUCKET');
}

export function validateMegazordRuntime({status,receipt,inventory,source,engineId}){
 requireMZ(status.API_URL==='http://127.0.0.1:59951','API');
 requireMZ(typeof status.DB_URL==='string'&&status.DB_URL===status.DB_URL.trim()&&!/[\s?#]/.test(status.DB_URL),'DATABASE');
 let database;try{database=new URL(status.DB_URL);}catch{throw Error('MZ_DATABASE');}
 requireMZ(['postgres:','postgresql:'].includes(database.protocol)&&database.hostname==='127.0.0.1'&&database.port==='59952'&&database.pathname==='/postgres'&&database.username==='postgres'&&Boolean(database.password)&&!database.search&&!database.hash,'DATABASE');
 requireMZ(/^sb_secret_[A-Za-z0-9_-]{12,}$/.test(status.SECRET_KEY??'')&&/^sb_publishable_[A-Za-z0-9_-]{12,}$/.test(status.PUBLISHABLE_KEY??'')&&status.SECRET_KEY!==status.PUBLISHABLE_KEY,'CREDENTIALS');
 requireMZ(receipt?.version===2&&receipt.projectId===mzProject&&receipt.root===mzRoot&&receipt.fixturesAuthorized===true&&receipt.basis==='live-observation','OWNERSHIP_RECEIPT');
 const age=Date.now()-Date.parse(receipt.capturedAt);
 requireMZ(Number.isFinite(age)&&age>=0&&age<=15*60*1000,'RECEIPT_FRESHNESS');
 requireMZ(source&&/^[a-f0-9]{40}$/.test(source.head)&&/^[a-f0-9]{64}$/.test(source.sha256)&&fingerprint(source)===fingerprint(receipt.source),'SOURCE_IDENTITY');
 requireMZ(typeof engineId==='string'&&engineId.length>0&&engineId===receipt.engineId,'ENGINE_IDENTITY');
 validateMegazordMigrations(JSON.parse(pinnedFile(mzRoot,mzManifestPath)));
 validateMegazordTemplateConfig(pinnedFile(mzRoot,'supabase/config.toml').toString('utf8'));
 const ids=receipt.containers?.map(c=>c.id),networks=receipt.networks,volumes=receipt.volumes;
 requireMZ(Array.isArray(ids)&&ids.length===6&&new Set(ids).size===ids.length&&ids.every(id=>/^[a-f0-9]{64}$/.test(id)),'CONTAINER_IDS');
 requireMZ(Array.isArray(networks)&&networks.length===1&&networks.every(id=>/^[a-f0-9]{64}$/.test(id))&&Array.isArray(volumes)&&volumes.length===2&&mzVolumes.every(name=>volumes.includes(name))&&new Set(volumes).size===volumes.length,'RESOURCE_IDS');
 const same=(actual,expected)=>Array.isArray(actual)&&actual.length===expected.length&&actual.every(id=>expected.includes(id));
 requireMZ(same(inventory.containers?.map(c=>c.Id),ids)&&same(inventory.networks?.map(n=>n.Id),networks)&&same(inventory.volumes?.map(v=>v.Name),volumes),'INVENTORY');
 requireMZ(mzServices.every(role=>inventory.containers.filter(c=>c.Name==='/supabase_'+role+'_'+mzProject).length===1),'SERVICE_IDENTITY');
 for(const v of inventory.volumes)requireMZ(v.Driver==='local'&&v.Labels?.['com.supabase.cli.project']===mzProject&&!Object.keys(v.Options??{}).length,'VOLUME_IDENTITY');
 for(const n of inventory.networks)requireMZ(n.Driver==='bridge'&&n.Scope==='local'&&n.Labels?.['com.supabase.cli.project']===mzProject,'NETWORK_IDENTITY');
 let api=false,db=false;const mounted=new Set();
 for(const c of inventory.containers){
  requireMZ(c.Config?.Labels?.['com.supabase.cli.project']===mzProject&&c.Config?.Labels?.['com.supabase.cli.workdir']===mzRoot&&receipt.containers.some(r=>r.id===c.Id&&r.image===c.Image),'LABEL_OR_IMAGE');
  requireMZ(Number.isFinite(Date.parse(c.Created))&&Date.parse(c.Created)<=Date.now()&&c.State?.Running===true&&!c.State.Paused,'CONTAINER_STATE');
  requireMZ(!c.HostConfig?.Privileged&&!['host','container'].some(p=>String(c.HostConfig?.NetworkMode).startsWith(p))&&!c.HostConfig?.PidMode&&!(c.HostConfig?.VolumesFrom?.length)&&!(c.HostConfig?.CapAdd?.length)&&!(c.HostConfig?.Devices?.length)&&!c.HostConfig?.PublishAllPorts,'HOST_ACCESS');
  const binds=c.HostConfig?.Binds??[];
  requireMZ(Array.isArray(binds),'HOST_ACCESS');
  const requests=c.HostConfig?.Mounts??[];
  requireMZ(Array.isArray(requests),'HOST_ACCESS');
  if(mzVolumes.some(name=>c.Name==='/'+name)){
   // Reconcile both Docker request representations with the effective owned
   // volume. Never admit a bind path, mixed representations or extra options.
   const destination=new Map([[`/supabase_db_${mzProject}`,'/var/lib/postgresql/data'],[`/supabase_storage_${mzProject}`,'/mnt']]).get(c.Name);
   const name=c.Name.slice(1),mount=c.Mounts?.[0],volume=inventory.volumes.find(v=>v.Name===name),request=requests[0];
   const named=binds.length===1&&[`${name}:${destination}`,`${name}:${destination}:rw`].includes(binds[0])&&!requests.length;
   const structured=!binds.length&&requests.length===1&&request.Type==='volume'&&request.Source===name&&request.Target===destination&&
    (request.ReadOnly===undefined||request.ReadOnly===false)&&Object.keys(request).every(k=>['Type','Source','Target','ReadOnly'].includes(k));
   requireMZ(destination&&(named||structured)&&volumes.includes(name)&&
    c.Mounts?.length===1&&mount.Type==='volume'&&mount.Name===name&&mount.Destination===destination&&mount.Driver==='local'&&mount.RW===true&&
    volume?.Driver==='local'&&volume.Labels?.['com.supabase.cli.project']===mzProject,'HOST_ACCESS');
  }
  else requireMZ(!binds.length&&!requests.length&&!(c.Mounts??[]).length,'HOST_ACCESS');
  requireMZ(same(Object.values(c.NetworkSettings?.Networks??{}).map(n=>n.NetworkID),networks),'NETWORK_MEMBERSHIP');
  for(const m of c.Mounts??[]){requireMZ(m.Type==='volume'&&volumes.includes(m.Name)&&mzVolumes.includes(m.Name),'FOREIGN_MOUNT');mounted.add(m.Name);}
  const role=c.Name.slice('/supabase_'.length,-('_'+mzProject).length);
  const allowed=new Map(role==='db'?[['5432/tcp','59952']]:role==='kong'?[['8000/tcp','59951']]:role==='inbucket'?[['8025/tcp','59954'],['1025/tcp','59955'],['1110/tcp','59956']]:[]);
  const pairs=ports=>Object.entries(ports??{}).flatMap(([target,bindings])=>(bindings??[]).map(b=>({...b,target}))).sort((a,b)=>JSON.stringify(canonical(a)).localeCompare(JSON.stringify(canonical(b))));
  const effective=pairs(c.NetworkSettings?.Ports),requested=pairs(c.HostConfig?.PortBindings);
  requireMZ(effective.length===allowed.size&&new Set(effective.map(b=>b.target)).size===allowed.size,'BINDING');
  for(const b of effective)requireMZ(b.HostIp==='127.0.0.1'&&allowed.get(b.target)===b.HostPort,'BINDING');
  for(const b of requested)requireMZ(b.HostIp==='127.0.0.1'&&allowed.get(b.target)===b.HostPort,'REQUESTED_BINDING');
  requireMZ(fingerprint(effective)===fingerprint(requested),'REQUESTED_BINDING');
  for(const b of effective){const target=b.target;
   if(b.HostPort==='59951'&&target==='8000/tcp')api=true;
   if(b.HostPort==='59952'&&target==='5432/tcp')db=true;
  }
 }
 requireMZ(api&&db&&same([...mounted],volumes),'SERVICE_BINDINGS');
 for(const n of inventory.networks)requireMZ(Object.keys(n.Containers??{}).every(id=>ids.includes(id)),'NETWORK_AGE_OR_FOREIGN_CONTAINER');
 requireMZ(receipt.inventorySha256===megazordInventoryIdentity(inventory),'OBSERVATION_IDENTITY');
}

export function createMegazordReceipt({status,inventory,source,engineId}){
 const receipt={version:2,projectId:mzProject,root:mzRoot,basis:'live-observation',capturedAt:new Date().toISOString(),fixturesAuthorized:true,schemaVerification:'NOT_RUN',source,engineId,
  containers:inventory.containers.map(c=>({id:c.Id,image:c.Image})),volumes:inventory.volumes.map(v=>v.Name),networks:inventory.networks.map(n=>n.Id),inventorySha256:megazordInventoryIdentity(inventory)};
 validateMegazordRuntime({status,inventory,receipt,source,engineId});
 return receipt;
}

export async function requireFreeApplicationPort(factory=createServer){
 const server=factory();await new Promise((ok,no)=>server.once('error',no).listen(3215,'127.0.0.1',ok));
 await new Promise((ok,no)=>server.close(error=>error?no(error):ok()));
}

export function createSanitizedServerLog(secrets,write){
 const decoder=new StringDecoder('utf8');let line='',omitted=false;
 const emit=()=>{
  if(omitted)write('[LINHA_OMITIDA]\n');
  else{let safe=line;for(const secret of secrets)if(secret)safe=safe.replaceAll(secret,'[SEGREDO_OMITIDO]');write(safe.replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,'[JWT_OMITIDO]').replace(/token_hash=[^\s&"<>]+/g,'token_hash=[OMITIDO]')+'\n');}
  line='';omitted=false;
 };
 const consume=text=>{for(const part of text.split(/(?<=\n)/)){const complete=part.endsWith('\n');if(!omitted){line+=complete?part.slice(0,-1):part;if(Buffer.byteLength(line)>65536){line='';omitted=true;}}if(complete)emit();}};
 return {push:data=>consume(decoder.write(data)),end:()=>{consume(decoder.end());if(line||omitted)emit();}};
}

function megazordContext(){
 const root=process.cwd(),sourceRoot=fileURLToPath(new URL('../',import.meta.url)).replace(/\/$/,'');
 requireMZ(root===mzRoot&&sourceRoot===mzRoot,'ROOT');
 const env=process.env;
 const config=pinnedFile(root,'supabase/config.toml').toString('utf8');
 validateMegazordEnvironment({root,realRoot:realpathSync(root),sourceRoot,realSourceRoot:realpathSync(sourceRoot),env,config,envFiles:['.env','.env.local','.env.development','.env.development.local','.env.test','.env.test.local'].filter(f=>existsSync(f)),deploymentLink:existsSync('.vercel')});
 const cliEnv={...Object.fromEntries(['HOME','PATH','TMPDIR'].filter(k=>env[k]).map(k=>[k,env[k]])),SUPABASE_TELEMETRY_DISABLED:'1',SUPABASE_EXPERIMENTAL_STACK:'0',DOCKER_CONTEXT:'desktop-linux'};
 const read=(bin,args)=>execFileSync(bin,args,{env:cliEnv,encoding:'utf8',stdio:['ignore','pipe','pipe']});
 return {root,env,read,path:resolve(root,env.MZ_RUNTIME_RECEIPT)};
}

function observeMegazord({root,env,read}){
 requireMZ(read('docker',['context','inspect','desktop-linux','--format','{{.Endpoints.docker.Host}}']).trim()==='unix://'+env.HOME+'/.docker/run/docker.sock','DOCKER_ENDPOINT');
 const engineId=read('docker',['--context','desktop-linux','info','--format','{{.ID}}']).trim();
 const ids=read('docker',['--context','desktop-linux','ps','--all','--quiet','--no-trunc','--filter','label=com.supabase.cli.project='+mzProject]).trim().split(/\s+/).filter(Boolean);
 requireMZ(ids.length===6&&new Set(ids).size===6&&ids.every(id=>/^[a-f0-9]{64}$/.test(id)),'PROJECT_INVENTORY');
 const containers=JSON.parse(read('docker',['--context','desktop-linux','inspect',...ids]));
 const networks=[...new Set(containers.flatMap(c=>Object.values(c.NetworkSettings?.Networks??{}).map(n=>n.NetworkID)))];
 requireMZ(networks.length===1&&networks.every(id=>/^[a-f0-9]{64}$/.test(id)),'NETWORK_MEMBERSHIP');
 for(const name of mzVolumes){
  const consumers=read('docker',['--context','desktop-linux','ps','--all','--quiet','--no-trunc','--filter','volume='+name]).trim().split(/\s+/).filter(Boolean);
  const expected=containers.find(c=>c.Name==='/'+name)?.Id;
  requireMZ(consumers.length===1&&consumers[0]===expected,'VOLUME_CONSUMER');
 }
 const inventory={containers,volumes:JSON.parse(read('docker',['--context','desktop-linux','volume','inspect',...mzVolumes])),networks:JSON.parse(read('docker',['--context','desktop-linux','network','inspect',...networks]))};
 const source=megazordSource(root,read);
 const status=JSON.parse(read('./node_modules/.bin/supabase',['status','--workdir',root,'--output','json']));
 return {status,inventory,source,engineId};
}

function privateRuntimeDirectory(path){
 const parent=dirname(path),stat=lstatSync(parent);
 requireMZ(realpathSync(parent)===parent&&!stat.isSymbolicLink()&&stat.isDirectory()&&stat.uid===process.getuid()&&(stat.mode&0o777)===0o700,'PRIVATE_DIRECTORY');
}

export function assertMegazordReady(){
 try{
  const context=megazordContext(),{path}=context;
  requireMZ(existsSync(path),'RUNTIME_MISSING');
  privateRuntimeDirectory(path);
  const stat=lstatSync(path);
  requireMZ(!stat.isSymbolicLink()&&stat.isFile()&&(stat.mode&0o777)===0o600&&stat.uid===process.getuid()&&realpathSync(path)===path,'PRIVATE_RECEIPT');
  const receipt=JSON.parse(readFileSync(path,'utf8')),observed=observeMegazord(context);
  validateMegazordRuntime({...observed,receipt});
  return {...observed,receipt};
 }catch(error){throw Error(/^MZ_[A-Z_]+$/.test(error?.message??'')?error.message:'MZ_RUNTIME_UNAVAILABLE');}
}

// Explicit, separate CLI action; never called by server startup or import.
// Observes the existing project only. No start/stop/create/download/SQL command.
export function captureMegazordRuntime(){
 const context=megazordContext(),{path}=context;
 requireMZ(!existsSync(path),'RUNTIME_ALREADY_EXISTS');
 const observed=observeMegazord(context),receipt=createMegazordReceipt(observed);
 // Catch drift during capture before creating any local output.
 validateMegazordRuntime({...observeMegazord(context),receipt});
 const parent=dirname(path);
 requireMZ(realpathSync(dirname(parent))===dirname(parent),'PRIVATE_DIRECTORY');
 if(!existsSync(parent))mkdirSync(parent,{mode:0o700});
 privateRuntimeDirectory(path);
 const fd=openSync(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
 try{writeFileSync(fd,JSON.stringify(receipt,null,2)+'\n');}finally{closeSync(fd);}
 return {state:'RUNTIME_OBSERVED_NOT_HOMOLOGATED',path,source:receipt.source};
}

// Preparation only: the caller supplies a separately verified scoped adapter.
// There is no Docker transport or start operation here, and no CLI entrypoint.
// Follow the upstream pre-start order, but recover every failure category and
// never inherit its archive-error `rm -v` cleanup for preserved volumes.
export async function prepareMegazordReplacements({originals,specs,io}){
 const ids=originals?.map(o=>o.id);
 requireMZ(Array.isArray(originals)&&originals.length===6&&new Set(ids).size===6&&
  originals.every(o=>mzServices.includes(o.role)&&/^[a-f0-9]{64}$/.test(o.id)&&o.state==='exited')&&
  new Set(originals.map(o=>o.role)).size===6&&Array.isArray(specs)&&specs.length===6&&
  new Set(specs.map(s=>s.role)).size===6&&specs.every(s=>originals.some(o=>o.role===s.role&&o.id===s.originalId)&&Array.isArray(s.secretFiles)&&Array.isArray(s.preStartArchives)),'PREPARATION_SCOPE');
 const methods=['verifyRollbackReadiness','verifyOriginals','reconcileCreated','createStopped','verifyStopped','copySecretFiles','copyPreStartArchive','beforeStart','verifyPrepared','removeCreatedPreservingVolumes'];
 requireMZ(io&&methods.every(name=>typeof io[name]==='function'),'PREPARATION_SCOPE');
 let ready=false;try{ready=await io.verifyRollbackReadiness({originals,specs});}catch{ /* Redact transport errors. */ }
 requireMZ(ready===true,'ROLLBACK_NOT_READY');
 const created=[];
 const ownedId=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id)&&!ids.includes(id);
 try{
  requireMZ(await io.verifyOriginals(originals)===true,'PREPARATION_ORIGINALS');
  for(const spec of specs){
   const result=await io.createStopped(spec);
   requireMZ(ownedId(result?.id)&&!created.includes(result.id),'PREPARATION_ID');
   created.push(result.id);
   requireMZ(await io.verifyStopped(result.id)===true,'PREPARATION_STOPPED');
   requireMZ(await io.copySecretFiles(result.id,spec.secretFiles)===true,'PREPARATION_SECRETS');
   for(const archive of spec.preStartArchives)requireMZ(await io.copyPreStartArchive(result.id,archive)===true,'PREPARATION_ARCHIVE');
   requireMZ(await io.beforeStart(result.id,spec)===true,'PREPARATION_BEFORE_START');
   requireMZ(await io.verifyPrepared(result.id,spec)===true,'PREPARATION_ARTIFACTS');
  }
  requireMZ(await io.verifyOriginals(originals)===true,'PREPARATION_ORIGINALS');
  return {state:'PREPARED_STOPPED_NOT_HOMOLOGATED',ids:created};
 }catch{
  let recovered=true;
  try{
   const found=await io.reconcileCreated();
   requireMZ(Array.isArray(found)&&found.every(ownedId),'PREPARATION_ID');
   for(const id of found)if(!created.includes(id))created.push(id);
  }catch{recovered=false;}
  for(const id of [...created].reverse()){
   try{requireMZ(await io.verifyStopped(id)===true,'PREPARATION_STOPPED');requireMZ(await io.removeCreatedPreservingVolumes(id)===true,'PREPARATION_REMOVE');}catch{recovered=false;}
  }
  try{requireMZ(await io.verifyOriginals(originals)===true,'PREPARATION_ORIGINALS');}catch{recovered=false;}
  throw Error(recovered?'MZ_PREPARATION_FAILED':'MZ_ROLLBACK_FAILED');
 }
}

export async function runE2EServer(){
const root=process.cwd();
const megazord=root===mzRoot||process.env.DIGITAP_LOCAL_PROFILE==='megazord'||process.env.NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE==='megazord'||Boolean(process.env.MZ_RUNTIME_RECEIPT);
let mz;
const live=process.env.DIGITAP_G4_03B_GATEWAY_REAL==='1';
const mock=process.env.DIGITAP_G4_03B_GATEWAY_MOCK==='1';
const g4=live||mock;
if(live&&mock)throw new Error('Escolha somente um transporte G4-03B.');
const g4Root='/Users/alexandrechagasleaocryptoboy/projects/digitap-ia-core-recuperacao-20261124';
const out=process.env.A_PRACA_EVIDENCE_DIR??'operations/evidence/incremento-2c';
let childEnv=process.env;
if(megazord){
  mz=assertMegazordReady();
  childEnv={...Object.fromEntries(['HOME','PATH','TMPDIR'].filter(k=>process.env[k]).map(k=>[k,process.env[k]])),NODE_ENV:'development',SUPABASE_TELEMETRY_DISABLED:'1',DIGITAP_LOCAL_PROFILE:'megazord',NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE:'megazord',SUPABASE_PRIVATE_EVIDENCE_BUCKET:'digitap-portfolio-media'};
}else if(g4){
  if(root!==g4Root||realpathSync(fileURLToPath(new URL('../',import.meta.url)))!==g4Root)throw new Error('Raiz G4-03B não autorizada.');
  const required={
    [live?'DIGITAP_G4_03B_GATEWAY_REAL':'DIGITAP_G4_03B_GATEWAY_MOCK']:'1',A_PRACA_ALLOW_FIXTURE_CLEANUP:'1',
    AI_GATEWAY_API_KEY:live?process.env.AI_GATEWAY_API_KEY:'g4-03b-synthetic-only',AI_GATEWAY_MODEL:'moonshotai/kimi-k2.6',
    G4_03B_CONTEXT_MARKER:'G4-03B-PRIVATE-SYNTHETIC-20261123-01',
    APP_ORIGIN:'http://127.0.0.1:3215',NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:56151',
  };
  if(!required.AI_GATEWAY_API_KEY||Object.entries(required).some(([name,value])=>process.env[name]!==value)||
    !/^operations\/evidence\/g4-03b-recovery-[a-zA-Z0-9-]+$/.test(out)||
    process.env.NODE_ENV==='production')throw new Error('Configuração do harness G4-03B incompleta ou inválida.');
  if(['.env.development.local','.env.development','.env'].some(path=>existsSync(path)))throw new Error('O modo G4-03B recusa arquivos env adicionais.');
  const credentialFile=live?'.env.cons-03d.local':'.env.local';
  if(live||existsSync(credentialFile)){
    const file=lstatSync(credentialFile);
    const vars=parseEnv(readFileSync(credentialFile,'utf8'));
    if(!file.isFile()||(file.mode&0o777)!==0o600||Object.keys(vars).length!==1||
      !vars.AI_GATEWAY_API_KEY||(live&&vars.AI_GATEWAY_API_KEY!==required.AI_GATEWAY_API_KEY))throw new Error('Arquivo de credencial G4 fora do contrato.');
  }
  const baseEnv=Object.fromEntries(['HOME','PATH','TMPDIR'].filter(name=>process.env[name]).map(name=>[name,process.env[name]]));
  const preload=pathToFileURL(realpathSync('tests/e2e/helpers/g4-03b-gateway-preload.mjs')).href;
  childEnv={...baseEnv,...required,A_PRACA_EVIDENCE_DIR:out,NODE_ENV:'development',SUPABASE_TELEMETRY_DISABLED:'1',NODE_OPTIONS:`--import=${preload}`};
  if(live||process.env.AI_BETA_AUTH_USER_ID){
    const fixtureId=process.env.AI_BETA_AUTH_USER_ID;
    if(!fixtureId||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(fixtureId))throw new Error('UUID sintético QA inválido.');
    childEnv.AI_BETA_AUTH_USER_ID=fixtureId;
  }
  const fixtureBucket=process.env.SUPABASE_PRIVATE_EVIDENCE_BUCKET;
  if(fixtureBucket!==undefined){
    if(!/^oss01d-private-[a-z0-9-]+$/.test(fixtureBucket))throw new Error('Bucket fora do escopo sintético.');
    childEnv.SUPABASE_PRIVATE_EVIDENCE_BUCKET=fixtureBucket;
  }
}else if(root==='/Users/alexandrechagasleaocryptoboy/projects/digitap-dev'){
  const sourceRoot=fileURLToPath(new URL('../',import.meta.url)).replace(/\/$/,'');
  const preload=root+'/tests/e2e/helpers/gateway-preload.mjs';
  if(realpathSync(root)!==root||sourceRoot!==root||realpathSync(sourceRoot)!==root||
    process.env.NODE_ENV==='production'||process.env.VERCEL||process.env.VERCEL_ENV||process.env.VERCEL_PROJECT_ID||
    process.env.DIGITAP_E1_GATEWAY_MOCK!=='1'||process.env.A_PRACA_ALLOW_FIXTURE_CLEANUP!=='1'||
    process.env.AI_GATEWAY_API_KEY!=='e1-synthetic-only'||process.env.NODE_OPTIONS!=='--import='+preload||
    (process.env.APP_ORIGIN&&process.env.APP_ORIGIN!=='http://127.0.0.1:3215')||
    (process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_URL!=='http://127.0.0.1:57651')||
    ['.env','.env.local','.env.development','.env.development.local'].some(path=>existsSync(path)))
    throw new Error('Worktree local ou ambiente não autorizado.');
  // Keep only the existing local mock transport and minimum process environment.
  childEnv={...Object.fromEntries(['HOME','PATH','TMPDIR'].filter(name=>process.env[name]).map(name=>[name,process.env[name]])),
    NODE_ENV:'development',NODE_OPTIONS:'--import='+preload,SUPABASE_TELEMETRY_DISABLED:'1',
    DIGITAP_E1_GATEWAY_MOCK:'1',A_PRACA_ALLOW_FIXTURE_CLEANUP:'1',AI_GATEWAY_API_KEY:'e1-synthetic-only',A_PRACA_EVIDENCE_DIR:out};
}else if(!['/Users/alexandrechagasleaocryptoboy/projects/a-praca-v1-5','/private/tmp/digitap-recovery-prod-db-01'].includes(root)){
  throw new Error('Diretório não autorizado.');
}
const cliEnv=g4?{HOME:childEnv.HOME,PATH:childEnv.PATH,TMPDIR:childEnv.TMPDIR,SUPABASE_TELEMETRY_DISABLED:'1'}:process.env;
const local=mz?.status??JSON.parse(execFileSync('./node_modules/.bin/supabase',['status','--workdir',root,'--output','json'],{env:cliEnv,encoding:'utf8',stdio:['ignore','pipe','pipe']}));
const canonicalDev=root==='/Users/alexandrechagasleaocryptoboy/projects/digitap-dev';
if(local.API_URL!==(megazord?'http://127.0.0.1:59951':canonicalDev?'http://127.0.0.1:57651':'http://127.0.0.1:56151')||!local.SECRET_KEY?.startsWith('sb_secret_')||!local.PUBLISHABLE_KEY?.startsWith('sb_publishable_'))throw new Error('Stack local incompatível.');
const dbUrl=new URL(local.DB_URL);
if(dbUrl.hostname!=='127.0.0.1'||dbUrl.port!==(megazord?'59952':canonicalDev?'57652':'56152')||((megazord||g4||root==='/Users/alexandrechagasleaocryptoboy/projects/digitap-dev')&&dbUrl.pathname!=='/postgres'))throw new Error('Banco fora do escopo.');
// Refuse to reuse or stop an existing process, even on the approved port.
await requireFreeApplicationPort();
if(!/^operations\/evidence\/[a-zA-Z0-9-]+$/.test(out))throw new Error('Diretório inválido.');
mkdirSync(out,{recursive:!g4});
const secrets=[local.SECRET_KEY,local.PUBLISHABLE_KEY,local.SERVICE_ROLE_KEY,local.ANON_KEY,local.JWT_SECRET,local.DB_URL,childEnv.AI_GATEWAY_API_KEY].filter(Boolean);
if(megazord)secrets.push(decodeURIComponent(dbUrl.password));
const child=spawn('./node_modules/.bin/next',['dev','--hostname','127.0.0.1','--port','3215'],{cwd:root,env:{...childEnv,NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_SUPABASE_URL:local.API_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:local.PUBLISHABLE_KEY,SUPABASE_SECRET_KEY:local.SECRET_KEY,SUPABASE_DB_URL:local.DB_URL,APP_ORIGIN:'http://127.0.0.1:3215'},stdio:['ignore','pipe','pipe']});
const logs=[child.stdout,child.stderr].map(stream=>{const log=createSanitizedServerLog(secrets,s=>appendFileSync(out+'/server.log',s));stream.on('data',log.push);stream.on('end',log.end);return log;});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
child.on('error',()=>{console.error('E2E_CHILD_UNAVAILABLE');process.exitCode=1;});
child.on('close',code=>{for(const log of logs)log.end();console.log('Next local encerrado.');process.exitCode=code??1;});
console.log('Next local iniciado em 127.0.0.1:3215; credenciais somente no ambiente do processo.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 (process.argv.length===3&&process.argv[2]==='--capture-runtime'
  ?Promise.resolve().then(()=>console.log(JSON.stringify(captureMegazordRuntime())))
  :process.argv.length===2?runE2EServer():Promise.reject(Error('MZ_COMMAND'))).catch(error=>{console.error(/^MZ_[A-Z_]+$/.test(error?.message??'')?error.message:'E2E_SERVER_BLOCKED');process.exitCode=1;});
}
