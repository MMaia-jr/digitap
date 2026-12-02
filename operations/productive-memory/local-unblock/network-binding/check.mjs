import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {networkInterfaces} from 'node:os';
import {createConnection} from 'node:net';
import {pathToFileURL} from 'node:url';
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
export async function probes(selectedPorts=['57651','57652','57654']){
 assert(Array.isArray(selectedPorts)&&selectedPorts.length>0&&selectedPorts.every(p=>['57651','57652','57654','57653','57656'].includes(p)),'Ports must belong to the approved main or lab contracts');
 const negative=new Set(['::1']);let nonLoopback=0;
 for(const entries of Object.values(networkInterfaces()))for(const e of entries??[])if(!e.internal){negative.add(e.address+(e.family==='IPv6'&&e.scopeid?'%'+e.scopeid:''));nonLoopback++;}
 const results=[];
 for(const port of selectedPorts){
  results.push({scope:'local-v4',port,outcome:await connect('127.0.0.1',port),expected:'CONNECTED'});
  for(const address of negative)results.push({scope:address==='::1'?'local-v6-unpublished':'own-host-non-loopback',port,outcome:await connect(address,port),expected:'REFUSED_OR_UNREACHABLE'});
 }
 const pass=nonLoopback>0&&results.every(r=>r.expected==='CONNECTED'?r.outcome==='CONNECTED':['ECONNREFUSED','ENETUNREACH','EHOSTUNREACH'].includes(r.outcome));
 return {pass,nonLoopbackAddresses:nonLoopback,results,limits:'Only own-host addresses/three fixed ports; no off-host/LAN-device test. TIMEOUT is inconclusive and fails this gate. No authentication or payload sent.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 assert(['--inspect','--verify','--before-db-start','--accept-receipt'].includes(process.argv[2]));
 if(process.argv[2]==='--accept-receipt'){
  const {readFileSync}=await import('node:fs');const gate=closureGate(JSON.parse(readFileSync(process.argv[3],'utf8')));console.log(JSON.stringify(gate));if(!gate.pass)process.exitCode=1;
 }else{
 const snapshot=inspect(),result=boundary(snapshot);
 const output={...result,snapshot,scope:'NETWORK_BOUNDARY_AND_VOLUME_ONLY',volumeSafety:volumeSafety(snapshot.databaseConsumers,process.argv[2]==='--before-db-start')};
 if(process.argv[2]==='--before-db-start'){output.beforeStart=databaseStartGate(snapshot);output.pass=output.beforeStart.pass;}else{output.pass=output.pass&&output.volumeSafety.pass;}
 if(output.pass&&process.argv[2]==='--verify'){output.probes=await probes();output.pass=output.pass&&output.probes.pass;}
 console.log(JSON.stringify(output,null,2));if(!output.pass)process.exitCode=1;
 }
}
