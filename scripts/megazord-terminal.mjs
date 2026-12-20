// SPDX-License-Identifier: AGPL-3.0-only
// Run only from the normal macOS Terminal. Importing this file does no I/O.
import http from 'node:http';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,realpathSync,statSync,lstatSync,readdirSync,openSync,closeSync,constants,statfsSync} from 'node:fs';
import {resolve,relative,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const OWNER='digitap.megazord.owner',HEAD='27713f0f2899755e30c7518cf460e8ef97b34fab';
const hex=/^[a-f0-9]{64}$/,runPattern=/^mz-[a-f0-9]{32}$/;
const fail=code=>{throw Object.assign(new Error(code),{code});};
const hash=b=>createHash('sha256').update(b).digest('hex');
const within=(root,p)=>{const r=relative(root,p);return r===''||r!=='..'&&!r.startsWith('../')&&!r.startsWith('/');};
const idOf=x=>x?.Id??x?.ID;
const labels=x=>x?.Config?.Labels??x?.Labels??{};
export function writeBoundaryFailure(res,error,method,path,s){
 let absent=false,container;
 if(error.code==='OBJECT_NOT_CREATED'){
  // Only the existing admission rule may establish a scoped not-created result.
  try{admit(method,path,{},s);}catch(actual){absent=actual.code==='OBJECT_NOT_CREATED';}
  if(absent)container=new URL(path,'http://docker').pathname.replace(/^\/v\d+\.\d+/,'').match(/^\/containers\/([^/]+)\/json$/)?.[1];
 }
 const message=container?'No such container: '+container:'MEGAZORD Docker boundary denied';
 return res.writeHead(absent?404:403,{'Content-Type':'application/json'}).end(JSON.stringify({message}));
}
export function canonicalPath(path,s){return path.replace(/(\/containers\/|\/networks\/)([^/?]+)/,(whole,prefix,ref)=>prefix+(s.names.get(ref)??ref));}
export function newState({run,token,root,images=[]}){
 if(!runPattern.test(run)||!hex.test(token)||!root?.startsWith('/'))fail('INVALID_STATE');
 return {run,token,root,images:new Map(images.map(x=>typeof x==='string'?[x,x]:[x.ref,x.id])),containers:new Set(),volumes:new Set(),networks:new Set(),execs:new Set(),names:new Map()};
}
function ownRef(s,kind,ref){const id=s.names.get(ref)??ref;if(!s[kind].has(id))fail('FOREIGN_RESOURCE');return id;}
function scopedName(s,name){if(typeof name!=='string'||!name.endsWith(s.run)||!/^[a-zA-Z0-9_.-]+$/.test(name))fail('FOREIGN_NAME');return name;}
function mount(s,source){
 if(s.volumes.has(source))return;
 if(!source.startsWith('/')||!within(s.root,realpathSync(source)))fail('FOREIGN_MOUNT');
}
export function admit(method,path,body,s){
 const u=new URL(path,'http://docker'),p=u.pathname.replace(/^\/v\d+\.\d+/,''),b=structuredClone(body??{});
 if(method==='GET'||method==='HEAD'){
  if(['/_ping','/version','/info','/system/df','/containers/json','/volumes','/networks','/images/json'].includes(p))return b;
  if(p.startsWith('/images/')&&p.endsWith('/json')){if(!s.images.has(decodeURIComponent(p.slice(8,-5))))fail('IMAGE_NOT_INSTALLED');return b;}
 }
 if(method==='POST'&&p==='/containers/create'){
  scopedName(s,u.searchParams.get('name'));if(!s.images.has(b.Image))fail('IMAGE_NOT_INSTALLED');b.Image=s.images.get(b.Image);
  const h=b.HostConfig??{};
  if(h.PublishAllPorts||h.Links?.length||h.UTSMode==='host'||h.CgroupnsMode==='host'||h.DeviceCgroupRules?.length)fail('UNSAFE_CONTAINER');
  if(!h.NetworkMode){if(s.networks.size!==1)fail('OWN_NETWORK_REQUIRED');h.NetworkMode=[...s.networks][0];}
  if(['bridge','default'].includes(h.NetworkMode))fail('OWN_NETWORK_REQUIRED');
  if(h.Privileged||h.Devices?.length||h.DeviceRequests?.length||h.VolumesFrom?.length||h.CapAdd?.length||['host','container'].some(x=>(h.NetworkMode??'').startsWith(x))||h.PidMode||h.IpcMode&&!['private','none'].includes(h.IpcMode)||h.UsernsMode==='host'||h.SecurityOpt?.some(x=>/unconfined/.test(x)))fail('UNSAFE_CONTAINER');
  for(const bind of h.Binds??[]){const parts=bind.split(':');if(parts.length<2||parts.length>3||parts[2]&&!['ro','rw'].includes(parts[2]))fail('INVALID_MOUNT');mount(s,parts[0]);}
  for(const m of h.Mounts??[]){if(m.Type==='tmpfs')continue;if(!['bind','volume'].includes(m.Type)||!m.Source)fail('UNSAFE_MOUNT');mount(s,m.Source);}
  if(Object.keys(b.Volumes??{}).length)fail('ANONYMOUS_VOLUME');
  for(const bindings of Object.values(h.PortBindings??{}))for(const binding of bindings){if(!/^\d+$/.test(binding.HostPort)||![59850,59851,59852].includes(Number(binding.HostPort)))fail('INVALID_PORT');binding.HostIp='127.0.0.1';}
  if(h.NetworkMode&&!['bridge','default','none'].includes(h.NetworkMode))h.NetworkMode=ownRef(s,'networks',h.NetworkMode);
  if(b.NetworkingConfig?.EndpointsConfig)b.NetworkingConfig.EndpointsConfig=Object.fromEntries(Object.entries(b.NetworkingConfig.EndpointsConfig).map(([network,value])=>[ownRef(s,'networks',network),value]));
  b.Labels={...b.Labels,[OWNER]:s.token};b.HostConfig=h;return b;
 }
 if(method==='POST'&&p==='/volumes/create'){scopedName(s,b.Name);if(b.Driver&&b.Driver!=='local'||Object.keys(b.DriverOpts??{}).length)fail('UNSAFE_VOLUME');b.Labels={...b.Labels,[OWNER]:s.token};return b;}
 if(method==='POST'&&p==='/networks/create'){scopedName(s,b.Name);if(b.Driver&&b.Driver!=='bridge'||Object.keys(b.Options??{}).length||b.ConfigFrom?.Network||b.Ingress)fail('UNSAFE_NETWORK');b.Labels={...b.Labels,[OWNER]:s.token};return b;}
 const remove=p.match(/^\/containers\/([^/]+)$/);if(remove&&method==='DELETE'){ownRef(s,'containers',remove[1]);return b;}
 const c=p.match(/^\/containers\/([^/]+)\/(json|logs|start|stop|wait|exec|attach|resize)$/);
 if(c){if(method==='GET'&&c[2]==='json'&&!s.containers.has(s.names.get(c[1])??c[1])){scopedName(s,c[1]);fail('OBJECT_NOT_CREATED');}ownRef(s,'containers',decodeURIComponent(c[1]));if(['json','logs'].includes(c[2])&&method!=='GET')fail('METHOD_DENIED');if(['start','stop','wait','exec','resize'].includes(c[2])&&method!=='POST')fail('METHOD_DENIED');return b;}
 const e=p.match(/^\/exec\/([^/]+)\/(start|json|resize)$/);if(e){ownRef(s,'execs',e[1]);if(e[2]==='json'?method!=='GET':method!=='POST')fail('METHOD_DENIED');return b;}
 const n=p.match(/^\/networks\/([^/]+)(?:\/(connect|disconnect))?$/);if(n){if(method==='GET'&&!s.networks.has(s.names.get(n[1])??n[1])){scopedName(s,n[1]);fail('OBJECT_NOT_CREATED');}ownRef(s,'networks',n[1]);if(n[2]){b.Container=ownRef(s,'containers',b.Container);if(method!=='POST')fail('METHOD_DENIED');}else if(method!=='GET')fail('METHOD_DENIED');return b;}
 const v=p.match(/^\/volumes\/([^/]+)$/);if(v){if(method==='GET'&&!s.volumes.has(decodeURIComponent(v[1]))){scopedName(s,decodeURIComponent(v[1]));fail('OBJECT_NOT_CREATED');}ownRef(s,'volumes',decodeURIComponent(v[1]));if(method!=='GET')fail('METHOD_DENIED');return b;}
 fail('DOCKER_OPERATION_DENIED');
}
export function created(kind,result,s,name){
 if(kind==='volume'){if(labels(result)[OWNER]!==s.token||!result.Name?.endsWith(s.run))fail('VOLUME_CREATION_NOT_PROVEN');s.volumes.add(result.Name);return;}
 const id=idOf(result);if(!hex.test(id))fail('INVALID_CREATED_ID');
 const collection={container:'containers',network:'networks',exec:'execs'}[kind];if(!collection)fail('INVALID_RESOURCE_KIND');s[collection].add(id);if(name)s.names.set(name,id);
}
export function filterList(kind,value,s){
 if(kind==='volumes')return {...value,Volumes:(value.Volumes??[]).filter(x=>s.volumes.has(x.Name)&&labels(x)[OWNER]===s.token)};
 return value.filter(x=>s[kind].has(idOf(x)));
}
export function rollbackRequests(s,inspections){
 const output=[];
 for(const id of s.containers){const c=inspections.find(x=>idOf(x)===id);if(!c)continue;if(labels(c)[OWNER]!==s.token)fail('ROLLBACK_OWNERSHIP_LOST');output.push({method:'POST',path:'/containers/'+id+'/stop?t=10'});}
 // Volumes have mutable names, not immutable IDs. Never delete or prune them.
 return output;
}
export function makePlan({head,digest,snapshot,run,at=Date.now()}){
 if(!runPattern.test(run))fail('INVALID_RUN');
 return {version:1,readOnly:true,head,digest,run,at,engine:snapshot.engine,resources:{project:run,services:['official postgres','official GoTrue','PostgREST','Kong','Storage','image helper'],containers:'official Supabase CLI, suffixed '+run,volumes:'marked per execution; retained on rollback',ports:[59851,59852,59850]},capacity:{memory:snapshot.memory,hostDiskFree:snapshot.disk,vmDiskFree:null},images:snapshot.images,collisions:snapshot.collisions,portsFree:snapshot.portsFree,ready:head===HEAD&&!snapshot.collisions.length&&snapshot.portsFree&&snapshot.memory>=4*1024**3&&snapshot.disk>=4*1024**3};
}
export function checkPlan(old,current,now=Date.now()){
 if(old.version!==1||old.ready!==true||!Number.isSafeInteger(old.at)||now<old.at||now-old.at>900000||old.run!==current.run||old.engine!==current.engine||old.head!==current.head||old.digest!==current.digest||!current.ready||JSON.stringify(old.images)!==JSON.stringify(current.images))fail('PLAN_STALE_OR_DRIFTED');
}
export function receipt({state,phase,resources={},checks=[]}){const clean={};for(const kind of ['containers','networks','volumes'])clean[kind]=(resources[kind]??[]).filter(x=>typeof x==='string'&&(kind==='volumes'?/^[a-zA-Z0-9_.-]{1,160}$/.test(x):hex.test(x)));return {version:1,state:/^[A-Z0-9_]{1,80}$/.test(state)?state:'BLOCKED',phase:/^[a-z-]{1,80}$/.test(phase)?phase:'unknown',resources:clean,checks:checks.map(x=>({property:/^[a-zA-Z0-9_]{1,100}$/.test(x.property)?x.property:'unknown',state:['PASS','FAIL','BLOCKED'].includes(x.state)?x.state:'BLOCKED'})),physicalBrowser:'NOT_RUN',humanAcceptance:'NOT_RUN'};}
function resources(s){return {containers:[...s.containers],volumes:[...s.volumes],networks:[...s.networks]};}
function save(path,value){writeFileSync(path,JSON.stringify(value,null,2)+'\n',{mode:0o600});}
function diagnosticText(value,known=[]){
 let text=value.replace(/\x1b\[[0-9;]*[A-Za-z]/g,'');
 for(const secret of known.filter(x=>typeof x==='string'&&x.length>=4).sort((a,b)=>b.length-a.length))text=text.split(secret).join('[REDACTED]');
 return text
  .replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?-----END [^-]*PRIVATE KEY-----/g,'[REDACTED PRIVATE KEY]')
  .replace(/\b(?:sb_secret_|sb_publishable_)[a-zA-Z0-9_-]+/g,'[REDACTED KEY]')
  .replace(/\beyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g,'[REDACTED JWT]')
  .replace(/\bBearer\s+[^\s"']+/gi,'Bearer [REDACTED]')
  .replace(/\b((?:postgres(?:ql)?|https?):\/\/)[^\s/]+@/gi,'$1[REDACTED]@')
  .replace(/([?&](?:token|password|secret|key|signature|api_key)=)[^&\s"']*/gi,'$1[REDACTED]')
  .replace(/((?:["']?[\w.-]*(?:password|passwd|secret|token|api.?key|service.?role.?key|publishable.?key|anon.?key|database.?url|db.?url)[\w.-]*["']?)\s*[:=]\s*)(?:"[^"\n]*"|'[^'\n]*'|[^\s,}\n]+)/gi,'$1[REDACTED]');
}
export async function child(bin,args,cwd,env,timeout=600000,captureFailure=false,diagnostic){
 return new Promise((ok,no)=>{
  const p=spawn(bin,args,{cwd,env,detached:true,stdio:['ignore','pipe','pipe']});
  const chunks=[],outLog=[],errLog=[];let outBytes=0,errBytes=0,settled=false,timedOut=false,overLimit=false,hardTimer;
  const logLimit=65536,outputLimit=8*1024**2;
  const known=[...(diagnostic?.redact??[]),...Object.entries(env).filter(([k])=>/password|secret|token|key|database_url|db_url/i.test(k)).map(([,v])=>v)];
  const terminate=()=>{try{process.kill(-p.pid,'SIGTERM');}catch{/* own process group already exited */}};
  function finish(code,signal,spawnCode=null){
   if(settled)return;settled=true;clearTimeout(timer);clearTimeout(hardTimer);
   const reason=timedOut?'timeout':overLimit?'output_limit':spawnCode?'spawn':code===0?'success':'exit';
   const details={version:1,label:diagnostic?.label??'child',executable:bin.split('/').pop(),exitCode:code??null,signal:signal??null,spawnCode,reason,stdoutBytes:outBytes,stderrBytes:errBytes,stdoutTruncated:outBytes>logLimit,stderrTruncated:errBytes>logLimit,
    stdout:outBytes>logLimit?'[OUTPUT OMITTED: LIMIT]':diagnosticText(Buffer.concat(outLog).toString(),known),stderr:errBytes>logLimit?'[OUTPUT OMITTED: LIMIT]':diagnosticText(Buffer.concat(errLog).toString(),known)};
   let diagnosticLog=null,writeFailed=false;
   if(diagnostic){try{writeFileSync(diagnostic.path,JSON.stringify(details,null,2)+'\n',{flag:'wx',mode:0o600});diagnosticLog=diagnostic.path;}catch{writeFailed=true;}}
   if(reason==='success'&&!writeFailed){ok(Buffer.concat(chunks).toString());return;}
   const errorCode=writeFailed?'CHILD_DIAGNOSTIC_WRITE_FAILED':timedOut?'CHILD_TIMEOUT':overLimit?'CHILD_OUTPUT_LIMIT':spawnCode?'CHILD_UNAVAILABLE':'CHILD_FAILED';
   no(Object.assign(Error(errorCode),{code:errorCode,exitCode:details.exitCode,signal:details.signal,reason,diagnosticLog,...(captureFailure?{testOutput:Buffer.concat(chunks).toString()}:{} )}));
  }
  const timer=setTimeout(()=>{timedOut=true;terminate();hardTimer=setTimeout(()=>finish(null,null),1000);},timeout);
  p.stdout.on('data',b=>{outBytes+=b.length;if(outBytes<=outputLimit)chunks.push(b);else{overLimit=true;terminate();}if(diagnostic&&outBytes<=logLimit)outLog.push(b);});
  p.stderr.on('data',b=>{errBytes+=b.length;if(diagnostic&&errBytes<=logLimit)errLog.push(b);});
  p.on('error',e=>finish(null,null,/^[A-Z0-9_]+$/.test(e.code??'')?e.code:'SPAWN_ERROR'));
  p.on('close',(code,signal)=>finish(code,signal));
 });
}
function request(socket,method,path,body){return new Promise((ok,no)=>{
 const data=body===undefined?undefined:Buffer.from(JSON.stringify(body));const q=http.request({socketPath:socket,method,path,headers:data?{'content-type':'application/json','content-length':data.length}:{},timeout:15000},r=>{const bs=[];let n=0;r.on('data',b=>{n+=b.length;if(n>16*1024**2)q.destroy();else bs.push(b);});r.on('end',()=>{try{const raw=Buffer.concat(bs).toString();if(r.statusCode>=400)fail('DOCKER_HTTP_'+r.statusCode);ok(raw?JSON.parse(raw):{});}catch(error){no(Object.assign(Error('DOCKER_RESPONSE_FAILED'),{code:error.code??'DOCKER_RESPONSE_FAILED'}));}});});q.on('error',()=>no(Object.assign(Error('DOCKER_UNAVAILABLE'),{code:'DOCKER_UNAVAILABLE'})));q.on('timeout',()=>q.destroy());q.end(data);});}
async function freePorts(){for(const port of [59850,59851,59852]){const free=await new Promise(ok=>{const s=net.createServer();s.once('error',()=>ok(false));s.listen(port,'127.0.0.1',()=>s.close(()=>ok(true)));});if(!free)return false;}return true;}
function source(root){
 const walk=dir=>readdirSync(join(root,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name):e.isFile()?[dir+'/'+e.name]:fail('SOURCE_SYMLINK'));
 if(JSON.parse(readFileSync(join(root,'node_modules/supabase/package.json'),'utf8')).version!=='3.0.0')fail('OFFICIAL_CLI_VERSION_DRIFT');
 const files=['node_modules/supabase/dist/supabase.js',...walk('src'),...walk('public'),'package.json','package-lock.json','scripts/megazord-terminal.mjs','tests/integration/megazord-physical.database.test.ts',...walk('tests/megazord'),...readdirSync(join(root,'supabase/migrations')).filter(x=>x.endsWith('.sql')).sort().map(x=>'supabase/migrations/'+x)];
 return {digest:hash(JSON.stringify(files.map(f=>[f,hash(readFileSync(join(root,f)))]))),migrations:files.filter(x=>x.endsWith('.sql')).map(path=>({path,sha256:hash(readFileSync(join(root,path)))}))};
}
async function snapshot(socket,root,run){
 const [info,cs,vs,ns,images,portsFree]=await Promise.all([request(socket,'GET','/info'),request(socket,'GET','/containers/json?all=1'),request(socket,'GET','/volumes'),request(socket,'GET','/networks'),request(socket,'GET','/images/json'),freePorts()]);
 const f=statfsSync(root);const refs=[];for(const image of images)for(const ref of [image.Id,...image.RepoTags??[],...image.RepoDigests??[]])refs.push({ref,id:image.Id});refs.sort((a,b)=>a.ref.localeCompare(b.ref));
 return {engine:info.ID,memory:info.MemTotal,disk:Number(f.bavail)*Number(f.bsize),portsFree,images:refs,collisions:[...cs.flatMap(x=>x.Names??[]),...(vs.Volumes??[]).map(x=>x.Name),...ns.map(x=>x.Name)].filter(x=>x.includes(run))};
}
function stateFrom(data){const s=newState(data);for(const kind of ['containers','volumes','networks','execs'])s[kind]=new Set(data[kind]??[]);s.names=new Map(data.names??[]);return s;}
function stateData(s){return {...s,images:[...s.images].map(([ref,id])=>({ref,id})),containers:[...s.containers],volumes:[...s.volumes],networks:[...s.networks],execs:[...s.execs],names:[...s.names]};}
async function proxy(socket,path,s,onChange){
 const sockets=new Set(),upstreams=new Set(),creates=new Set();let accepting=true;
 const server=http.createServer(async(req,res)=>{
  const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>2*1024**2){res.writeHead(403).end();return;}chunks.push(chunk);}
  try{
   if(!accepting&&!['GET','HEAD'].includes(req.method))fail('BOUNDARY_QUIESCING');
   const body=size?JSON.parse(Buffer.concat(chunks).toString()):{},b=admit(req.method,req.url,body,s),p=new URL(req.url,'http://docker').pathname.replace(/^\/v\d+\.\d+/,'');
   // Exact immutable IDs replace aliases even for reads and lifecycle calls.
   let forwarded=canonicalPath(req.url,s);
   if(req.method==='DELETE')forwarded=forwarded.split('?')[0]+'?force=1&v=0';
   if(p==='/containers/create'){for(const name of [...(b.HostConfig.Binds??[]).map(x=>x.split(':')[0]),...(b.HostConfig.Mounts??[]).filter(x=>x.Type==='volume').map(x=>x.Source)].filter(x=>s.volumes.has(x))){const v=await request(socket,'GET','/volumes/'+encodeURIComponent(name));if(labels(v)[OWNER]!==s.token||v.Driver!=='local')fail('VOLUME_OWNERSHIP_LOST');}const image=await request(socket,'GET','/images/'+encodeURIComponent(b.Image)+'/json');const targets=[...(b.HostConfig.Binds??[]).map(x=>x.split(':')[1]),...(b.HostConfig.Mounts??[]).map(x=>x.Target)];if(Object.keys(image.Config?.Volumes??{}).some(x=>!targets.includes(x)))fail('IMAGE_ANONYMOUS_VOLUME');}
   const data=['POST','PUT'].includes(req.method)?Buffer.from(JSON.stringify(b)):undefined;
   const up=http.request({socketPath:socket,path:forwarded,method:req.method,headers:data?{'content-type':'application/json','content-length':data.length}:{}},r=>{
    const collect=p==='/containers/create'||p==='/volumes/create'||p==='/networks/create'||p.endsWith('/exec')||['/containers/json','/volumes','/networks'].includes(p);
    if(!collect){res.writeHead(r.statusCode,r.headers);r.pipe(res);return;}
    const bs=[];let n=0;r.on('data',b=>{n+=b.length;if(n>16*1024**2)up.destroy();else bs.push(b);});r.on('end',()=>{
     try{let result=JSON.parse(Buffer.concat(bs).toString());
      if(r.statusCode<300){
       if(p==='/containers/create')created('container',result,s,new URL(req.url,'http://d').searchParams.get('name'));
       else if(p==='/volumes/create')created('volume',result,s);
       else if(p==='/networks/create')created('network',result,s,b.Name);
       else if(p.endsWith('/exec'))created('exec',result,s);
       else if(p==='/containers/json')result=filterList('containers',result,s);
       else if(p==='/volumes')result=filterList('volumes',result,s);
       else if(p==='/networks')result=filterList('networks',result,s);
       onChange();
      }
      res.writeHead(r.statusCode,{'content-type':'application/json'}).end(JSON.stringify(result));
     }catch(error){s.lastDenied={code:error.code??'RESOURCE_PROVENANCE_DENIED',path:p};onChange();res.writeHead(403).end('{"message":"MEGAZORD resource provenance denied"}');}
    });
   });upstreams.add(up);if(['/containers/create','/volumes/create','/networks/create'].includes(p))creates.add(up);up.on('close',()=>{upstreams.delete(up);creates.delete(up);});res.on('close',()=>{if(!creates.has(up))up.destroy();});up.on('error',()=>{if(!res.headersSent)res.writeHead(503);res.end();});up.end(data);
  }catch(error){s.lastDenied={code:error.code??'DOCKER_BOUNDARY_DENIED',path:new URL(req.url,'http://d').pathname};onChange();writeBoundaryFailure(res,error,req.method,req.url,s);}
 });
 server.on('connection',socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));});
 // Docker hijacked streams are allowed only for an already-owned container/exec.
 server.on('upgrade',async(req,client,head)=>{
  try{
   if(!accepting)fail('BOUNDARY_QUIESCING');admit(req.method,req.url,{},s);
   if(!/\/(?:exec\/[^/]+\/start|containers\/[^/]+\/attach)(?:\?|$)/.test(req.url))fail('UPGRADE_DENIED');
   const count=Number(req.headers['content-length']??0);if(!Number.isSafeInteger(count)||count<0||count>65536||head.length>count)fail('UPGRADE_BODY_DENIED');
   let body=head;while(body.length<count){const chunk=await new Promise((ok,no)=>{client.once('data',ok);client.once('error',no);});body=Buffer.concat([body,chunk]);if(body.length>count)fail('UPGRADE_BODY_DENIED');}
   const up=http.request({socketPath:socket,path:canonicalPath(req.url,s),method:req.method,headers:{'Connection':'Upgrade','Upgrade':'tcp','Content-Type':'application/json','Content-Length':body.length}});
   up.on('upgrade',(response,engine,rest)=>{client.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\n');if(rest.length)client.write(rest);engine.pipe(client);client.pipe(engine);engine.on('error',()=>client.destroy());client.on('error',()=>engine.destroy());engine.on('close',()=>client.destroy());client.on('close',()=>engine.destroy());});
   up.on('response',()=>client.destroy());up.on('error',()=>client.destroy());up.end(body);
  }catch{client.destroy();}
 });
 await new Promise((ok,no)=>{server.once('error',no);server.listen(path,ok);});
 const close=async()=>{accepting=false;for(const socket of sockets)socket.destroy();for(const request of upstreams)request.destroy();await new Promise(ok=>server.close(ok));};
 close.quiesce=async()=>{accepting=false;if(!creates.size)return;let timer;try{await Promise.race([Promise.all([...creates].map(q=>new Promise(ok=>q.once('close',ok)))),new Promise((_,no)=>{timer=setTimeout(()=>no(Object.assign(Error('INFLIGHT_CREATION'),{code:'INFLIGHT_CREATION'})),15000);})]);}finally{clearTimeout(timer);}};return close;
}
export {proxy as createBoundaryProxy};
function config(run){return `project_id = "${run}"
[api]
enabled = true
port = 59851
schemas = ["public"]
extra_search_path = ["public", "extensions"]
max_rows = 1000
auto_expose_new_tables = false
[db]
port = 59852
shadow_port = 59850
major_version = 17
[db.seed]
enabled = false
[db.pooler]
enabled = false
[realtime]
enabled = false
[studio]
enabled = false
[local_smtp]
enabled = false
[storage]
enabled = true
[edge_runtime]
enabled = false
[analytics]
enabled = false
[auth]
enabled = true
site_url = "http://127.0.0.1:59851"
additional_redirect_urls = []
enable_signup = false
enable_anonymous_sign_ins = false
minimum_password_length = 12
[auth.email]
enabled = true
enable_confirmations = true
`;}
async function stopOwned(socket,s){
 const current=[];for(const id of s.containers){try{current.push(await request(socket,'GET','/containers/'+id+'/json'));}catch(error){if(error.code!=='DOCKER_HTTP_404')fail('ROLLBACK_INSPECTION_FAILED');}}
 for(const op of rollbackRequests(s,current))await request(socket,op.method,op.path);
}
function privateJson(path){const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);try{const st=lstatSync(path);if(!st.isFile()||(st.mode&0o077))fail('PRIVATE_FILE_PERMISSIONS');return JSON.parse(readFileSync(fd));}finally{closeSync(fd);}}
async function main(){
 const root=realpathSync(resolve(dirname(fileURLToPath(import.meta.url)),'..')),mode=process.argv[2],path=process.argv[3];
 if(!['plan','execute','rollback'].includes(mode)||!path||process.argv.length!==4)fail('USE_plan_execute_rollback_AND_PATH');
 if(process.platform!=='darwin'||process.env.CODEX_SANDBOX_NETWORK_DISABLED==='1')fail('MAC_TERMINAL_REQUIRED');
 const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR??'/tmp',SUPABASE_TELEMETRY_DISABLED:'1',NEXT_TELEMETRY_DISABLED:'1'};
 const socket=join(env.HOME,'.docker/run/docker.sock');
 const head=(await child('git',['--no-optional-locks','rev-parse','HEAD'],root,env,5000)).trim();if(head!==HEAD)fail('HEAD_DRIFT');
 const src=source(root);
 if(mode==='plan'){
  const evidence=realpathSync(join(root,'operations/megazord-01')),planPath=resolve(root,path);if(!within(evidence,realpathSync(dirname(planPath))))fail('PLAN_PATH_OUTSIDE_EVIDENCE');
  let testOutput;try{testOutput=await child(process.execPath,['--test','--test-reporter=tap','tests/megazord/executor.test.mjs','tests/megazord/transport.test.mjs','tests/megazord/child-diagnostics.test.mjs'],root,env,30000,true);}catch(error){const fd=openSync(planPath+'.selftest-blocked.json',constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY,0o600);writeFileSync(fd,JSON.stringify({state:'BLOCKED_EXECUTOR_SELF_TESTS',noDockerRequested:true,output:error.testOutput??null}));closeSync(fd);fail('EXECUTOR_SELF_TESTS_FAILED');}
  const executorTests={status:'PASS',outputSha256:hash(testOutput),pass:Number(testOutput.match(/^# pass (\d+)/m)?.[1]??0),fail:Number(testOutput.match(/^# fail (\d+)/m)?.[1]??-1)};if(!executorTests.pass||executorTests.fail!==0)fail('EXECUTOR_SELF_TEST_SUMMARY_INVALID');
  if(!statSync(socket).isSocket())fail('LOCAL_DOCKER_SOCKET_REQUIRED');
  const run='mz-'+randomBytes(16).toString('hex'),snap=await snapshot(socket,root,run),p={...makePlan({head,digest:src.digest,snapshot:snap,run}),root,executorTests,migrations:src.migrations,bootstrap:'Installed official Supabase CLI3.0.0 via execution-scoped Docker API boundary',downloads:'DENIED; existing image IDs pinned',rollback:'Stop proven own container IDs only. Retain volumes and networks; no prune/remove by mutable name.'};
  const dest=resolve(root,path);if(!within(realpathSync(join(root,'operations/megazord-01')),realpathSync(dirname(dest)))||!within(join(root,'operations/megazord-01'),dest))fail('PLAN_PATH_OUTSIDE_EVIDENCE');const fd=openSync(dest,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY,0o600);writeFileSync(fd,JSON.stringify(p,null,2)+'\n');closeSync(fd);console.log(JSON.stringify({state:p.ready?'PLANNED':'BLOCKED_PLAN',plan:dest,resources:p.resources,capacity:p.capacity,collisions:p.collisions,migrations:p.migrations.length}));return;
 }
 const file=resolve(root,path);if(!within(join(root,'operations/megazord-01'),realpathSync(file)))fail('INPUT_OUTSIDE_EVIDENCE');
 if(mode==='rollback'){
  if(!statSync(socket).isSocket())fail('LOCAL_DOCKER_SOCKET_REQUIRED');
  const data=privateJson(file);if(data.root!==root||!runPattern.test(data.run)||data.engine!==(await request(socket,'GET','/info')).ID)fail('ROLLBACK_IDENTITY_DRIFT');
  const s=stateFrom(data);await stopOwned(socket,s);console.log(JSON.stringify(receipt({state:'PASS_SCOPED_STOP',phase:'rollback',resources:resources(s)})));return;
 }
 const p=privateJson(file);if(p.executorTests?.status!=='PASS'||p.executorTests.fail!==0)fail('EXECUTOR_SELF_TESTS_REQUIRED');if(!statSync(socket).isSocket())fail('LOCAL_DOCKER_SOCKET_REQUIRED');if(p.root!==root)fail('PLAN_ROOT_DRIFT');if(JSON.stringify(p.migrations)!==JSON.stringify(src.migrations))fail('PLAN_MIGRATION_LIST_DRIFT');checkPlan(p,makePlan({head,digest:src.digest,snapshot:await snapshot(socket,root,p.run),run:p.run}));
 const dir=join(root,'operations/megazord-01','run-'+p.run);mkdirSync(dir,{mode:0o700});
 const workspace=join(dir,'workspace');mkdirSync(workspace,{mode:0o700});mkdirSync(join(workspace,'supabase'),{mode:0o700});mkdirSync(join(workspace,'supabase/migrations'),{mode:0o700});
 for(const m of p.migrations){const b=readFileSync(join(root,m.path));if(hash(b)!==m.sha256)fail('MIGRATION_DRIFT');writeFileSync(join(workspace,'supabase/migrations',m.path.split('/').pop()),b,{mode:0o600});}
 writeFileSync(join(workspace,'supabase/config.toml'),config(p.run),{mode:0o600});
 const s=newState({run:p.run,token:randomBytes(32).toString('hex'),root:dir,images:p.images}),ledger=join(dir,'ownership.private.json');
 const persist=()=>save(ledger,{...stateData(s),root,runRoot:dir,engine:p.engine});persist();
 let shutdown,phase='bootstrap',final;
 try{
  // /tmp avoids macOS Unix-socket length limits. The private directory is exclusive.
  const ipc=join('/tmp','mz-'+randomBytes(16).toString('hex'));mkdirSync(ipc,{mode:0o700});const proxyPath=join(ipc,'docker.sock');
  shutdown=await proxy(socket,proxyPath,s,persist);
  mkdirSync(join(dir,'home'),{mode:0o700});
  const cli=join(root,'node_modules/.bin/supabase'),cliEnv={...env,HOME:join(dir,'home'),DOCKER_HOST:'unix://'+proxyPath};
  await child(cli,['start','--workdir',workspace],workspace,cliEnv,600000,false,{path:join(dir,'bootstrap-child.json'),label:'supabase.start',redact:[s.token]});
  phase='ownership';
  const containers=[];for(const id of s.containers){let c;try{c=await request(socket,'GET','/containers/'+id+'/json');}catch(error){if(error.code==='DOCKER_HTTP_404')continue;throw error;}if(labels(c)[OWNER]!==s.token)fail('CONTAINER_OWNERSHIP_LOST');for(const binds of Object.values(c.NetworkSettings?.Ports??{}))for(const bind of binds??[])if(bind.HostIp!=='127.0.0.1')fail('NON_LOOPBACK_BIND');containers.push(c);}
  if(!containers.some(c=>c.State?.Running&&Object.values(c.NetworkSettings?.Ports??{}).some(bs=>(bs??[]).some(b=>b.HostPort==='59852'))))fail('NO_OWN_RUNNING_DATABASE');
  if(!containers.some(c=>c.State?.Running&&Object.values(c.NetworkSettings?.Ports??{}).some(bs=>(bs??[]).some(b=>b.HostPort==='59851'))))fail('NO_OWN_RUNNING_API');
  const local=JSON.parse(await child(cli,['status','--workdir',workspace,'--output','json'],workspace,cliEnv));
  const api=new URL(local.API_URL),db=new URL(local.DB_URL);
  if(api.origin!=='http://127.0.0.1:59851'||db.hostname!=='127.0.0.1'||db.port!=='59852'||db.pathname!=='/postgres'||!local.SECRET_KEY||!local.PUBLISHABLE_KEY)fail('STATUS_ENDPOINT_MISMATCH');
  phase='fresh-database-verification';
  const {Client}=await import('pg');const probe=new Client({connectionString:local.DB_URL,connectionTimeoutMillis:5000});await probe.connect();
  try{if(Number((await probe.query('select count(*)::int n from auth.users')).rows[0].n)!==0)fail('DATABASE_NOT_EMPTY');const ledgerRows=(await probe.query('select version::text from supabase_migrations.schema_migrations')).rows.map(x=>x.version).sort();if(JSON.stringify(ledgerRows)!==JSON.stringify(p.migrations.map(x=>x.path.split('/').pop().split('_')[0]).sort()))fail('MIGRATION_LEDGER_MISMATCH');await probe.query('create schema megazord_proof');await probe.query('create table megazord_proof.identity(run text primary key,token text not null)');await probe.query('insert into megazord_proof.identity values($1,$2)',[s.run,s.token]);}finally{await probe.end();}
  phase='physical-journey';
  const authPath=join(dir,'connection.private.json');save(authPath,{run:p.run,api:local.API_URL,db:local.DB_URL,secret:local.SECRET_KEY,publishable:local.PUBLISHABLE_KEY,token:s.token,fixture:join(dir,'fixtures.private.json'),receipt:join(dir,'journey.json'),engine:p.engine});
  const testConfig=join(dir,'vitest.config.mjs');writeFileSync(testConfig,`export default {test:{include:[${JSON.stringify(join(root,'tests/integration/megazord-physical.database.test.ts'))}],fileParallelism:false,testTimeout:120000,hookTimeout:30000}};\n`,{mode:0o600});
  for(const stage of ['create','recover'])await child(process.execPath,[join(root,'node_modules/vitest/vitest.mjs'),'run','--config',testConfig],root,{...env,HOME:join(dir,'home'),MEGAZORD_CONNECTION_FILE:authPath,MEGAZORD_STAGE:stage,NODE_ENV:'test'});
  const j=privateJson(join(dir,'journey.json'));if(j.state!=='PASS_PHYSICAL_SERVICE_JOURNEY')fail('PHYSICAL_RECEIPT_NOT_PASS');
  final=receipt({state:'PARTIAL_PHYSICAL_PASS_BROWSER_NOT_RUN',phase,resources:resources(s),checks:j.checks});
 }catch(error){final=receipt({state:'BLOCKED',phase,resources:resources(s)});final.code=/^[A-Z0-9_]+$/.test(error.code??'')?error.code:'EXECUTION_FAILED';final.lastBoundaryDenial=s.lastDenied??null;if(error.diagnosticLog)final.subprocess={label:'supabase.start',exitCode:error.exitCode,signal:error.signal,reason:error.reason,log:relative(root,error.diagnosticLog)};try{const progress=privateJson(join(dir,'journey.json'));final.physicalProgress={state:progress.state,checks:progress.checks};}catch{/* no worker receipt yet */}
  try{await shutdown?.quiesce?.();await stopOwned(socket,s);final.rollback='PASS_SCOPED_STOP_VOLUMES_RETAINED';}catch{final.rollback='BLOCKED_OWNERSHIP_CHECK';}
 }finally{persist();await shutdown?.();}
 save(join(dir,'receipt.json'),{...final,sourceCommit:head,migrations:p.migrations,ledger,rollbackCommand:`node scripts/megazord-terminal.mjs rollback ${relative(root,ledger)}`,cost:null});
 console.log(JSON.stringify({state:final.state,phase:final.phase,code:final.code??null,receipt:join(dir,'receipt.json'),rollback:'Stops proven own container IDs only; volumes/networks retained'}));
 if(final.state==='BLOCKED')process.exitCode=1;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{console.error(JSON.stringify({state:'BLOCKED',code:/^[A-Z0-9_]+$/.test(error.code??'')?error.code:'EXECUTOR_PREFLIGHT_FAILED',physical:'NOT_RUN'}));process.exitCode=1;});
