// Prepared executor: importing is read-only. Requires a NEW explicit human grant.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,lstatSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {waitReady,writePrivate} from './gate.mjs';
process.umask(0o077);
export const ids=Object.freeze({mail:'9b5294a8a7a001c1d69500f09231dac7e718fcb08e55d9ad2fe52453c93c33e7',proxy:'f73a32c536098df875bdabaf33be2479d7157795b1687621eb73a8e8da98604e'});
const consumed='65a0d5158686e8ebbd04c28c57036e0643f1066c58e2b4c695b51d0f6836769c';
const directory=fileURLToPath(new URL('.',import.meta.url));
const physical=fileURLToPath(new URL('../../',import.meta.url));
const ns='digitap-mvp01-homolog-20261210';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function admitContainer(role,current,expected){
 assert.equal(current.id,ids[role]);assert.equal(current.name,'/'+ns+'-'+role);assert.equal(current.running,false);assert.equal(current.image,expected.image);
 assert.equal(current.labels['com.supabase.cli.project'],ns);
 assert.deepEqual(current.host,expected.host);assert.deepEqual(current.mounts,expected.mounts);
 assert.deepEqual(Object.keys(current.networks).sort(),Object.keys(expected.networks).sort());
 for(const [name,value] of Object.entries(current.networks))assert.equal(value.NetworkID,expected.networks[name].NetworkID);
 if(role==='proxy')assert.deepEqual(current.host.PortBindings,{'15432/tcp':[{HostIp:'127.0.0.1',HostPort:'59652'}],'18000/tcp':[{HostIp:'127.0.0.1',HostPort:'59651'}],'18025/tcp':[{HostIp:'127.0.0.1',HostPort:'59654'}]});
 else assert.equal(Object.keys(current.host.PortBindings??{}).length,0);
 assert.equal(current.host.Privileged,false);assert.notEqual(current.host.NetworkMode,'host');assert.deepEqual(current.host.Dns,['127.0.0.1']);
}
const format='{"id":{{json .Id}},"name":{{json .Name}},"image":{{json .Image}},"running":{{json .State.Running}},"labels":{{json .Config.Labels}},"host":{{json .HostConfig}},"ports":{{json .NetworkSettings.Ports}},"networks":{{json .NetworkSettings.Networks}},"mounts":{{json .Mounts}}}';
function overlapsPlanned(cidr){
 const [ip,bits]=cidr.split('/'),parts=ip.split('.').map(Number),prefix=bits===undefined?parts.length*8:Number(bits);
 assert.ok(parts.length>=1&&parts.length<=4&&parts.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&Number.isInteger(prefix)&&prefix>=0&&prefix<=32,'ROUTE_UNPARSEABLE');
 const value=[...parts,...Array(4-parts.length).fill(0)].reduce((v,n)=>v*256+n,0);
 const size=2**(32-prefix),start=Math.floor(value/size)*size,end=start+size-1;
 return [3232296960,3232297216].some(network=>start<=network+255&&end>=network);
}
export function admitHostRoutes(text){
 assert.ok(text.includes('Destination')&&/^default\s/m.test(text),'ROUTE_EVIDENCE_MISSING');
 for(const line of text.split('\n')){const dest=line.trim().split(/\s+/)[0];if(/^\d/.test(dest)&&dest!=='0/0'&&dest!=='0.0.0.0/0')assert.equal(overlapsPlanned(dest),false,'LAN_VPN_SUBNET_COLLISION');}
}
export async function stopPreserved(role,{inspect,expectedImage,logs,saveLog,stop,running}){
 const c=inspect();assert.equal(c.id,ids[role]);assert.equal(c.name,'/'+ns+'-'+role);assert.equal(c.image,expectedImage);assert.equal(c.labels['com.supabase.cli.project'],ns);
 let logsCollected=false;
 try{saveLog(logs());logsCollected=true;}catch{/* Diagnostics failure must never skip rollback. */}
 stop();assert.equal(running(),false);return{role,stopped:true,logsCollected};
}
export function finalizeRecord(record,{checkPorts,checkPrior,save}){
 try{record.portsReleased=checkPorts();record.otherContainersUnchanged=checkPrior();if(!record.portsReleased||!record.otherContainersUnchanged)record.status='PRESERVATION_BLOCKED';}
 catch{record.status='PRESERVATION_BLOCKED';record.finalObserver='FAILED';}
 finally{record.finishedAt=new Date().toISOString();save(record);}
}
export async function run(authorizedHash){
 if(!/^[a-f0-9]{64}$/.test(authorizedHash??'')||authorizedHash===consumed)throw Error('NEW_AUTHORIZATION_REQUIRED');
 const manifestBytes=readFileSync(directory+'manifest.json');assert.equal(sha(manifestBytes),authorizedHash,'ADDITIVE_HASH');
 const manifest=JSON.parse(manifestBytes);
 // Manifest paths are relative to Megazord. Derive from the fixed physical prefix.
 const marker='/operations/megazord-01/';const repo=physical.slice(0,physical.indexOf(marker));
 for(const entry of manifest.files){assert.ok(!entry.path.includes('..')&&!entry.path.startsWith('/'));const path=repo+'/'+entry.path;assert.ok(!lstatSync(path).isSymbolicLink());assert.equal(sha(readFileSync(path)),entry.sha256,'INPUT_DRIFT');}
 const old=JSON.parse(readFileSync(physical+'execution/ingress.json'));
 const pre=JSON.parse(readFileSync(physical+'execution/preflight.json'));
 const protectedRoot='/private/tmp/digitap-mvp01-homolog-20261210-run01';
 assert.equal(lstatSync(protectedRoot).mode&0o777,0o700);assert.ok(!lstatSync(protectedRoot).isSymbolicLink());
 const output=protectedRoot+'/ingress-recovery01';assert.equal(existsSync(output),false,'SINGLE_ATTEMPT_ALREADY_USED');
 function call(argv,timeout=4000){const r=spawnSync(argv[0],argv.slice(1),{encoding:'utf8',timeout,maxBuffer:1024*1024});return r;}
 function docker(args,timeout){const r=call(['docker',...args],timeout);if(r.status!==0)throw Error('DOCKER_COMMAND_FAILED');return r.stdout.trim();}
 const inspect=id=>JSON.parse(docker(['inspect','--format',format,id]));
 assert.equal(docker(['info','--format','{{.ID}}']),pre.engine.id);
 const git=call(['git','-C',repo,'rev-parse','HEAD']);assert.equal(git.status,0);assert.equal(git.stdout.trim(),'f90ad06eb22240f1c58187021898c7c2d4324ad2');
 const baseline=docker(['ps','-a','--format','{{.ID}} {{.Names}} {{.Image}} {{.State}}']);
 const hostRoutes=call(['/usr/sbin/netstat','-rn','-f','inet']);assert.equal(hostRoutes.status,0);admitHostRoutes(hostRoutes.stdout);
 const allNetIds=docker(['network','ls','-q']).split('\n');
 const allNetworks=JSON.parse(docker(['network','inspect',...allNetIds]));
 for(const n of allNetworks)if(!old.networks.some(own=>own.id===n.Id))for(const range of n.IPAM?.Config??[])if(range.Subnet&&!range.Subnet.includes(':'))assert.equal(overlapsPlanned(range.Subnet),false,'DOCKER_SUBNET_COLLISION');
 const engineMemory=Number(docker(['info','--format','{{.MemTotal}}']));
 const usage=docker(['stats','--no-stream','--format','{{.MemUsage}}']).split('\n').filter(Boolean);
 const used=usage.reduce((total,line)=>{const m=line.split('/')[0].trim().match(/^([0-9.]+)(B|KiB|MiB|GiB)$/);assert.ok(m,'MEMORY_EVIDENCE');return total+Number(m[1])*({B:1,KiB:1024,MiB:1024**2,GiB:1024**3}[m[2]]);},0);
 assert.ok(Number.isFinite(engineMemory)&&engineMemory-used>=4*1024**3,'DOCKER_RESERVE');
 for(const role of ['mail','proxy'])admitContainer(role,inspect(ids[role]),old.observed.find(x=>x.role===role).inspection);
 const members=docker(['ps','-aq','--no-trunc','--filter','label=com.supabase.cli.project='+ns]).split('\n').sort();assert.deepEqual(members,[ids.mail,ids.proxy].sort());
 for(const [i,network] of old.networks.entries()){
  const n=JSON.parse(docker(['network','inspect',network.id]))[0];assert.equal(n.Id,network.id);assert.equal(n.Name,network.name);assert.equal(n.Internal,i===0);assert.equal(n.EnableIPv6,false);assert.equal(n.Labels['com.supabase.cli.project'],ns);assert.equal(n.IPAM.Config[0].Subnet,i===0?'192.168.240.0/24':'192.168.241.0/24');assert.equal(n.Options['com.docker.network.bridge.host_binding_ipv4'],'127.0.0.1');assert.equal(Object.keys(n.Containers??{}).length,0);
 }
 const ports=call(['lsof','-nP','-iTCP:3215','-iTCP:59651','-iTCP:59652','-iTCP:59654','-sTCP:LISTEN']);assert.equal(ports.status,1);assert.equal(ports.stdout,'');assert.equal(ports.stderr,'');
 // No DB/browser is started. Reserve criteria remain conservative for this short probe.
 const pressure=call(['memory_pressure','-Q']);const free=Number(pressure.stdout.match(/free percentage:\s*(\d+)%/)?.[1]);assert.ok(pressure.status===0&&free>=35);
 const disk=call(['df','-Pk',repo]);assert.ok(disk.status===0&&Number(disk.stdout.trim().split('\n').at(-1).trim().split(/\s+/)[3])>=4*1024*1024);
 mkdirSync(output,{mode:0o700});
 const record={version:1,status:'RUNNING',authorizedAddendum:authorizedHash,consumedOriginal:consumed,attempts:[],rollback:[],physicalSafety:'NOT_FULLY_HOMOLOGATED',startedAt:new Date().toISOString()};
 const save=()=>writePrivate(output+'/result.json',JSON.stringify(record,null,2)+'\n');
 const started=[];let interrupted=false;const signal=()=>{interrupted=true;};process.once('SIGINT',signal);process.once('SIGTERM',signal);
 const until=Date.now()+45000;const budget=()=>{if(interrupted||Date.now()>=until)throw Error('SESSION_STOP');};
 try{
  for(const role of ['mail','proxy']){budget();admitContainer(role,inspect(ids[role]),old.observed.find(x=>x.role===role).inspection);started.push(role);docker(['start',ids[role]]);}
  const p=inspect(ids.proxy);assert.equal(p.running,true);assert.deepEqual(p.ports,p.host.PortBindings);
  // Probe runs inside SAME proxy network namespace, using the SAME allowlisted DNS/IPv4/HTTP code.
  const readiness=await waitReady(async()=>{budget();const r=call(['docker','exec',ids.proxy,'node','/proxy.mjs','--probe-mail'],7500);if(r.status!==0)return{event:'PROBE_FAILED'};try{return JSON.parse(r.stdout);}catch{return{event:'PROBE_FAILED'};}});
  record.backend=readiness;save();if(!readiness.ready)throw Error('BACKEND_PROBE_FAILED');
  budget();const request=call(['/usr/bin/curl','--noproxy','*','--connect-timeout','2','--max-time','5','--silent','--output','/dev/null','--write-out','%{http_code}','http://127.0.0.1:59654/'],6000);
  record.host={exit:request.status,http:request.stdout.trim()};if(request.status!==0||record.host.http!=='200')throw Error('HOST_HTTP_FAILED');
  record.status='DIAGNOSTIC_HTTP_PASS'; // NOT full ingress/isolation, bootstrap, application or product acceptance.
 }catch(e){record.status='FAIL';record.failure=['SESSION_STOP','BACKEND_PROBE_FAILED','HOST_HTTP_FAILED'].includes(e.message)?e.message:'RESOURCE_OR_COMMAND_FAILURE';}
 finally{
  for(const role of [...started].reverse()){
   try{record.rollback.push(await stopPreserved(role,{
    inspect:()=>inspect(ids[role]),expectedImage:old.observed.find(x=>x.role===role).inspection.image,
    logs:()=>{const r=call(['docker','logs','--tail','100',ids[role]]);if(r.status!==0)throw Error('LOG_COLLECTION_FAILED');return(r.stdout??'')+(r.stderr??'');},
    saveLog:body=>writePrivate(output+'/'+role+'.private.log',body),
    stop:()=>docker(['stop','-t','5',ids[role]],8000),running:()=>inspect(ids[role]).running
   }));
   }catch{record.rollback.push({role,stopped:false});record.status='ROLLBACK_BLOCKED';}
  }
  try{finalizeRecord(record,{
   checkPorts:()=>{const ports=call(['lsof','-nP','-iTCP:59651','-iTCP:59652','-iTCP:59654','-sTCP:LISTEN']);return ports.status===1&&ports.stdout===''&&ports.stderr==='';},
   checkPrior:()=>docker(['ps','-a','--format','{{.ID}} {{.Names}} {{.Image}} {{.State}}'])===baseline,
   save:()=>save()
  });}finally{process.removeListener('SIGINT',signal);process.removeListener('SIGTERM',signal);}
 }
 return{status:record.status,backend:record.backend,host:record.host,rollback:record.rollback,portsReleased:record.portsReleased,privateEvidence:output};
}
export const exitForStatus=status=>status==='DIAGNOSTIC_HTTP_PASS'?0:1;
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const result=await run(process.argv[2]?.replace(/^--authorized-addendum=/,''));console.log(JSON.stringify(result));process.exitCode=exitForStatus(result.status);}catch{console.error('RECOVERY_ADMISSION_BLOCKED');process.exitCode=1;}
}
