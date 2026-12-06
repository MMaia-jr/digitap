import {afterEach,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {megazordInventoryIdentity} from '../../scripts/e2e-server.mjs';
afterEach(()=>{vi.unstubAllEnvs();vi.restoreAllMocks();captureFiles.enabled=false;captureFiles.exists=false;captureFiles.parent=false;captureFiles.bytes='';captureFiles.writes=0;schemaFiles.extra=false;});
// Importing the supervisor must never contact Docker or start Next.
vi.mock('node:child_process',()=>({execFileSync:vi.fn(()=>{throw Error('UNEXPECTED_CHILD');}),spawn:vi.fn(()=>{throw Error('UNEXPECTED_SPAWN');})}));
const schemaFiles=vi.hoisted(()=>({extra:false}));
const captureFiles=vi.hoisted(()=>({enabled:false,exists:false,parent:false,bytes:'',writes:0}));
// Only the receipt output is virtualized. Source, manifest and template pins are
// read from real files; every attempted unrelated write fails the test.
vi.mock('node:fs',async importOriginal=>{
 const fs=await importOriginal<typeof import('node:fs')>();
 const dir='/Users/alexandrechagasleaocryptoboy/projects/digitap-megazord-01-20261205/operations/evidence/mz-prod-01-test';
 const file=dir+'/runtime.json';
 return {...fs,
  // Runtime policy unit fixtures model the versioned migration set. Local,
  // unversioned product migrations are intentionally not adopted by this commit.
  // A separate negative case injects an extra file and must fail closed.
  readdirSync:(...args:Parameters<typeof fs.readdirSync>)=>String(args[0])==='/Users/alexandrechagasleaocryptoboy/projects/digitap-megazord-01-20261205/supabase/migrations'
   ?[...JSON.parse(fs.readFileSync('supabase/homologation-manifest.json','utf8')).migrations.map((m:{path:string})=>m.path.split('/').pop()),...(schemaFiles.extra?['20990101000000_unapproved.sql']:[])]
   :fs.readdirSync(...args),
  existsSync:(p:Parameters<typeof fs.existsSync>[0])=>captureFiles.enabled&&(String(p)===dir||String(p)===file)?String(p)===dir?captureFiles.parent:captureFiles.exists:fs.existsSync(p),
  realpathSync:(p:Parameters<typeof fs.realpathSync>[0])=>captureFiles.enabled&&[dir,file].includes(String(p))?String(p):fs.realpathSync(p),
  lstatSync:(p:Parameters<typeof fs.lstatSync>[0])=>captureFiles.enabled&&[dir,file].includes(String(p))?{uid:process.getuid?.(),mode:String(p)===dir?0o700:0o600,isSymbolicLink:()=>false,isFile:()=>String(p)===file,isDirectory:()=>String(p)===dir}:fs.lstatSync(p),
  readFileSync:(...args:Parameters<typeof fs.readFileSync>)=>captureFiles.enabled&&String(args[0])===file?captureFiles.bytes:fs.readFileSync(...args),
  mkdirSync:(p:string,options:{mode:number})=>{expect(captureFiles.enabled&&p===dir).toBe(true);expect(options).toEqual({mode:0o700});captureFiles.parent=true;},
  openSync:(p:string,flags:number,mode:number)=>{expect(captureFiles.enabled&&p===file&&!captureFiles.exists).toBe(true);expect(flags&fs.constants.O_EXCL).toBeTruthy();expect(flags&fs.constants.O_NOFOLLOW).toBeTruthy();expect(mode).toBe(0o600);captureFiles.exists=true;return 98765;},
  writeFileSync:(fd:number,body:string)=>{expect(captureFiles.enabled&&fd===98765).toBe(true);captureFiles.bytes=body;captureFiles.writes++;},
  closeSync:(fd:number)=>{expect(fd).toBe(98765);},
 };
});
const root='/Users/alexandrechagasleaocryptoboy/projects/digitap-megazord-01-20261205';
const project='mz-homolog-20261205-01';
const load=()=>import('../../scripts/e2e-server.mjs');
function environment(){return {root,realRoot:root,sourceRoot:root,realSourceRoot:root,envFiles:[],deploymentLink:false,config:`project_id = "${project}"\n`,env:{DIGITAP_LOCAL_PROFILE:'megazord',NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE:'megazord',APP_ORIGIN:'http://127.0.0.1:3215',NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:59951',A_PRACA_ALLOW_FIXTURE_CLEANUP:'1',A_PRACA_EVIDENCE_DIR:'operations/evidence/mz-prod-01-test',MZ_RUNTIME_RECEIPT:'operations/evidence/mz-prod-01-test/runtime.json'}};}
const dbId='a'.repeat(64),apiId='b'.repeat(64),netId='c'.repeat(64),image='sha256:'+'d'.repeat(64);
function runtime(){
 const source={head:'2'.repeat(40),sha256:'3'.repeat(64)};
 const ids=[dbId,apiId,'e'.repeat(64),'f'.repeat(64),'1'.repeat(64),'2'.repeat(64)];
 const roles=['db','kong','storage','auth','rest','inbucket'];
 const containers=roles.map((role,i)=>{
  const name=`supabase_${role}_${project}`,destination=role==='db'?'/var/lib/postgresql/data':'/mnt';
  const volumes=['db','storage'].includes(role);
  const port=role==='db'?'59952':role==='kong'?'59951':role==='inbucket'?'59954':'';
  const target=role==='db'?'5432/tcp':role==='kong'?'8000/tcp':'8025/tcp';
  const ports:Record<string,{HostIp:string;HostPort:string}[]>=role==='inbucket'?{'8025/tcp':[{HostIp:'127.0.0.1',HostPort:'59954'}],'1025/tcp':[{HostIp:'127.0.0.1',HostPort:'59955'}],'1110/tcp':[{HostIp:'127.0.0.1',HostPort:'59956'}]}:port?{[target]:[{HostIp:'127.0.0.1',HostPort:port}]}:{};
  return {Id:ids[i],Name:'/'+name,Image:image,Created:'2026-12-05T10:01:00Z',Config:{Labels:{'com.supabase.cli.project':project,'com.supabase.cli.workdir':root}},State:{Running:true,Paused:false,StartedAt:'2026-12-06T10:00:00Z'},HostConfig:{Privileged:false,NetworkMode:'bridge',PidMode:'',Binds:volumes?[`${name}:${destination}`]:[],VolumesFrom:[] as string[],PortBindings:structuredClone(ports)},Mounts:volumes?[{Type:'volume',Name:name,Destination:destination,Source:'',Driver:'local',RW:true}]:[],NetworkSettings:{Networks:{mz:{NetworkID:netId}},Ports:ports}};
 });
 const volumes=['db','storage'].map(role=>`supabase_${role}_${project}`);
 const inventory={containers,volumes:volumes.map(Name=>({Name,Driver:'local',Options:null,Labels:{'com.supabase.cli.project':project},CreatedAt:'2026-12-05T10:01:00Z'})),networks:[{Id:netId,Name:'mz-prod-01-loopback',Driver:'bridge',Scope:'local',Labels:{'com.supabase.cli.project':project},Created:'2026-12-05T10:01:00Z',Containers:Object.fromEntries(ids.map(id=>[id,{}]))}]};
 const receipt={inventorySha256:megazordInventoryIdentity(inventory),version:2,projectId:project,root,basis:'live-observation',capturedAt:new Date().toISOString(),source,engineId:'local-test-engine',fixturesAuthorized:true,containers:containers.map(c=>({id:c.Id,image:c.Image})),volumes,networks:[netId]};
 return {source,engineId:'local-test-engine',status:{API_URL:'http://127.0.0.1:59951',DB_URL:'postgresql://postgres:synthetic@127.0.0.1:59952/postgres',SECRET_KEY:'sb_secret_synthetic_value',PUBLISHABLE_KEY:'sb_publishable_synthetic_value'},receipt,inventory};
}
it('supervisor import is inert; exact Megazord context is admitted',async()=>{
 const {validateMegazordEnvironment}=await load();expect(()=>validateMegazordEnvironment(environment())).not.toThrow();
});
it.each(['root','realRoot','sourceRoot','realSourceRoot'] as const)('rejects wrong/symlink %s',async(key)=>{const x=environment();x[key]+='-foreign';const {validateMegazordEnvironment}=await load();expect(()=>validateMegazordEnvironment(x)).toThrow();});
it.each(['DIGITAP_LOCAL_PROFILE','NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE','APP_ORIGIN','NEXT_PUBLIC_SUPABASE_URL','A_PRACA_ALLOW_FIXTURE_CLEANUP','MZ_RUNTIME_RECEIPT'])('rejects absent/divergent %s',async(key)=>{
 const {validateMegazordEnvironment}=await load();const x=environment();Object.assign(x.env,{[key]:''});expect(()=>validateMegazordEnvironment(x)).toThrow();
});
it.each(['VERCEL','VERCEL_ENV','VERCEL_PROJECT_ID','NODE_OPTIONS','AI_GATEWAY_API_KEY','SUPABASE_DB_URL','SUPABASE_SECRET_KEY'])('rejects inherited deployment/credentials %s',async(key)=>{const {validateMegazordEnvironment}=await load();const x=environment();Object.assign(x.env,{[key]:'forbidden'});expect(()=>validateMegazordEnvironment(x)).toThrow();});
it('rejects production, env files, deployment link and wrong project',async()=>{const {validateMegazordEnvironment}=await load();for(const x of [{...environment(),env:{...environment().env,NODE_ENV:'production'}},{...environment(),envFiles:['.env.local']},{...environment(),deploymentLink:true},{...environment(),config:'project_id = "digitap-dev"'}])expect(()=>validateMegazordEnvironment(x)).toThrow();});
it('admits independently observed owned resources and exact local credentials',async()=>{const {validateMegazordRuntime}=await load();expect(()=>validateMegazordRuntime(runtime())).not.toThrow();});
// Match the official CLI's -v named-volume representation, without contacting Docker.
function namedVolumeRuntime(){return runtime();}
it('admits receipt-owned DB/Storage named volumes in the official CLI representation',async()=>{
 const {validateMegazordRuntime}=await load();expect(()=>validateMegazordRuntime(namedVolumeRuntime())).not.toThrow();
});
it.each(['foreignVolume','hostPath','typeBind','destination','extraBind','duplicateBind','extraMount','wrongRole','options','volumeLabel','driver','rwMismatch','volumesFrom'])(
 'rejects an unproven named-volume mapping: %s',async(kind)=>{
  const {validateMegazordRuntime}=await load(),x=namedVolumeRuntime(),db=x.inventory.containers[0];
  if(kind==='foreignVolume')db.HostConfig.Binds[0]='supabase_db_digitap-dev:/var/lib/postgresql/data';
  if(kind==='hostPath')db.HostConfig.Binds[0]='/private/tmp/database:/var/lib/postgresql/data';
  if(kind==='typeBind')db.Mounts[0].Type='bind';
  if(kind==='destination')db.Mounts[0].Destination='/elsewhere';
  if(kind==='extraBind')db.HostConfig.Binds.push('unowned:/extra');
  if(kind==='duplicateBind')db.HostConfig.Binds.push(db.HostConfig.Binds[0]);
  if(kind==='extraMount')Object.assign(db,{Mounts:[...db.Mounts,{...db.Mounts[0],Destination:'/extra'}]});
  if(kind==='wrongRole')db.Name=`/supabase_kong_${project}`;
  if(kind==='options')db.HostConfig.Binds[0]+=':rw,z';
  if(kind==='volumeLabel')x.inventory.volumes[0].Labels['com.supabase.cli.project']='digitap-dev';
  if(kind==='driver')x.inventory.volumes[0].Driver='foreign-plugin';
  if(kind==='rwMismatch')db.Mounts[0].RW=false;
  if(kind==='volumesFrom')db.HostConfig.VolumesFrom.push('foreign-container');
  expect(()=>validateMegazordRuntime(x)).toThrow();
 });
it('keeps official Kong rw,z template host mounts forbidden',async()=>{
 const {validateMegazordRuntime}=await load(),x=namedVolumeRuntime(),kong=x.inventory.containers[1];
 kong.HostConfig.Binds=[`${root}/supabase/templates/confirmation.html:/home/kong/templates/email/confirmation.html:rw,z`];
 kong.Mounts=[{Type:'bind',Name:'',Source:root+'/supabase/templates/confirmation.html',Destination:'/home/kong/templates/email/confirmation.html',Driver:'',RW:true}];
 expect(()=>validateMegazordRuntime(x)).toThrow();
});
it.each(['::','::1','0.0.0.0',''])('keeps non-authorized effective publication %s forbidden',async(HostIp)=>{
 const {validateMegazordRuntime}=await load(),x=runtime();x.inventory.containers[0].NetworkSettings.Ports['5432/tcp'][0].HostIp=HostIp;
 expect(()=>validateMegazordRuntime(x)).toThrow('MZ_BINDING');
});
it.each(['http://127.0.0.1:56151','http://127.0.0.1:57651','http://localhost:59951','http://127.0.0.2:59951','https://example.invalid','http://127.0.0.1:59951/path'])('rejects API %s',async(API_URL)=>{const {validateMegazordRuntime}=await load();const x=runtime();x.status.API_URL=API_URL;expect(()=>validateMegazordRuntime(x)).toThrow();});
it.each(['56152','57652','5432'])('rejects DB port %s',async(port)=>{const {validateMegazordRuntime}=await load();const x=runtime();x.status.DB_URL=`postgresql://postgres:synthetic@127.0.0.1:${port}/postgres`;expect(()=>validateMegazordRuntime(x)).toThrow();});
it('rejects alternate DB host/database/user, credentials and query overrides',async()=>{const {validateMegazordRuntime}=await load();for(const DB_URL of ['postgresql://postgres:p@localhost:59952/postgres','postgresql://other:p@127.0.0.1:59952/postgres','postgresql://postgres:p@127.0.0.1:59952/other','postgresql://postgres:p@127.0.0.1:59952/postgres?sslmode=disable']){const x=runtime();x.status.DB_URL=DB_URL;expect(()=>validateMegazordRuntime(x)).toThrow();}const x=runtime();x.status.SECRET_KEY='cloud-key';expect(()=>validateMegazordRuntime(x)).toThrow();});
it.each(['label','id','image','bind','preexistingVolume','hostMount','network','receipt','prior','authorization','stopped'])('rejects unproven ownership/isolation: %s',async(kind)=>{
 const {validateMegazordRuntime}=await load();const x=runtime();
 if(kind==='label')x.inventory.containers[0].Config.Labels['com.supabase.cli.project']='digitap-dev';
 if(kind==='id')x.inventory.containers[0].Id='e'.repeat(64);
 if(kind==='image')x.inventory.containers[0].Image='foreign-image';
 if(kind==='bind')x.inventory.containers[0].NetworkSettings.Ports['5432/tcp'][0].HostIp='0.0.0.0';
 if(kind==='preexistingVolume')x.inventory.volumes[0].CreatedAt='2020-01-01T00:00:00Z';
 if(kind==='hostMount')x.inventory.containers[0].Mounts[0].Type='bind';
 if(kind==='network')Object.assign(x.inventory.networks[0].Containers,{foreign:{}});
 if(kind==='receipt')x.receipt.projectId='digitap-dev';
 if(kind==='prior')x.receipt.version=1;
 if(kind==='authorization')x.receipt.fixturesAuthorized=false;
 if(kind==='stopped')x.inventory.containers[0].State.Running=false;
 expect(()=>validateMegazordRuntime(x)).toThrow();
});
it('busy application port is refused and never reused',async()=>{const {requireFreeApplicationPort}=await load();const close=vi.fn();await expect(requireFreeApplicationPort(vi.fn().mockReturnValue({once(_event:string,fail:(e:Error)=>void){queueMicrotask(()=>fail(Error('EADDRINUSE')));return this;},listen(){return this;},close}))).rejects.toThrow('EADDRINUSE');expect(close).not.toHaveBeenCalled();});

it.each(['DIGITAP_LOCAL_PROFILE','NEXT_PUBLIC_DIGITAP_LOCAL_PROFILE','MZ_RUNTIME_RECEIPT'])('Megazord selector %s cannot fall through a legacy root before CLI access',async(selector)=>{
 const {runE2EServer}=await load();vi.spyOn(process,'cwd').mockReturnValue('/Users/alexandrechagasleaocryptoboy/projects/a-praca-v1-5');
 vi.stubEnv(selector,selector==='MZ_RUNTIME_RECEIPT'?'operations/evidence/mz-prod-01-test/runtime.json':'megazord');
 await expect(runE2EServer()).rejects.toThrow('MZ_ROOT');
});

it('server logs redact known secrets split across chunks and omit oversized lines',async()=>{
 const {createSanitizedServerLog}=await load();const output:string[]=[];const secret='sb_secret_local_private_test';
 const log=createSanitizedServerLog([secret],(s:string)=>output.push(s));
 log.push(Buffer.from('status '+secret.slice(0,12)));log.push(Buffer.from(secret.slice(12)+'\n'));
 log.push(Buffer.from('x'.repeat(70000)+secret));log.end();
 expect(output.join('')).not.toContain(secret);expect(output.join('')).not.toContain(secret.slice(12));
 expect(output.join('')).toContain('[SEGREDO_OMITIDO]');expect(output.join('')).toContain('[LINHA_OMITIDA]');
});

// MZ-HOMOLOG regressions: these exercise actual policy functions; no Docker/DB.
it('rejects an unsafe requested binding even when effective metadata says loopback',async()=>{
 const {validateMegazordRuntime}=await load(),x=runtime();
 Object.assign(x.inventory.containers[0].HostConfig,{PortBindings:{'5432/tcp':[{HostIp:'',HostPort:'59952'}]}});
 expect(()=>validateMegazordRuntime(x)).toThrow('MZ_REQUESTED_BINDING');
});
it('rejects an authorized host port attached to the wrong container target',async()=>{
 const {validateMegazordRuntime}=await load(),x=runtime();
 x.inventory.containers[0].NetworkSettings.Ports['5432/tcp'].push({HostIp:'127.0.0.1',HostPort:'59951'});
 expect(()=>validateMegazordRuntime(x)).toThrow('MZ_BINDING');
});
it('rejects foreign labels even when volume name and receipt agree',async()=>{
 const {validateMegazordRuntime}=await load(),x=runtime();
 Object.assign(x.inventory.volumes[0],{Driver:'local',Labels:{'com.supabase.cli.project':'digitap-dev'}});
 expect(()=>validateMegazordRuntime(x)).toThrow('MZ_VOLUME_IDENTITY');
});
it('rejects missing, legacy and expired receipts before trusting IDs',async()=>{
 const {validateMegazordRuntime}=await load();
 for(const receipt of [undefined,{...runtime().receipt,version:1},{...runtime().receipt,capturedAt:'2020-01-01T00:00:00Z'}]){
  expect(()=>validateMegazordRuntime({...runtime(),receipt})).toThrow(/MZ_(OWNERSHIP_RECEIPT|RECEIPT_FRESHNESS)/);
 }
});
it('rejects a receipt for a different tested source',async()=>{
 const {validateMegazordRuntime}=await load(),x=runtime();
 Object.assign(x.receipt,{source:{head:'f'.repeat(40),sha256:'f'.repeat(64)}});
 expect(()=>validateMegazordRuntime(x)).toThrow('MZ_SOURCE_IDENTITY');
});
it('rejects even canonical read-only Kong template mounts in the default-only project',async()=>{
 const {validateMegazordRuntime}=await load(),x=namedVolumeRuntime(),kong=x.inventory.containers[1];
 const templates=['confirmation','recovery'].map(name=>({Type:'bind',Name:'',Driver:'',Source:root+'/supabase/templates/'+name+'.html',Destination:'/home/kong/templates/email/'+name+'.html',RW:false}));
 Object.assign(kong,{Mounts:templates});
 kong.HostConfig.Binds=templates.map(m=>m.Source+':'+m.Destination+':ro');
 x.receipt.inventorySha256=megazordInventoryIdentity(x.inventory);
 expect(()=>validateMegazordRuntime(x)).toThrow('MZ_HOST_ACCESS');
 for(const mutate of [()=>{templates[0].RW=true;},()=>{templates[0].Source='/private/tmp/foreign.html';}]){
  const saved={...templates[0]};mutate();expect(()=>validateMegazordRuntime(x)).toThrow();Object.assign(templates[0],saved);
 }
});
it('pins only the 25 versioned migrations without applying SQL',async()=>{
 const api=await load();
 const manifest=JSON.parse(readFileSync('supabase/homologation-manifest.json','utf8'));
 expect(manifest.state).toBe('STATIC_ONLY_NOT_APPLIED');expect(manifest.migrations).toHaveLength(25);
 expect(manifest.migrations.at(-1).path).toBe('supabase/migrations/20261202233000_idea_origin_erasure.sql');
 expect(()=>api.validateMegazordMigrations(manifest)).not.toThrow();
 for(const m of [{...manifest,migrations:manifest.migrations.slice(0,24)}, {...manifest,migrations:manifest.migrations.toReversed()}, {...manifest,migrations:manifest.migrations.map((m:{path:string;sha256:string},i:number)=>i===0?{...m,sha256:'0'.repeat(64)}:m)}]){
  expect(()=>api.validateMegazordMigrations(m)).toThrow();
 }
 schemaFiles.extra=true;
 expect(()=>api.validateMegazordMigrations(manifest)).toThrow('MZ_MIGRATION_SET');
});
it('capture refuses invalid observations and never issues a success receipt for stopped services',async()=>{
 const api=await load(),x=namedVolumeRuntime();
 expect(()=>api.createMegazordReceipt({...x,engineId:'local-test-engine'})).not.toThrow();
 x.inventory.containers[0].State.Running=false;
 expect(()=>api.createMegazordReceipt({...x,engineId:'local-test-engine'})).toThrow();
});
it('template pins match actual bytes (not historical mount names)',async()=>{
 const manifest=JSON.parse(readFileSync('supabase/homologation-manifest.json','utf8'));
 for(const item of manifest.templates)expect(createHash('sha256').update(readFileSync(item.path)).digest('hex')).toBe(item.sha256);
});

it('uses defaults without template mount requests or effective mounts',async()=>{
 const api=await load(),x=runtime(),kong=x.inventory.containers[1];
 kong.HostConfig.Binds=[];kong.Mounts=[];
 x.receipt.inventorySha256=megazordInventoryIdentity(x.inventory);
 expect(()=>api.createMegazordReceipt(x)).not.toThrow();
});
it('requires exact service publication pairs with no duplicate listeners',async()=>{
 const api=await load(),x=runtime(),db=x.inventory.containers[0];
 db.NetworkSettings.Ports['5432/tcp'].push({HostIp:'127.0.0.1',HostPort:'59952'});
 db.HostConfig.PortBindings=structuredClone(db.NetworkSettings.Ports);
 expect(()=>api.createMegazordReceipt(x)).toThrow('MZ_BINDING');
});
it('captures no volume mounted by the wrong role even with an updated fingerprint',async()=>{
 const api=await load(),x=runtime(),db=x.inventory.containers[0];
 db.HostConfig.Binds=[];db.Mounts[0].Name=`supabase_storage_${project}`;
 expect(()=>api.createMegazordReceipt(x)).toThrow();
});
it.each(['engine','restarted','volumeCreated','networkLabel','workdir','future','missingSource'])('rejects stale or mismatched runtime evidence: %s',async(kind)=>{
 const api=await load(),x=runtime();
 if(kind==='engine')x.engineId='different-engine';
 if(kind==='restarted')x.inventory.containers[0].State.StartedAt='2026-12-06T11:00:00Z';
 if(kind==='volumeCreated')x.inventory.volumes[0].CreatedAt='2026-12-06T10:01:00Z';
 if(kind==='networkLabel')x.inventory.networks[0].Labels['com.supabase.cli.project']='digitap-dev';
 if(kind==='workdir')x.inventory.containers[0].Config.Labels['com.supabase.cli.workdir']=root+'-foreign';
 if(kind==='future')x.receipt.capturedAt=new Date(Date.now()+60000).toISOString();
 if(kind==='missingSource')Object.assign(x,{source:undefined});
 expect(()=>api.validateMegazordRuntime(x)).toThrow();
});


function captureRuntimeHarness(kind='valid'){
 const x=runtime();captureFiles.enabled=true;
 for(const [key,value] of Object.entries(environment().env))vi.stubEnv(key,value);
 let observations=0;
 vi.mocked(execFileSync).mockImplementation((bin,args)=>{
  const argv=(args??[]) as string[];const cmd=argv.join(' ');
  if(bin==='git')return x.source.head;
  if(bin==='./node_modules/.bin/supabase')return JSON.stringify(x.status);
  if(bin!=='docker')throw Error('UNEXPECTED_COMMAND');
  if(cmd.startsWith('context inspect'))return 'unix://'+process.env.HOME+'/.docker/run/docker.sock';
  if(cmd.includes('info --format')){observations++;return kind==='drift'&&observations>1?'other-engine':x.engineId;}
  if(cmd.includes('ps --all')&&cmd.includes('label='))return x.inventory.containers.map(c=>c.Id).join('\n');
  if(cmd.includes('ps --all')&&cmd.includes('volume=')){
   if(kind==='foreignConsumer')return dbId+'\n'+'0'.repeat(64);
   return cmd.includes('volume=supabase_db_')?dbId:x.inventory.containers[2].Id;
  }
  if(cmd.includes('volume inspect'))return JSON.stringify(x.inventory.volumes);
  if(cmd.includes('network inspect'))return JSON.stringify(x.inventory.networks);
  if(cmd.startsWith('--context desktop-linux inspect '))return JSON.stringify(x.inventory.containers);
  throw Error('UNEXPECTED_DOCKER_READ');
 });
 if(kind==='unsafe')x.inventory.containers[0].NetworkSettings.Ports['5432/tcp'][0].HostIp='::';
 return x;
}
it('produces a private exclusive runtime only after two live reads; independent consumer rechecks it',async()=>{
 captureRuntimeHarness();const api=await load();
 const result=api.captureMegazordRuntime();
 expect(result.state).toBe('RUNTIME_OBSERVED_NOT_HOMOLOGATED');
 expect(captureFiles.writes).toBe(1);
 const receipt=JSON.parse(captureFiles.bytes);
 expect(receipt.version).toBe(2);expect(receipt.source.sha256).toMatch(/^[a-f0-9]{64}$/);
 expect(receipt.schemaVerification).toBe('NOT_RUN');expect(receipt).not.toHaveProperty('before');
 expect(captureFiles.bytes).not.toMatch(/sb_secret_|synthetic@|PUBLISHABLE_KEY/);
 expect(()=>api.assertMegazordReady()).not.toThrow();
 expect(()=>api.captureMegazordRuntime()).toThrow('MZ_RUNTIME_ALREADY_EXISTS');
 expect(captureFiles.writes).toBe(1);
});
it.each(['unsafe','drift','foreignConsumer'])('capture stops without producing a receipt: %s',async(kind)=>{
 captureRuntimeHarness(kind);const api=await load();
 expect(()=>api.captureMegazordRuntime()).toThrow();
 expect(captureFiles.writes).toBe(0);expect(captureFiles.parent).toBe(false);
});
it('missing runtime blocks the real consumer before Docker or Next access',async()=>{
 captureRuntimeHarness();vi.mocked(execFileSync).mockClear();const api=await load();
 expect(()=>api.assertMegazordReady()).toThrow('MZ_RUNTIME_MISSING');
 expect(execFileSync).not.toHaveBeenCalled();expect(captureFiles.writes).toBe(0);
});

// COOP-02 environment correction: structural volume requests and default templates.
it.each(['db','storage'])('accepts owned %s structured Docker volume requests',async(role)=>{
 const api=await load(),x=runtime(),c=x.inventory.containers[role==='db'?0:2],mount=c.Mounts[0];
 c.HostConfig.Binds=[];
 Object.assign(c.HostConfig,{Mounts:[{Type:'volume',Source:mount.Name,Target:mount.Destination,ReadOnly:false}]});
 x.receipt.inventorySha256=megazordInventoryIdentity(x.inventory);
 expect(()=>api.validateMegazordRuntime(x)).not.toThrow();
});
it.each(['db','storage'])('accepts explicit rw on owned %s named volume without extra options',async(role)=>{
 const api=await load(),x=runtime(),c=x.inventory.containers[role==='db'?0:2];
 c.HostConfig.Binds[0]+=':rw';x.receipt.inventorySha256=megazordInventoryIdentity(x.inventory);
 expect(()=>api.validateMegazordRuntime(x)).not.toThrow();
});
it.each(['extra','foreign','hostBind','destination','readOnly','options','both'])('rejects unsafe structured volume request: %s',async(kind)=>{
 const api=await load(),x=runtime(),c=x.inventory.containers[0],mount=c.Mounts[0];
 const request={Type:'volume',Source:mount.Name,Target:mount.Destination,ReadOnly:false};
 if(kind==='extra')Object.assign(c.HostConfig,{Mounts:[{Type:'bind',Source:'/private/tmp',Target:'/extra'}]});
 else{
  if(kind!=='both')c.HostConfig.Binds=[];
  if(kind==='foreign')request.Source='supabase_db_digitap-dev';
  if(kind==='hostBind'){request.Type='bind';request.Source='/private/tmp';}
  if(kind==='destination')request.Target='/elsewhere';
  if(kind==='readOnly')request.ReadOnly=true;
  if(kind==='options')Object.assign(request,{VolumeOptions:{DriverConfig:{Name:'foreign'}}});
  Object.assign(c.HostConfig,{Mounts:[request]});
 }
 x.receipt.inventorySha256=megazordInventoryIdentity(x.inventory);
 expect(()=>api.validateMegazordRuntime(x)).toThrow('MZ_HOST_ACCESS');
});
it('accepts default templates only with no Kong mount requests or effective mounts',async()=>{
 const api=await load(),x=runtime(),kong=x.inventory.containers[1];
 kong.HostConfig.Binds=[];kong.Mounts=[];
 x.receipt.inventorySha256=megazordInventoryIdentity(x.inventory);
 expect(()=>api.validateMegazordRuntime(x)).not.toThrow();
});
it.each(['::','::1','0.0.0.0','','127.0.0.2'])('rejects requested publication %s even with fresh consistent receipt',async(HostIp)=>{
 const api=await load(),x=runtime();x.inventory.containers[0].HostConfig.PortBindings['5432/tcp'][0].HostIp=HostIp;
 x.receipt.inventorySha256=megazordInventoryIdentity(x.inventory);
 expect(()=>api.validateMegazordRuntime(x)).toThrow('MZ_REQUESTED_BINDING');
});
it('isolated config uses CLI default templates and preserves original HTML pins',async()=>{
 const config=readFileSync('supabase/config.toml','utf8');
 expect(config).not.toMatch(/^\[auth\.email\.template\./m);
 const api=await load();expect(()=>api.validateMegazordTemplateConfig(config)).not.toThrow();
});
it.each([
 '[auth.email.template.confirmation]\ncontent_path = "custom.html"',
 '[auth.email]\ntemplate = { confirmation = { content_path = "custom.html" } }',
 'auth.email.template.confirmation.content_path = "custom.html"',
 '["auth"."email"."template"."confirmation"]\ncontent_path = "custom.html"',
 '[auth.email]\n"template" = {}',
])('rejects custom or ambiguous template configuration %s',async(config)=>{
 const api=await load();expect(()=>api.validateMegazordTemplateConfig(config)).toThrow('MZ_TEMPLATE_CONFIG');
});

it.each([
 {Privileged:true},{NetworkMode:'host'},{NetworkMode:'container:foreign'},{PidMode:'host'},
 {CapAdd:['SYS_ADMIN']},{Devices:[{PathOnHost:'/dev/disk0'}]},{PublishAllPorts:true},
])('preserves privilege rejection with refreshed inventory: %j',async(patch)=>{
 const api=await load(),x=runtime();Object.assign(x.inventory.containers[0].HostConfig,patch);
 x.receipt.inventorySha256=megazordInventoryIdentity(x.inventory);
 expect(()=>api.validateMegazordRuntime(x)).toThrow('MZ_HOST_ACCESS');
});
it.each([3,4,5])('rejects unexpected structured mounts on non-volume service %s',async(index)=>{
 const api=await load(),x=runtime();Object.assign(x.inventory.containers[index].HostConfig,{Mounts:[{Type:'volume',Source:'foreign',Target:'/extra'}]});
 x.receipt.inventorySha256=megazordInventoryIdentity(x.inventory);
 expect(()=>api.validateMegazordRuntime(x)).toThrow('MZ_HOST_ACCESS');
});
it.each(['RO','RW','structured','effectiveOnly'])('rejects all Kong template mount forms under CLI defaults: %s',async(kind)=>{
 const api=await load(),x=runtime(),kong=x.inventory.containers[1];
 const mount={Type:'bind',Name:'',Driver:'',Source:root+'/supabase/templates/confirmation.html',Destination:'/home/kong/templates/email/confirmation.html',RW:kind==='RW'};
 Object.assign(kong,{Mounts:[mount]});
 if(kind==='structured')Object.assign(kong.HostConfig,{Mounts:[{Type:'bind',Source:mount.Source,Target:mount.Destination,ReadOnly:true}]});
 if(['RO','RW'].includes(kind))kong.HostConfig.Binds=[mount.Source+':'+mount.Destination+(kind==='RW'?':rw':':ro')];
 x.receipt.inventorySha256=megazordInventoryIdentity(x.inventory);
 expect(()=>api.validateMegazordRuntime(x)).toThrow('MZ_HOST_ACCESS');
});
it('environment refuses restoring custom templates before child processes',async()=>{
 const api=await load(),x=environment();x.config+='[auth.email.template.confirmation]\ncontent_path = "./supabase/templates/confirmation.html"\n';
 expect(()=>api.validateMegazordEnvironment(x)).toThrow('MZ_TEMPLATE_CONFIG');
 expect(execFileSync).not.toHaveBeenCalled();
});

it('checks real pinned SQL bytes and refuses altered files or any extra migration',async()=>{
 const fs=await vi.importActual<typeof import('node:fs')>('node:fs');
 const {tmpdir}=await import('node:os');const {join,dirname}=await import('node:path');
 const fixture=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'digitap-mz-schema-unit-')));
 const manifest=JSON.parse(fs.readFileSync('supabase/homologation-manifest.json','utf8'));
 for(const entry of [...manifest.migrations,...manifest.templates]){
  const path=join(fixture,entry.path);fs.mkdirSync(dirname(path),{recursive:true});fs.writeFileSync(path,fs.readFileSync(entry.path));
 }
 const api=await load();expect(()=>api.validateMegazordMigrations(manifest,fixture)).not.toThrow();
 fs.appendFileSync(join(fixture,manifest.migrations[0].path),'-- synthetic tamper\n');
 expect(()=>api.validateMegazordMigrations(manifest,fixture)).toThrow('MZ_MIGRATION_HASH');
 fs.writeFileSync(join(fixture,'supabase/migrations/20990101000000_unapproved.sql'),'-- synthetic unapproved\n');
 expect(()=>api.validateMegazordMigrations(manifest,fixture)).toThrow('MZ_MIGRATION_SET');
});
