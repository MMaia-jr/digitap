import assert from 'node:assert/strict';
import {publicPostinitSha256} from '../../mvp-01/physical/bootstrap/create-args-mvp.mjs';
import {execFileSync} from 'node:child_process';
import {networkInterfaces,userInfo} from 'node:os';
import {createConnection} from 'node:net';
import {pathToFileURL} from 'node:url';
// Preparation is deliberately not a runtime authorization. No proposed ports,
// images, credentials or data have been physically admitted by this gate.
export const convergenceRoot=userInfo().homedir+'/projects/digitap-megazord-01-20261205/operations/megazord-01/beta-integrada-01-20261209/work';
export function convergencePreparationGate(profile,root,phase='prepare'){
 const expected={version:1,state:'PREPARED_NOT_AUTHORIZED',candidateRoot:convergenceRoot,
  project:'digitap-convergencia01-20261210',network:'digitap-convergencia01-20261210-network',
  frontendOrigin:'http://127.0.0.1:3215',apiOrigin:'http://127.0.0.1:58651',databasePort:58652,mailOrigin:'http://127.0.0.1:58654',
  volumes:['digitap-convergencia01-20261210-db','digitap-convergencia01-20261210-storage'],
  roles:['db','auth','rest','kong','inbucket','storage'],resources:null};
 const result=errors=>({pass:errors.length===0,runtimeAllowed:false,errors,scope:'PREPARATION_ONLY; NOT_RESOURCE_OR_SECURITY_HOMOLOGATION'});
 if(phase!=='prepare')return result(['PHYSICAL_RESOURCE_MANIFEST_REQUIRED']);
 if(root!==convergenceRoot||!profile||typeof profile!=='object'||Array.isArray(profile))return result(['PREPARATION_PROFILE_INVALID']);
 const keys=Object.keys(expected);
 if(Object.keys(profile).length!==keys.length||keys.some(k=>!Object.hasOwn(profile,k)))return result(['PREPARATION_PROFILE_INVALID']);
 if(keys.some(k=>Array.isArray(expected[k])?
  !Array.isArray(profile[k])||JSON.stringify(profile[k])!==JSON.stringify(expected[k]):profile[k]!==expected[k]))return result(['PREPARATION_PROFILE_INVALID']);
 return result([]);
}
export const convergenceProject='digitap-convergencia01-20261210';
const convergenceImages={
 db:'sha256:7bd84e6a1d5322c7b864b9751873a0ac50f48df3f20a776e88114eadb2948fc0',
 auth:'sha256:1736a63078f5922b198c4cbe50f80ab9a2d3b54fe8b7b6cfb2e9dc5dbbc12c6b',
 rest:'sha256:1347d7552b88f17832912c06afbf7c43209af6eeeb60834b04aae12c9bd9d5cc',
 kong:'sha256:1b53405d8680a09d6f44494b7990bf7da2ea43f84a258c59717d4539abf09f6d',
 storage:'sha256:dd4a100612635a8eb0d64387ddc38769fb30eb3ddd9b411d0fe3121e1cb223b3',
 mail:'sha256:ed9b00c609e77e99c79b93f1178255ebc271868920f2c69a8d166bd5634ed10d'};
export function convergenceConnectionGate(m,local,root){
 const result=pass=>({pass,runtimeAllowed:pass,errors:pass?[]:['CONVERGENCE_RUNTIME_UNAVAILABLE']});
 try{
  if(root!==convergenceRoot||m.project!==convergenceProject||m.candidateRoot!==root||m.state!=='READY_NATIVE_SCHEMA'||
   m.network.name!==convergenceProject+'-network'||! /^[a-f0-9]{64}$/.test(m.network.id)||
   JSON.stringify(m.volumes)!==JSON.stringify([convergenceProject+'-db',convergenceProject+'-storage'])||
   m.containers.length!==6||new Set(m.containers.map(c=>c.id)).size!==6||new Set(m.containers.map(c=>c.role)).size!==6||
   m.containers.some(c=>!Object.hasOwn(convergenceImages,c.role)||c.name!==convergenceProject+'-'+c.role||! /^[a-f0-9]{64}$/.test(c.id)||! /^sha256:[a-f0-9]{64}$/.test(c.image)))return result(false);
  const db=new URL(local.SUPABASE_DB_URL);
  if(local.APP_ORIGIN!=='http://127.0.0.1:3215'||local.NEXT_PUBLIC_SUPABASE_URL!=='http://127.0.0.1:58651'||
   db.protocol!=='postgresql:'||db.hostname!=='127.0.0.1'||db.port!=='58652'||db.pathname!=='/postgres'||db.username!=='postgres'||!db.password||db.search||db.hash||
   !local.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')||!local.SUPABASE_SECRET_KEY?.startsWith('sb_secret_'))return result(false);
  return result(true);
 }catch{return result(false);}
}
export function convergenceContainerGate(c,role){
 const expected=role==='db'?768:384,h=c.host;
 if(!Number.isSafeInteger(h?.Memory)||h.Memory!==expected*1024*1024||h.NanoCpus!==500000000||h.PidsLimit!==128||
  h.PidMode||h.IpcMode==='host'||h.CapAdd?.length||h.Devices?.length||h.VolumesFrom?.length)return false;
 const destination={db:'/var/lib/postgresql/data',storage:'/mnt'}[role];
 return destination?c.mounts?.length===1&&c.mounts[0].Name===convergenceProject+'-'+role&&c.mounts[0].Destination===destination&&c.mounts[0].RW===true&&c.mounts[0].Driver==='local'&&c.mounts[0].Type==='volume':Array.isArray(c.mounts)&&c.mounts.length===0;
}
export function convergenceProbeGate(listeners,results,selectedPorts=['58651','58652','58654']){
 if(!Array.isArray(listeners)||!Array.isArray(results))return false;
 for(const port of selectedPorts){
  const ls=listeners.filter(l=>l.port===port),rs=results.filter(r=>r.port===port);
  if(!ls.length||ls.some(l=>l.address!=='127.0.0.1'||!Number.isSafeInteger(l.pid)||l.pid<=0))return false;
  const local=rs.filter(r=>r.scope==='local-v4'),v6=rs.filter(r=>r.scope==='local-v6-unpublished'),foreign=rs.filter(r=>r.scope==='own-host-non-loopback');
  if(local.length!==1||local[0].outcome!=='CONNECTED'||v6.length!==1||!foreign.length||rs.length!==1+v6.length+foreign.length||
   [...v6,...foreign].some(r=>!['ECONNREFUSED','ENETUNREACH','EHOSTUNREACH','TIMEOUT'].includes(r.outcome)))return false;
 }
 return true;
}
export async function loadConvergenceRuntime(){
 const {readFileSync,lstatSync,realpathSync,existsSync}=await import('node:fs');
 const {createHash}=await import('node:crypto');
 try{
  if(process.cwd()!==convergenceRoot||realpathSync(process.cwd())!==convergenceRoot||process.env.NODE_ENV==='production'||process.env.VERCEL||process.env.VERCEL_PROJECT_ID||
   ['.env','.env.local','.env.development','.env.development.local'].some(p=>existsSync(p)))throw Error();
  const file=convergenceRoot+'/operations/productive-memory/convergencia-01/functional-execution/runtime-manifest.json';
  if(!existsSync(file))throw Error('PHYSICAL_RESOURCE_MANIFEST_REQUIRED');
  const m=JSON.parse(readFileSync(file,'utf8'));
  // Never inspect existing-stack environments. Only the six captured new IDs.
  if(!Array.isArray(m.containers)||m.containers.length!==6||m.containers.some(c=>! /^[a-f0-9]{64}$/.test(c.id)))throw Error();
  const docker=args=>execFileSync('docker',['--context','desktop-linux',...args],{encoding:'utf8',timeout:10000,stdio:['ignore','pipe','pipe']});
  const endpoint=JSON.parse(docker(['context','inspect','desktop-linux']))[0]?.Endpoints?.docker?.Host;
  if(endpoint!=='unix://'+process.env.HOME+'/.docker/run/docker.sock'||docker(['info','--format','{{.ID}}']).trim()!==m.engineId)throw Error();
  const fmt='{"id":{{json .Id}},"name":{{json .Name}},"image":{{json .Image}},"running":{{json .State.Running}},"paused":{{json .State.Paused}},"labels":{{json .Config.Labels}},"host":{{json .HostConfig}},"ports":{{json .NetworkSettings.Ports}},"networks":{{json .NetworkSettings.Networks}},"mounts":{{json .Mounts}}}';
  const observed=docker(['inspect','--format',fmt,...m.containers.map(c=>c.id)]).trim().split('\n').map(l=>JSON.parse(l));
  const n=JSON.parse(docker(['network','inspect',m.network.id]))[0];
  if(n.Name!==convergenceProject+'-network'||n.Driver!=='bridge'||n.Internal!==true||n.Labels?.['com.supabase.cli.project']!==convergenceProject||n.Options?.['com.docker.network.bridge.host_binding_ipv4']!=='127.0.0.1'||Object.keys(n.Containers??{}).some(id=>!m.containers.some(c=>c.id===id)))throw Error();
  const bindings={db:['5432/tcp','58652'],kong:['8000/tcp','58651'],mail:['8025/tcp','58654']};
  for(const planned of m.containers){
   const c=observed.find(c=>c.id===planned.id);
   if(!c||c.name!=='/'+planned.name||planned.image!==convergenceImages[planned.role]||c.image!==planned.image||!c.running||c.paused||c.labels?.['com.supabase.cli.project']!==convergenceProject||
    c.host.Privileged||c.host.PublishAllPorts||c.host.NetworkMode!==n.Name||!convergenceContainerGate(c,planned.role)||!c.host.SecurityOpt?.includes('no-new-privileges:true')||
    Object.keys(c.networks).length!==1||c.networks[n.Name]?.NetworkID!==n.Id||
    c.mounts.some(v=>v.Type!=='volume'||!m.volumes.includes(v.Name)))throw Error();
   for(const ports of [c.host.PortBindings,c.ports]){
    const actual=Object.entries(ports??{}).flatMap(([key,bs])=>(bs??[]).map(b=>({key,...b}))),expected=bindings[planned.role];
    if(expected?(actual.length!==1||actual[0].key!==expected[0]||actual[0].HostIp!=='127.0.0.1'||actual[0].HostPort!==expected[1]):actual.length!==0)throw Error();
   }
   const expectedVolume=['db','storage'].includes(planned.role)?convergenceProject+'-'+planned.role:null;
   if(expectedVolume?(c.mounts.length!==1||c.mounts[0].Name!==expectedVolume):c.mounts.length!==0)throw Error();
  }
  for(const name of m.volumes){
   const v=JSON.parse(docker(['volume','inspect',name]))[0];
   const consumers=docker(['ps','-aq','--no-trunc','--filter','volume='+name]).trim().split(/\s+/).filter(Boolean);
   if(v.Labels?.['com.supabase.cli.project']!==convergenceProject||v.Driver!=='local'||Object.keys(v.Options??{}).length||consumers.length!==1||!m.containers.some(c=>c.id===consumers[0]&&name===convergenceProject+'-'+c.role))throw Error();
  }
  const addresses=new Set();
  for(const values of Object.values(networkInterfaces()))for(const entry of values??[])if(!entry.internal)addresses.add(entry.address+(entry.family==='IPv6'&&entry.scopeid?'%'+entry.scopeid:''));
  const selected=['58651','58652','58654'],probeResults=await Promise.all(selected.flatMap(port=>[
   {port,scope:'local-v4',host:'127.0.0.1'},{port,scope:'local-v6-unpublished',host:'::1'},
   ...[...addresses].map(host=>({port,scope:'own-host-non-loopback',host}))
  ]).map(async r=>({port:r.port,scope:r.scope,outcome:await connect(r.host,r.port)})));
  const listeners=parseHostListeners(execFileSync('/usr/sbin/lsof',['-nP',...selected.map(p=>'-iTCP:'+p),'-sTCP:LISTEN','-Fpn'],{encoding:'utf8',timeout:10000,stdio:['ignore','pipe','pipe']}));
  if(!convergenceProbeGate(listeners,probeResults))throw Error();
  if(typeof m.privateRoot!=='string'||! /^\/private\/tmp\/digitap-convergencia01-20261210-[a-zA-Z0-9_-]+\/$/.test(m.privateRoot)||realpathSync(m.privateRoot)+'/'!==m.privateRoot)throw Error();
  const envFile=m.privateRoot+'app-env.private.json',stat=lstatSync(envFile);
  if(!stat.isFile()||stat.isSymbolicLink()||(stat.mode&0o777)!==0o600||stat.uid!==process.getuid())throw Error();
  const raw=readFileSync(envFile);if(createHash('sha256').update(raw).digest('hex')!==m.envSha256)throw Error();
  const local=JSON.parse(raw.toString('utf8'));
  if(!convergenceConnectionGate(m,local,process.cwd()).pass)throw Error();
  const {default:pg}=await import('pg'),client=new pg.Client({connectionString:local.SUPABASE_DB_URL,connectionTimeoutMillis:3000,statement_timeout:3000});
  try{
   await client.connect();const applied=(await client.query('select version::text from supabase_migrations.schema_migrations order by version')).rows.map(r=>r.version);
   const {readdirSync}=await import('node:fs'),files=readdirSync(convergenceRoot+'/supabase/migrations').filter(p=>p.endsWith('.sql')).sort();
   const inventory=files.map(p=>p+' '+createHash('sha256').update(readFileSync(convergenceRoot+'/supabase/migrations/'+p)).digest('hex')+'\n').join('');
   if(files.length!==26||createHash('sha256').update(inventory).digest('hex')!=='b94e1e24c5125d94e2a948e05c490ab42469072f0dd7832a45b7f294240f1a69'||!migrationDrift(applied,files).pass)throw Error();
  }finally{await client.end().catch(()=>{});}
  return {manifest:m,local};
 }catch(error){throw Error(error?.message==='PHYSICAL_RESOURCE_MANIFEST_REQUIRED'?'PHYSICAL_RESOURCE_MANIFEST_REQUIRED':'CONVERGENCE_RUNTIME_UNAVAILABLE');}
}
export const project='digitap-dev';
export const network='supabase_network_'+project;
const ports={['supabase_kong_'+project]:['8000/tcp','57651'],['supabase_db_'+project]:['5432/tcp','57652'],['supabase_inbucket_'+project]:['8025/tcp','57654']};
// Phase-specific port evidence. A host proxy PID never identifies its container.
export function portPhaseGate(s){
 const errors=[],allowed=Object.values(ports),phases=['before-capture','after-stop','before-create','after-create'];
 const fail=error=>({pass:false,errors:[error],scope:'PORT_PHASE_ONLY'});
 if(!s||!phases.includes(s.phase)||!Array.isArray(s.targets)||!Array.isArray(s.containers)||!Array.isArray(s.observations))return fail('MISSING_PORT_PHASE_EVIDENCE');
 if(s.targets.length!==3||new Set(s.targets.map(t=>t.port)).size!==3||new Set(s.targets.map(t=>t.id)).size!==3||s.targets.some(t=>!t.id||!allowed.some(([key,port])=>t.key===key&&t.port===port)))return fail('RECOVERY_PORT_CONTRACT_MISMATCH');
 const freeing=['after-stop','before-create'].includes(s.phase);
 const bindings=map=>Object.entries(map??{}).flatMap(([key,bs])=>(bs??[]).map(b=>({...b,key})));
 for(const t of s.targets){
  const owners=s.containers.filter(c=>c.id===t.id),observations=s.observations.filter(o=>o.port===t.port);
  if(owners.length!==1||observations.length!==1){errors.push('MISSING_OR_DUPLICATE_OBSERVATION:'+t.port);continue;}
  const c=owners[0],o=observations[0];
  if(!Array.isArray(o.listeners)||!['FREE','IN_USE'].includes(o.availability)){errors.push('HOST_AVAILABILITY_UNKNOWN:'+t.port);continue;}
  if(o.listeners.some(l=>l.address!=='127.0.0.1'||l.port!==t.port))errors.push('LISTENER_ADDRESS_OR_PORT_MISMATCH:'+t.port);
  const effective=s.containers.flatMap(c=>bindings(c.effective).filter(b=>b.HostPort===t.port).map(b=>({...b,id:c.id})));
  const competing=s.containers.some(other=>other.id!==t.id&&other.running&&bindings(other.requested).some(b=>b.HostPort===t.port));
  if(competing)errors.push('COMPETING_ACTIVE_PORT_REQUEST:'+t.port);
  if(freeing){
   if(c.running||c.paused)errors.push('ORIGINAL_NOT_STOPPED:'+t.port);
   if(o.availability!=='FREE'||o.listeners.length||effective.length)errors.push('PORT_NOT_RELEASED:'+t.port);
   continue;
  }
  if(!c.running||s.phase==='after-create'&&c.paused)errors.push('EXPECTED_OWNER_NOT_RUNNING:'+t.port);
  const requested=bindings(c.requested);
  const implicit=s.phase==='before-capture'&&s.networkDefault==='127.0.0.1';
  if(requested.length!==1||requested.some(b=>b.key!==t.key||b.HostPort!==t.port||!(b.HostIp==='127.0.0.1'||implicit&&b.HostIp==='')))errors.push('REQUESTED_BINDING_MISMATCH:'+t.port);
  if(s.phase==='before-capture'&&o.availability==='FREE'&&o.listeners.length===0&&effective.length===0)continue;
  if(o.availability!=='IN_USE'||o.listeners.length===0)errors.push('LISTENER_PUBLICATION_DIVERGENCE:'+t.port);
  if(effective.length!==1||effective.some(b=>b.id!==t.id||b.key!==t.key||b.HostIp!=='127.0.0.1'))errors.push('EFFECTIVE_OWNERSHIP_UNPROVEN:'+t.port);
 }
 return {pass:errors.length===0,phase:s.phase,errors,scope:'PORT_PHASE_ONLY; requires independent capture, volume, HTTP, integrity and health gates'};
}
export function boundary(snapshot){
 const errors=[];
 if(snapshot.network.Name!==network||snapshot.network.Driver!=='bridge'||snapshot.network.Options?.['com.docker.network.bridge.host_binding_ipv4']!=='127.0.0.1') errors.push('PROJECT_NETWORK_NOT_EXPLICIT_LOOPBACK');
 for(const [name,[internal,external]] of Object.entries(ports)){
  const c=snapshot.containers.find(c=>c.name===name);
  if(!c?.running||c.paused){errors.push('SERVICE_UNAVAILABLE:'+name);continue;}
  for(const [key,bindings] of Object.entries(c.requested??{}))for(const b of bindings??[]){if(key!==internal||b.HostPort!==external||!['','127.0.0.1'].includes(b.HostIp))errors.push('UNEXPECTED_REQUESTED_BINDING:'+name);}
  for(const [key,extra] of Object.entries(c.runtime??{}))if(key!==internal&&extra?.length)errors.push('UNEXPECTED_RUNTIME_PORT:'+name);
  const bindings=c.runtime?.[internal];
  if(!bindings?.length||bindings.some(b=>b.HostIp!=='127.0.0.1'||b.HostPort!==external))errors.push('NON_LOOPBACK_OR_MISSING_RUNTIME_BINDING:'+name);
 }
 for(const c of snapshot.containers){
  if(!c.running||c.name in ports)continue;
  if(Object.values(c.runtime??{}).some(v=>v?.length))errors.push('UNEXPECTED_PUBLISHED_SERVICE:'+c.name);
 }
 return {pass:errors.length===0,errors};
}
// These gates verify coverage/contracts; runtime evidence remains mandatory.
export function volumeSafety(consumers,beforeStart=false,volumeName='digitap-patrimonial-20261201-db'){
 if(!Array.isArray(consumers))return {pass:false,error:'VOLUME_CONSUMERS_NOT_OBSERVED'};
 const writers=consumers.filter(c=>c.running&&(c.mounts??[]).some(m=>m.Name===volumeName&&m.RW));
 return {pass:writers.length<=(beforeStart?0:1),activeWriters:writers.length,pausedWriters:writers.filter(c=>c.paused).length};
}
export function databaseStartGate(snapshot){
 const volume=volumeSafety(snapshot.databaseConsumers,true);
 const networkPass=snapshot.network?.Name===network&&snapshot.network?.Driver==='bridge'&&snapshot.network?.Options?.['com.docker.network.bridge.host_binding_ipv4']==='127.0.0.1';
 return {pass:volume.pass&&networkPass,volume,networkPass};
}
export function migrationDrift(applied,files){
 const versions=files.filter(n=>/^\d+_.*\.sql$/.test(n)).map(n=>n.split('_')[0]);
 const pending=versions.filter(v=>!applied.includes(v)),unknown=applied.filter(v=>!versions.includes(v));
 const duplicate=versions.filter((v,i)=>versions.indexOf(v)!==i);
 return {pass:pending.length===0&&unknown.length===0&&duplicate.length===0,pending,unknown,duplicate};
}
export function closureGate(receipt){
 const required=['availability','dataIntegrity','network','recovery','permanentRegressions','canonicalStartup','repeatability','journeys'];
 const missing=required.filter(k=>receipt.gates?.[k]?.status!=='PASS'||!receipt.gates[k].evidence);
 return {pass:missing.length===0,missing,scope:'COVERAGE_ONLY; independently verify referenced artifacts and authority, not proof that assertions are true'};
}
export function inspect(){
 const docker=args=>execFileSync('docker',['--context','desktop-linux',...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
 const ids=docker(['ps','-aq','--filter','label=com.supabase.cli.project='+project]).trim().split(/\s+/).filter(Boolean);
 assert(ids.length>0);
 const format='{"name":{{json .Name}},"running":{{json .State.Running}},"paused":{{json .State.Paused}},"requested":{{json .HostConfig.PortBindings}},"runtime":{{json .NetworkSettings.Ports}}}';
 const containers=docker(['inspect','--format',format,...ids]).trim().split('\n').map(l=>{const c=JSON.parse(l);c.name=c.name.replace(/^\//,'');return c;});
 const n=JSON.parse(docker(['network','inspect',network]))[0];
 const volumeIds=docker(['ps','-aq','--filter','volume=digitap-patrimonial-20261201-db']).trim().split(/\s+/).filter(Boolean);
 const volumeFormat='{"id":{{json .Id}},"running":{{json .State.Running}},"paused":{{json .State.Paused}},"mounts":{{json .Mounts}}}';
 const databaseConsumers=volumeIds.length?docker(['inspect','--format',volumeFormat,...volumeIds]).trim().split('\n').map(line=>{const c=JSON.parse(line);c.mounts=c.mounts.map(m=>({Name:m.Name,RW:m.RW}));return c;}):[];
 return {network:{Name:n.Name,Driver:n.Driver,Options:n.Options},containers,databaseConsumers};
}
const connect=(host,port)=>new Promise(resolve=>{
 const s=createConnection({host,port:Number(port)});let done=false;
 const end=outcome=>{if(!done){done=true;s.destroy();resolve(outcome);}};
 s.once('connect',()=>end('CONNECTED'));s.once('error',e=>end(e.code));s.setTimeout(1500,()=>end('TIMEOUT'));
});
export function parseHostListeners(output){
 const listeners=[];let pid;
 for(const line of output.split('\n')){
  if(line.startsWith('p')){pid=Number(line.slice(1));if(!Number.isSafeInteger(pid)||pid<=0)throw Error('INVALID_HOST_LISTENER');}
  if(line.startsWith('n')){
   const match=/^n(\[[^\]]+\]|[^:]+):(\d+)$/.exec(line);
   if(!pid||!match)throw Error('INVALID_HOST_LISTENER');
   listeners.push({pid,address:match[1].replace(/^\[|\]$/g,''),port:match[2]});
  }
 }
 return listeners;
}
export function isolationEvidenceGate(snapshot,listeners,results,selectedPorts=['57651','57652','57654']){
 const errors=[];
 if(!Array.isArray(selectedPorts)||!selectedPorts.length||new Set(selectedPorts).size!==selectedPorts.length||selectedPorts.some(p=>!Object.values(ports).some(([,port])=>port===p)))return {pass:false,errors:['UNSUPPORTED_PORT_EVIDENCE']};
 try{if(!boundary(snapshot).pass)errors.push('DOCKER_BOUNDARY_UNPROVEN');}catch{errors.push('DOCKER_EVIDENCE_MISSING');}
 if(!Array.isArray(listeners)||!Array.isArray(results))return {pass:false,errors:[...errors,'INDEPENDENT_EVIDENCE_MISSING']};
 for(const port of selectedPorts){
  const entry=Object.entries(ports).find(([,v])=>v[1]===port),c=snapshot?.containers?.find(c=>c.name===entry[0]);
  const requested=c?.requested?.[entry[1][0]];
  if(!Array.isArray(requested)||requested.length!==1||requested[0].HostPort!==port)errors.push('REQUESTED_BINDING_MISSING:'+port);
  const ls=listeners.filter(l=>l.port===port);
  if(!ls.length||ls.some(l=>l.address!=='127.0.0.1'||!Number.isSafeInteger(l.pid)||l.pid<=0))errors.push('HOST_LISTENER_UNPROVEN:'+port);
  const rs=results.filter(r=>r.port===port),positive=rs.filter(r=>r.scope==='local-v4'),negative=rs.filter(r=>['own-host-non-loopback','local-v6-unpublished'].includes(r.scope));
  if(positive.length!==1||positive[0].outcome!=='CONNECTED'||negative.filter(r=>r.scope==='local-v6-unpublished').length!==1||!negative.some(r=>r.scope==='own-host-non-loopback'))errors.push('PROBES_INCOMPLETE:'+port);
  // TIMEOUT remains inconclusive; exact Docker + independent host listeners prove binding.
  if(negative.some(r=>!['TIMEOUT','ECONNREFUSED','ENETUNREACH','EHOSTUNREACH'].includes(r.outcome)))errors.push('NON_LOOPBACK_CONNECTED_OR_UNKNOWN:'+port);
  if(rs.length!==positive.length+negative.length)errors.push('UNKNOWN_PROBE_SCOPE:'+port);
 }
 return {pass:errors.length===0,errors,scope:'DOCKER_BINDINGS_AND_MACOS_LISTENERS_WITH_CONNECTIVITY; TIMEOUT_NOT_SECURITY_EVIDENCE'};
}
export function probeAcceptance(selectedPorts,strictProbePass,independent,nonLoopback){
 // Lab bindings belong to a separate contract: preserve its strict probes, never borrow main-stack evidence.
 return nonLoopback>0&&(selectedPorts.some(p=>['57653','57656'].includes(p))?strictProbePass:independent.pass===true);
}
export async function probes(selectedPorts=['57651','57652','57654']){
 assert(Array.isArray(selectedPorts)&&selectedPorts.length>0&&selectedPorts.every(p=>['57651','57652','57654','57653','57656'].includes(p)),'Ports must belong to the approved main or lab contracts');
 const negative=new Set(['::1']);let nonLoopback=0;
 for(const entries of Object.values(networkInterfaces()))for(const e of entries??[])if(!e.internal){negative.add(e.address+(e.family==='IPv6'&&e.scopeid?'%'+e.scopeid:''));nonLoopback++;}
 const results=[];
 for(const port of selectedPorts){
  results.push({scope:'local-v4',port,outcome:await connect('127.0.0.1',port),expected:'CONNECTED'});
  for(const address of negative)results.push({scope:address==='::1'?'local-v6-unpublished':'own-host-non-loopback',port,outcome:await connect(address,port),expected:'REFUSED_OR_UNREACHABLE'});
 }
 const strictProbePass=nonLoopback>0&&results.every(r=>r.expected==='CONNECTED'?r.outcome==='CONNECTED':['ECONNREFUSED','ENETUNREACH','EHOSTUNREACH'].includes(r.outcome));
 let independent={pass:false,errors:['INDEPENDENT_EVIDENCE_UNAVAILABLE']};
 try{
  const snapshot=inspect();
  const raw=execFileSync('/usr/sbin/lsof',['-nP',...selectedPorts.map(p=>'-iTCP:'+p),'-sTCP:LISTEN','-Fpn'],{encoding:'utf8',timeout:10000,stdio:['ignore','pipe','pipe']});
  independent=isolationEvidenceGate(snapshot,parseHostListeners(raw),results,selectedPorts);
 }catch{/* Missing OS permission or incomplete evidence fails closed; no payloads logged. */}
 return {pass:probeAcceptance(selectedPorts,strictProbePass,independent,nonLoopback),strictProbePass,independent,nonLoopbackAddresses:nonLoopback,results,limits:'TIMEOUT is inconclusive. Acceptance requires independent exact Docker bindings and macOS listeners; no off-host/LAN-device test, authentication or payload.'};
}
// A scoped Mailpit-only proxy proof; this does not admit DB/Auth or change runtime gates.
export function localIngressGate(s){
 const errors=[];const reject=code=>{errors.push(code);};
 try{
  const stages=['network-created','allocated','connected','admitted'];
  if(!['before','rollback',...stages].includes(s.phase))reject('PHASE');
  if(!Array.isArray(s.baseline)||!Array.isArray(s.previous)||JSON.stringify(s.previous)!==JSON.stringify(s.baseline))reject('PREVIOUS_SERVICES_CHANGED');
  if(!/^[a-f0-9]{64}$/.test(s.expectedProxyHash??'')||s.actualProxyHash!==s.expectedProxyHash)reject('PROXY_SOURCE_CHANGED');
  if(s.backend.id!==s.expectedBackendId||s.backend.internal!==true||s.backend.subnet!=='192.168.224.0/20'||s.backend.ipv6!==false)reject('BACKEND_NETWORK');
  if(s.services.length!==6||s.expectedServices.length!==6||new Set(s.services.map(c=>c.id)).size!==6||new Set(s.expectedServices.map(c=>c.id)).size!==6||JSON.stringify(s.expectedServices.map(c=>c.role).sort())!==JSON.stringify(['auth','db','kong','mail','rest','storage']))reject('SERVICE_SET');
  for(const e of s.expectedServices){
   const c=s.services.find(c=>c.id===e.id);
   if(!c||c.image!==e.image||c.role!==e.role||!/^[a-f0-9]{64}$/.test(e.configFingerprint??'')||c.configFingerprint!==e.configFingerprint||JSON.stringify(c.networks)!==JSON.stringify([s.expectedBackendId])||c.effective.length||c.state!==(s.phase==='admitted'&&e.role==='mail'?'running':'exited'))reject('BACKEND_IDENTITY_OR_EGRESS');
  }
  if(stages.includes(s.phase)){
   const p=s.proxy,n=s.ingress;
   if(!n||!n.owned||n.internal!==false||n.ipv6!==false||!n.loopbackDefault)reject('INGRESS_NETWORK');
   if(s.phase==='network-created'){
    if(p!==null||n.members.length||s.backend.members.length)reject('NETWORK_CREATED_PHASE');
   }else{
    if(!p||!p.owned||JSON.stringify(n.members)!==JSON.stringify(s.phase==='admitted'?[p.id]:[]))reject('INGRESS_MEMBERS');
    const expectedNetworks=s.phase==='allocated'?[n.id]:[s.expectedBackendId,n.id];
    if(p.state!==(s.phase==='admitted'?'running':'created')||p.image!==s.expectedProxyImage||JSON.stringify([...p.networks].sort())!==JSON.stringify(expectedNetworks.sort()))reject('PROXY_IDENTITY');
    const binding=[{key:'18025/tcp',HostIp:'127.0.0.1',HostPort:'58654'}];
    if(JSON.stringify(p.requested)!==JSON.stringify(binding)||JSON.stringify(p.effective)!==JSON.stringify(s.phase==='admitted'?binding:[]))reject('PROXY_BINDING');
    if(p.privileged||p.hostMode||p.readonly!==true||p.user!=='1000:1000'||JSON.stringify(p.capDrop)!==JSON.stringify(['ALL'])||!p.security.includes('no-new-privileges:true')||p.memory!==134217728||p.cpu!==250000000||p.pids!==32)reject('PROXY_PRIVILEGES');
    if(JSON.stringify(p.mounts)!==JSON.stringify([{source:s.expectedMount,destination:'/proxy.mjs',rw:false,type:'bind'}]))reject('PROXY_MOUNTS');
    const expectedMembers=s.phase!=='admitted'?[]:[s.services.find(c=>c.role==='mail').id,p.id];
    if(JSON.stringify([...s.backend.members].sort())!==JSON.stringify(expectedMembers.sort()))reject('BACKEND_MEMBERS');
   }
   if(s.phase==='admitted'){
    if(!s.listeners.length||s.listeners.some(l=>l.address!=='127.0.0.1'||l.port!=='58654'||!Number.isSafeInteger(l.pid)||l.pid<1))reject('HOST_LISTENER');
    if(s.probes.filter(p=>p.scope==='local'&&p.outcome==='CONNECTED').length!==1||s.probes.filter(p=>p.scope==='ipv6').length!==1||!s.probes.some(p=>p.scope==='lan')||s.probes.some(p=>p.scope==='local'?p.outcome!=='CONNECTED':!['ipv6','lan'].includes(p.scope)||!['ECONNREFUSED','ENETUNREACH','EHOSTUNREACH','TIMEOUT'].includes(p.outcome)))reject('CONNECTIVITY');
    if(s.backendRoute?.defaultRoute!==false||s.backendRoute?.source!=='mail-proc-route'||s.backendEgress?.attempted!==true||s.backendEgress?.connected!==false)reject('BACKEND_EGRESS_UNPROVEN');
   }else if(s.portFree!==true||s.listeners.length)reject('PRE_START_PORT_OCCUPIED');
  }else if(s.ingress!==null||s.proxy!==null||s.backend.members.length||s.portFree!==true||s.listeners.length)reject('PRECONDITION_OR_ROLLBACK');
 }catch{reject('MISSING_OR_INVALID_EVIDENCE');}
 return {pass:errors.length===0,errors,scope:'MAILPIT_PROXY_ONLY; NOT_DB_AUTH_SCHEMA_OR_PRODUCT_ADMISSION'};
}

export function ingressRouteEvidence(body){
 if(typeof body!=='string')return null;
 const lines=body.trim().split(/\r?\n/);if(!/^Iface\s+Destination\s+Gateway\s+Flags/.test(lines.shift()??'')||!lines.length)return null;
 for(const line of lines){const fields=line.trim().split(/\s+/);if(fields.length!==11||! /^[a-f0-9]{8}$/i.test(fields[1])||! /^[a-f0-9]{8}$/i.test(fields[2])||fields[1]==='00000000'||fields[2]!=='00000000')return null;}
 return {defaultRoute:false,source:'mail-proc-route'};
}
export function ingressEgressEvidence(r){
 if(r?.signal)return null;
 if(r?.status===0)return {attempted:true,connected:true};
 return r?.status===1&&/Network is unreachable|No route to host/i.test(r.stderr??'')?{attempted:true,connected:false}:null;
}
export async function captureIngressResources(){
 const {spawnSync}=await import('node:child_process');
 const run=args=>{const r=spawnSync('docker',['--context','desktop-linux',...args],{encoding:'utf8',timeout:10000,maxBuffer:4000000});if(r.status!==0||r.signal)throw Error('DOCKER_READ_UNAVAILABLE');return r.stdout;};
 // Deliberately exclude Env, labels other than the operation owner, credentials and logs.
 const fmt='{"id":{{json .Id}},"name":{{json .Name}},"image":{{json .Image}},"state":{{json .State.Status}},"paused":{{json .State.Paused}},"requested":{{json .HostConfig.PortBindings}},"effective":{{json .NetworkSettings.Ports}},"networks":{{json .NetworkSettings.Networks}},"user":{{json .Config.User}},"privileged":{{json .HostConfig.Privileged}},"readonly":{{json .HostConfig.ReadonlyRootfs}},"capDrop":{{json .HostConfig.CapDrop}},"capAdd":{{json .HostConfig.CapAdd}},"security":{{json .HostConfig.SecurityOpt}},"memory":{{json .HostConfig.Memory}},"cpu":{{json .HostConfig.NanoCpus}},"pids":{{json .HostConfig.PidsLimit}},"pidMode":{{json .HostConfig.PidMode}},"ipcMode":{{json .HostConfig.IpcMode}},"networkMode":{{json .HostConfig.NetworkMode}},"devices":{{json .HostConfig.Devices}},"publishAll":{{json .HostConfig.PublishAllPorts}},"mounts":[{{range $i,$v := .Mounts}}{{if $i}},{{end}}{"type":{{json $v.Type}},"name":{{json (index $v "Name")}},"destination":{{json $v.Destination}},"rw":{{json $v.RW}}}{{end}}],"owner":{{json (index .Config.Labels "digitap.ingress-proof")}}}';
 const ids=run(['ps','-aq','--no-trunc']).trim().split(/\s+/).filter(Boolean);
 const containers=ids.length?run(['inspect','--format',fmt,...ids]).trim().split('\n').map(JSON.parse).sort((a,b)=>a.id.localeCompare(b.id)):[];
 const nets=JSON.parse(run(['network','inspect',convergenceProject+'-network']))[0];
 const image=JSON.parse(run(['image','inspect','sha256:934240a162082fd8b8a2f90cd5114446443f1eba1c5378f6687167ca405e6584']))[0];
 const netFormat='{"id":{{json .ID}},"name":{{json .Name}}}';
 const networkList=run(['network','ls','--format',netFormat]).trim().split('\n').filter(Boolean).map(JSON.parse);
 return {engine:run(['info','--format','{{.ID}}']).trim(),containers,backend:nets,imageId:image.Id,networkList};
}
const ingressBinding=ports=>Object.entries(ports??{}).flatMap(([key,values])=>(values??[]).map(value=>({key,...value}))).sort((a,b)=>a.key.localeCompare(b.key));
export function ingressStableContainer(c){
 return {id:c.id,name:c.name,image:c.image,state:c.state,paused:c.paused,requested:ingressBinding(c.requested),effective:ingressBinding(c.effective),networks:Object.entries(c.networks).map(([name,n])=>({name,id:n.NetworkID})).sort((a,b)=>a.id.localeCompare(b.id)),user:c.user,privileged:c.privileged,readonly:c.readonly,capDrop:c.capDrop,capAdd:c.capAdd,security:c.security,memory:c.memory,cpu:c.cpu,pids:c.pids,pidMode:c.pidMode,ipcMode:c.ipcMode,networkMode:c.networkMode,devices:c.devices,publishAll:c.publishAll,mounts:[...c.mounts].sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))};
}
export async function inspectLocalIngress(plan,phase,proxyId,ingressId){
 const {spawnSync}=await import('node:child_process');const {readFileSync}=await import('node:fs');const {createHash}=await import('node:crypto');
 const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
 const raw=await captureIngressResources();
 if(raw.engine!==plan.engine||raw.imageId!==plan.proxy.image||plan.backend.id!==raw.backend.Id||raw.backend.Name!==convergenceProject+'-network'||raw.backend.Driver!=='bridge'||raw.backend.Labels?.['com.supabase.cli.project']!==convergenceProject||raw.backend.Options?.['com.docker.network.bridge.host_binding_ipv4']!=='127.0.0.1')throw Error('IDENTITY_DRIFT');
 const before=plan.services,known=new Set(before.map(c=>c.id));
 const prior=raw.containers.filter(c=>!known.has(c.id)&&c.name!=='/'+plan.proxy.name).map(ingressStableContainer);
 const services=before.map(e=>{const c=raw.containers.find(c=>c.id===e.id);if(!c)throw Error('MISSING_BACKEND');const stable=ingressStableContainer(c);delete stable.state;delete stable.effective;return {id:c.id,image:c.image,role:e.role,state:c.state,networks:Object.values(c.networks).map(n=>n.NetworkID),effective:ingressBinding(c.effective),configFingerprint:hash(JSON.stringify(stable))};});
 const lsof=spawnSync('/usr/sbin/lsof',['-nP','-iTCP:58654','-sTCP:LISTEN','-Fpn'],{encoding:'utf8',timeout:3000});
 if(![0,1].includes(lsof.status)||lsof.signal)throw Error('LISTENER_EVIDENCE_UNAVAILABLE');
 const listeners=lsof.status===0?parseHostListeners(lsof.stdout):[];
 const local=await connect('127.0.0.1','58654');
 const n=raw.networkList.find(n=>n.name===plan.ingress.name),p=raw.containers.find(c=>c.name==='/'+plan.proxy.name);
 const result={phase,baseline:plan.previous,previous:prior,backend:{id:raw.backend.Id,internal:raw.backend.Internal,subnet:raw.backend.IPAM.Config[0]?.Subnet,ipv6:raw.backend.EnableIPv6,members:Object.keys(raw.backend.Containers??{})},expectedBackendId:plan.backend.id,services,expectedServices:before,ingress:null,proxy:null,portFree:listeners.length===0&&local==='ECONNREFUSED',listeners,probes:[],backendRoute:null,backendEgress:null,expectedProxyImage:plan.proxy.image,expectedMount:plan.proxy.source,expectedProxyHash:plan.proxy.sha256,actualProxyHash:hash(readFileSync(plan.proxy.source))};
 if(n||p){
  if(!['network-created','allocated','connected','admitted'].includes(phase)||!n||n.id!==ingressId||! /^[a-f0-9]{64}$/.test(ingressId??''))throw Error('RESOURCE_PHASE_OR_ID_MISMATCH');
  const docker=args=>{const r=spawnSync('docker',['--context','desktop-linux',...args],{encoding:'utf8',timeout:6000});if(r.status!==0||r.signal)throw Error('READ_OR_PROBE_UNAVAILABLE');return r.stdout;};
  const net=JSON.parse(docker(['network','inspect',ingressId]))[0];
  result.ingress={id:net.Id,internal:net.Internal,ipv6:net.EnableIPv6,members:Object.keys(net.Containers??{}),loopbackDefault:net.Driver==='bridge'&&net.Options?.['com.docker.network.bridge.host_binding_ipv4']==='127.0.0.1',owned:net.Labels?.['digitap.ingress-proof']===plan.owner};
  if(phase==='network-created'){if(p)throw Error('UNEXPECTED_PROXY');return result;}
  if(!p||p.id!==proxyId||! /^[a-f0-9]{64}$/.test(proxyId??''))throw Error('RESOURCE_PHASE_OR_ID_MISMATCH');
  const mounts=JSON.parse(docker(['inspect','--format','{{json .Mounts}}',proxyId])).map(m=>({source:m.Source,destination:m.Destination,rw:m.RW,type:m.Type}));
  const requestedNetworks=Object.keys(p.networks).length?Object.entries(p.networks):[[p.networkMode,{}]];const proxyNetworks=phase==='admitted'?Object.values(p.networks).map(n=>n.NetworkID):requestedNetworks.map(([name,n])=>name===plan.ingress.name?(n.NetworkID||ingressId):name===plan.backend.name?(n.NetworkID||plan.backend.id):(n.NetworkID||'UNKNOWN'));
  result.proxy={...p,owned:p.owner===plan.owner,networks:proxyNetworks,requested:ingressBinding(p.requested),effective:ingressBinding(p.effective),mounts,hostMode:p.networkMode==='host'||p.pidMode==='host'||p.ipcMode==='host'||!!p.capAdd?.length||!!p.devices?.length||p.publishAll};
  if(phase!=='admitted')return result;
  const addresses=new Set();for(const values of Object.values(networkInterfaces()))for(const value of values??[])if(!value.internal)addresses.add(value.address+(value.family==='IPv6'&&value.scopeid?'%'+value.scopeid:''));
  result.probes=[{scope:'local',outcome:local},{scope:'ipv6',outcome:await connect('::1','58654')},...await Promise.all([...addresses].map(async host=>({scope:'lan',outcome:await connect(host,'58654')})))];
  const mail=before.find(c=>c.role==='mail').id;
  const tools=docker(['exec',mail,'busybox','--list']).trim().split('\n');if(!['cat','wget'].every(t=>tools.includes(t)))throw Error('BACKEND_PROBE_TOOLS_UNAVAILABLE');
  result.backendRoute=ingressRouteEvidence(docker(['exec',mail,'busybox','cat','/proc/net/route']));
  const egress=spawnSync('docker',['--context','desktop-linux','exec',mail,'busybox','wget','-T','3','-q','-O','/dev/null','http://1.1.1.1/'],{encoding:'utf8',timeout:6000});
  result.backendEgress=ingressEgressEvidence(egress);
 }
 return result;
}
export async function ingressCommand(mode,expectedHash,proxyId,ingressId){
 try{
  const {readFileSync,realpathSync}=await import('node:fs');const {createHash}=await import('node:crypto');
  if(realpathSync(process.cwd())!==convergenceRoot)throw Error('WRONG_CANDIDATE');
  const file=convergenceRoot+'/operations/productive-memory/convergencia-01/beta-integrada-01/local-ingress/request.json';
  const bytes=readFileSync(file);if(! /^[a-f0-9]{64}$/.test(expectedHash??'')||createHash('sha256').update(bytes).digest('hex')!==expectedHash)throw Error('REQUEST_HASH_MISMATCH');
  const plan=JSON.parse(bytes);if(createHash('sha256').update(readFileSync(convergenceRoot+'/operations/productive-memory/local-unblock/network-binding/check.mjs')).digest('hex')!==plan.checkerSha256)throw Error('CHECKER_HASH_MISMATCH');if(plan.status!=='PREPARED_NOT_AUTHORIZED'||plan.owner!==convergenceProject+'-ingress-proof')throw Error('WRONG_REQUEST');
  const phase={'--ingress-preflight':'before','--ingress-accept':'admitted','--ingress-rollback':'rollback','--ingress-network':'network-created','--ingress-allocated':'allocated','--ingress-connected':'connected'}[mode];if(!phase)throw Error('WRONG_PHASE');
  if(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()!==plan.head||execFileSync('git',['diff','--cached','--name-only'],{encoding:'utf8'}).trim())throw Error('GIT_DRIFT');if(phase==='network-created'){ingressId=proxyId;proxyId=undefined;}const snapshot=await inspectLocalIngress(plan,phase,proxyId,ingressId);const result=localIngressGate(snapshot);
  return {...result,phase,proxyId:snapshot.proxy?.id??null,ingressId:snapshot.ingress?.id??null,limits:'Read-only inspection except admitted mode executes bounded route/egress probes in the specifically authorized Mailpit; no credentials or payloads logged. Other five backend services stay stopped.'};
 }catch(error){return {pass:false,errors:[['REQUEST_HASH_MISMATCH','WRONG_CANDIDATE','BACKEND_PROBE_TOOLS_UNAVAILABLE'].includes(error.message)?error.message:'INGRESS_EVIDENCE_UNAVAILABLE'],scope:'FAIL_CLOSED; NO_MUTATION_PERFORMED_BY_CHECKER'};}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert(['--inspect','--verify','--before-db-start','--accept-receipt','--ingress-preflight','--ingress-accept','--ingress-rollback','--ingress-network','--ingress-allocated','--ingress-connected'].includes(process.argv[2]));
 if(['--ingress-preflight','--ingress-accept','--ingress-rollback','--ingress-network','--ingress-allocated','--ingress-connected'].includes(process.argv[2])){
  const result=await ingressCommand(...process.argv.slice(2));console.log(JSON.stringify(result,null,2));if(!result.pass)process.exitCode=1;
 }else if(process.argv[2]==='--accept-receipt'){
  const {readFileSync}=await import('node:fs');const gate=closureGate(JSON.parse(readFileSync(process.argv[3],'utf8')));console.log(JSON.stringify(gate));if(!gate.pass)process.exitCode=1;
 }else{
 const snapshot=inspect(),result=boundary(snapshot);
 const output={...result,snapshot,scope:'NETWORK_BOUNDARY_AND_VOLUME_ONLY',volumeSafety:volumeSafety(snapshot.databaseConsumers,process.argv[2]==='--before-db-start')};
 if(process.argv[2]==='--before-db-start'){output.beforeStart=databaseStartGate(snapshot);output.pass=output.beforeStart.pass;}else{output.pass=output.pass&&output.volumeSafety.pass;}
 if(output.pass&&process.argv[2]==='--verify'){output.probes=await probes();output.pass=output.pass&&output.probes.pass;}
 console.log(JSON.stringify(output,null,2));if(!output.pass)process.exitCode=1;
 }
}
// MVP-01 reuses the native boundary and supervisor; no resources are created here.
export const mvpProject='digitap-mvp01-homolog-20261210';
export const mvpPublicPostinit={source:convergenceRoot+'/operations/productive-memory/mvp-01/physical/native-postinit.sql',sha256:publicPostinitSha256};
export const mvpProfile={version:1,state:'PREPARED_NOT_EXECUTED',candidateRoot:convergenceRoot,project:mvpProject,
 network:mvpProject+'-backend',ingress:mvpProject+'-ingress',frontendOrigin:'http://127.0.0.1:3215',apiOrigin:'http://127.0.0.1:59651',databasePort:59652,mailOrigin:'http://127.0.0.1:59654',
 volumes:[mvpProject+'-db',mvpProject+'-storage'],images:convergenceImages,proxyImage:'sha256:934240a162082fd8b8a2f90cd5114446443f1eba1c5378f6687167ca405e6584'};
const mvpId=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const mvpHash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const mvpBindings=p=>Object.entries(p??{}).flatMap(([key,bs])=>(bs??[]).map(b=>({key,...b}))).sort((a,b)=>a.key.localeCompare(b.key));
export function mvpConnectionGate(m,local,root){
 try{
  if(root!==convergenceRoot||m.project!==mvpProject||m.candidateRoot!==root||m.state!=='READY_NATIVE_SCHEMA'||!m.engineId||
   m.network.name!==mvpProfile.network||!mvpId(m.network.id)||m.ingress.name!==mvpProfile.ingress||!mvpId(m.ingress.id)||m.network.id===m.ingress.id||
   JSON.stringify(m.volumes)!==JSON.stringify(mvpProfile.volumes)||m.containers.length!==6||new Set(m.containers.map(c=>c.role)).size!==6||
   new Set([...m.containers.map(c=>c.id),m.proxy.id]).size!==7||m.containers.some(c=>!Object.hasOwn(convergenceImages,c.role)||!mvpId(c.id)||c.name!==mvpProject+'-'+c.role||c.image!==convergenceImages[c.role])||
   !mvpId(m.proxy.id)||m.proxy.name!==mvpProject+'-proxy'||m.proxy.image!==mvpProfile.proxyImage||
   m.proxy.source!==root+'/operations/productive-memory/mvp-01/physical/proxy.mjs'||!mvpHash(m.proxy.sha256)||
   !/^\/private\/tmp\/digitap-mvp01-homolog-20261210-[a-zA-Z0-9_-]+\/$/.test(m.privateRoot)||!mvpHash(m.envSha256)||
   m.bootstrap.source!==root+'/operations/productive-memory/mvp-01/physical/bootstrap/migrate-observed.sh'||!mvpHash(m.bootstrap.sha256)||
   m.bootstrap.postinitSource!==mvpPublicPostinit.source||m.bootstrap.postinitSha256!==mvpPublicPostinit.sha256||
   !mvpHash(m.nativeSecrecy.sha256)||typeof m.nativeSecrecy.receipt!=='string'||m.nativeSecrecy.markersSource!==m.privateRoot+'inputs/native-markers.private.json'||!mvpHash(m.nativeSecrecy.markersSha256))throw Error();
  const db=new URL(local.SUPABASE_DB_URL);
  if(local.APP_ORIGIN!==mvpProfile.frontendOrigin||local.NEXT_PUBLIC_SUPABASE_URL!==mvpProfile.apiOrigin||db.protocol!=='postgresql:'||db.hostname!=='127.0.0.1'||db.port!=='59652'||db.pathname!=='/postgres'||db.username!=='postgres'||!db.password||db.search||db.hash||
   !local.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')||!local.SUPABASE_SECRET_KEY?.startsWith('sb_secret_'))throw Error();
  return {pass:true};
 }catch{return {pass:false,errors:['MVP_RUNTIME_UNAVAILABLE']};}
}
// Docker Desktop may report the exact public bind through its VM projection.
// No arbitrary path canonicalization, symlink following or foreign bind is admitted.
export function mvpBindSourceMatches(actual,expected,platform=process.platform){
 const base=convergenceRoot+'/operations/productive-memory/mvp-01/physical/';
 const allowed=[base+'bootstrap/migrate-observed.sh',base+'native-postinit.sql',base+'proxy.mjs',base+'kong.yml'];
 if(!allowed.includes(expected))return false;
 return actual===expected||platform==='darwin'&&actual==='/host_mnt'+expected;
}
// Docker image EXPOSE entries have null bindings; they are not host publications.
export function mvpBackendUnpublished(c){
 try{return [c.host.PortBindings,c.ports].every(map=>map==null||typeof map==='object'&&!Array.isArray(map)&&Object.entries(map).every(([port,bindings])=>{
  const match=port.match(/^(\d{1,5})\/(tcp|udp|sctp)$/);return match&&Number(match[1])>0&&Number(match[1])<=65535&&(bindings===null||Array.isArray(bindings)&&bindings.length===0);
 }));}catch{return false;}
}
// Requested attachment before first start is distinct from the effective runtime graph.
export function mvpCreatedNetworkGate(c,m){
 try{
  if(!mvpId(c.id)||!mvpId(m.network.id)||m.network.name!==mvpProject+'-backend'||!['/'+mvpProject+'-db','/'+mvpProject+'-probe-db'].includes(c.name)||c.image!==mvpProfile.images.db||c.labels?.['com.supabase.cli.project']!==mvpProject||
   c.running!==false||c.status!=='created'||c.startedAt!=='0001-01-01T00:00:00Z'||c.pid!==0||c.host.NetworkMode!==m.network.name||!mvpBackendUnpublished(c)||
   Object.keys(c.networks).join()!==m.network.name||!['',m.network.id].includes(c.networks[m.network.name].NetworkID))throw Error();
  return{pass:true,scope:'REQUESTED_ATTACHMENT_ONLY_NOT_RUNTIME_PROOF'};
 }catch{return{pass:false,errors:['MVP_CREATED_ATTACHMENT_UNAVAILABLE']};}
}
export function mvpContainerGate(c,role,m){
 try{
  const h=c.host,proxy=role==='proxy',database=role==='db'||role==='probe-db';
  if(JSON.stringify(h.Dns)!==JSON.stringify(['127.0.0.1']))return false;
  if(h.Privileged||h.PublishAllPorts||h.PidMode||h.IpcMode==='host'||h.CapAdd?.length||h.Devices?.length||h.VolumesFrom?.length||
   !h.SecurityOpt?.includes('no-new-privileges:true')||h.Memory!==(proxy?128:database?768:384)*1024*1024||h.NanoCpus!==(proxy?250000000:500000000)||h.PidsLimit!==(proxy?32:128))return false;
  const mounts=c.mounts;
  const volume=(database||role==='storage')?[{Type:'volume',Name:mvpProject+'-'+role,Destination:database?'/var/lib/postgresql/data':'/mnt',RW:true,Driver:'local'}]:[];
  const binds=database?[[m.bootstrap.source,'/docker-entrypoint-initdb.d/migrate.sh'],[m.bootstrap.postinitSource,'/etc/postgresql.schema.sql']]:proxy?[[m.proxy.source,'/proxy.mjs']]:role==='kong'?[[convergenceRoot+'/operations/productive-memory/mvp-01/physical/kong.yml','/home/kong/kong.yml']]:[];
  if(proxy&&(!h.ReadonlyRootfs||c.user!=='1000:1000'||JSON.stringify(h.CapDrop)!==JSON.stringify(['ALL'])))return false;
  // Kong may use an env-rendered public configuration and therefore no bind.
  if(role==='kong'&&mounts.length===0)return true;
  return mounts.length===volume.length+binds.length&&volume.every(v=>mounts.some(a=>Object.entries(v).every(([k,x])=>a[k]===x)))&&binds.every(([Source,Destination])=>mounts.some(a=>a.Type==='bind'&&mvpBindSourceMatches(a.Source,Source)&&a.Destination===Destination&&a.RW===false));
 }catch{return false;}
}
export function mvpPhysicalGate(m,s){
 try{
  if(!m||!s||s.engineId!==m.engineId||s.containers.length!==7)throw Error();
  for(const [n,internal,members] of [[s.backend,true,[...m.containers.map(c=>c.id),m.proxy.id]],[s.ingress,false,[m.proxy.id]]]){
   const planned=internal?m.network:m.ingress;
   if(n.Id!==planned.id||n.Name!==planned.name||n.Driver!=='bridge'||n.Internal!==internal||n.EnableIPv6!==false||n.Labels?.['com.supabase.cli.project']!==mvpProject||n.Options?.['com.docker.network.bridge.host_binding_ipv4']!=='127.0.0.1'||
    JSON.stringify(Object.keys(n.Containers??{}).sort())!==JSON.stringify(members.sort()))throw Error();
  }
  for(const p of [...m.containers,{...m.proxy,role:'proxy'}]){
   const c=s.containers.find(c=>c.id===p.id),proxy=p.role==='proxy';
   if(!c||c.name!=='/'+p.name||c.image!==p.image||!c.running||c.paused||c.labels?.['com.supabase.cli.project']!==mvpProject||!mvpContainerGate(c,p.role,m)||
    ![m.network.name,...(proxy?[m.ingress.name]:[])].includes(c.host.NetworkMode)||Object.keys(c.networks).length!==(proxy?2:1)||c.networks[m.network.name]?.NetworkID!==m.network.id||proxy&&c.networks[m.ingress.name]?.NetworkID!==m.ingress.id)throw Error();
   const expected=proxy?[{key:'15432/tcp',HostIp:'127.0.0.1',HostPort:'59652'},{key:'18000/tcp',HostIp:'127.0.0.1',HostPort:'59651'},{key:'18025/tcp',HostIp:'127.0.0.1',HostPort:'59654'}]:[];
   if([c.host.PortBindings,c.ports].some(p=>JSON.stringify(mvpBindings(p))!==JSON.stringify(expected)))throw Error();
  }
  if(s.volumes.length!==2||s.volumes.some(v=>!m.volumes.includes(v.Name)||v.Driver!=='local'||Object.keys(v.Options??{}).length||v.Labels?.['com.supabase.cli.project']!==mvpProject||v.consumers.length!==1||!m.containers.some(c=>c.id===v.consumers[0]&&v.Name===mvpProject+'-'+c.role)))throw Error();
  return {pass:true};
 }catch{return {pass:false,errors:['MVP_PHYSICAL_BINDING_UNAVAILABLE']};}
}
export async function loadMvpRuntime(){
 const {readFileSync,lstatSync,realpathSync,existsSync,readdirSync}=await import('node:fs');const {createHash}=await import('node:crypto');
 const hash=raw=>createHash('sha256').update(raw).digest('hex');
 try{
  if(process.cwd()!==convergenceRoot||realpathSync(process.cwd())!==convergenceRoot||process.env.NODE_ENV==='production'||process.env.VERCEL||process.env.VERCEL_ENV||process.env.VERCEL_PROJECT_ID||['.env','.env.local','.env.development','.env.development.local'].some(p=>existsSync(p)))throw Error();
  const file=convergenceRoot+'/operations/productive-memory/mvp-01/physical/runtime-manifest.json';
  if(!existsSync(file))throw Error('PHYSICAL_RESOURCE_MANIFEST_REQUIRED');
  const publicFile=p=>{const s=lstatSync(p);if(!s.isFile()||s.isSymbolicLink()||realpathSync(p)!==p)throw Error();return readFileSync(p);};
  const m=JSON.parse(publicFile(file));
  if(!/^\/private\/tmp\/digitap-mvp01-homolog-20261210-[a-zA-Z0-9_-]+\/$/.test(m.privateRoot)||realpathSync(m.privateRoot)+'/'!==m.privateRoot)throw Error();
  const dir=lstatSync(m.privateRoot);if(!dir.isDirectory()||(dir.mode&0o777)!==0o700||dir.uid!==process.getuid())throw Error();
  const privateFile=p=>{if(!p.startsWith(m.privateRoot))throw Error();const s=lstatSync(p);if((s.mode&0o777)!==0o600||s.uid!==process.getuid())throw Error();return publicFile(p);};
  // Secrecy admission precedes all Docker, listener and PostgreSQL inspection.
  const secrecy=publicFile(m.nativeSecrecy.receipt);if(hash(secrecy)!==m.nativeSecrecy.sha256)throw Error();
  const receipt=JSON.parse(secrecy),markersRaw=privateFile(m.nativeSecrecy.markersSource);if(hash(markersRaw)!==m.nativeSecrecy.markersSha256||receipt.patchedSha256!==m.bootstrap.sha256)throw Error();
  const {admitNativeReceipt}=await import('../../mvp-01/physical/bootstrap/admission-gate.mjs');
  const markerValues=JSON.parse(markersRaw);
  admitNativeReceipt(receipt,{privateRoot:m.privateRoot,markerValues});
  const raw=privateFile(m.privateRoot+'app-env.private.json');if(hash(raw)!==m.envSha256)throw Error();const local=JSON.parse(raw);
  if(!Array.isArray(markerValues)||[local.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,local.SUPABASE_SECRET_KEY,decodeURIComponent(new URL(local.SUPABASE_DB_URL).password)].some(secret=>!markerValues.includes(secret)))throw Error();
  if((lstatSync(m.bootstrap.source).mode&0o777)!==0o755)throw Error();
  if(!mvpConnectionGate(m,local,process.cwd()).pass||hash(publicFile(m.proxy.source))!==m.proxy.sha256||hash(publicFile(m.bootstrap.source))!==m.bootstrap.sha256||hash(publicFile(m.bootstrap.postinitSource))!==m.bootstrap.postinitSha256||(lstatSync(m.bootstrap.postinitSource).mode&0o777)!==0o644)throw Error();
  const docker=args=>execFileSync('docker',['--context','desktop-linux',...args],{encoding:'utf8',timeout:10000,stdio:['ignore','pipe','pipe']});
  if(JSON.parse(docker(['context','inspect','desktop-linux']))[0]?.Endpoints?.docker?.Host!=='unix://'+process.env.HOME+'/.docker/run/docker.sock')throw Error();
  const fmt='{"id":{{json .Id}},"name":{{json .Name}},"image":{{json .Image}},"user":{{json .Config.User}},"running":{{json .State.Running}},"paused":{{json .State.Paused}},"labels":{{json .Config.Labels}},"host":{{json .HostConfig}},"ports":{{json .NetworkSettings.Ports}},"networks":{{json .NetworkSettings.Networks}},"mounts":{{json .Mounts}}}';
  const snapshot={engineId:docker(['info','--format','{{.ID}}']).trim(),containers:docker(['inspect','--format',fmt,...m.containers.map(c=>c.id),m.proxy.id]).trim().split('\n').map(JSON.parse),backend:JSON.parse(docker(['network','inspect',m.network.id]))[0],ingress:JSON.parse(docker(['network','inspect',m.ingress.id]))[0],volumes:m.volumes.map(name=>({...JSON.parse(docker(['volume','inspect',name]))[0],consumers:docker(['ps','-aq','--no-trunc','--filter','volume='+name]).trim().split(/\s+/).filter(Boolean)}))};
  if(!mvpPhysicalGate(m,snapshot).pass)throw Error();
  const selected=['59651','59652','59654'],addresses=new Set();for(const values of Object.values(networkInterfaces()))for(const e of values??[])if(!e.internal)addresses.add(e.address+(e.family==='IPv6'&&e.scopeid?'%'+e.scopeid:''));
  const results=await Promise.all(selected.flatMap(port=>[{port,scope:'local-v4',host:'127.0.0.1'},{port,scope:'local-v6-unpublished',host:'::1'},...[...addresses].map(host=>({port,scope:'own-host-non-loopback',host}))]).map(async r=>({...r,outcome:await connect(r.host,r.port)})));
  const listeners=parseHostListeners(execFileSync('/usr/sbin/lsof',['-nP',...selected.map(p=>'-iTCP:'+p),'-sTCP:LISTEN','-Fpn'],{encoding:'utf8',timeout:10000,stdio:['ignore','pipe','pipe']}));
  if(!convergenceProbeGate(listeners,results,selected))throw Error();
  const files=readdirSync(convergenceRoot+'/supabase/migrations').filter(p=>p.endsWith('.sql')).sort(),inventory=files.map(p=>p+' '+hash(readFileSync(convergenceRoot+'/supabase/migrations/'+p))+'\n').join('');
  if(files.length!==26||hash(inventory)!=='b94e1e24c5125d94e2a948e05c490ab42469072f0dd7832a45b7f294240f1a69')throw Error();
  const {default:pg}=await import('pg'),client=new pg.Client({connectionString:local.SUPABASE_DB_URL,connectionTimeoutMillis:3000,statement_timeout:3000});
  try{await client.connect();const applied=(await client.query('select version::text from supabase_migrations.schema_migrations order by version')).rows.map(r=>r.version);if(!migrationDrift(applied,files).pass)throw Error();}finally{await client.end().catch(()=>{});}
  return {manifest:m,local};
 }catch(error){throw Error(error?.message==='PHYSICAL_RESOURCE_MANIFEST_REQUIRED'?'PHYSICAL_RESOURCE_MANIFEST_REQUIRED':'MVP_RUNTIME_UNAVAILABLE');}
}
