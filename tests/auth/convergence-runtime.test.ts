import {describe,it,expect} from 'vitest';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash as requireHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import * as gates from '../../operations/productive-memory/local-unblock/network-binding/check.mjs';
const root=gates.convergenceRoot;
const sourceRoot=process.cwd();
const profile=()=>({version:1,state:'PREPARED_NOT_AUTHORIZED',candidateRoot:root,
 project:'digitap-convergencia01-20261210',network:'digitap-convergencia01-20261210-network',
 frontendOrigin:'http://127.0.0.1:3215',apiOrigin:'http://127.0.0.1:58651',databasePort:58652,mailOrigin:'http://127.0.0.1:58654',
 volumes:['digitap-convergencia01-20261210-db','digitap-convergencia01-20261210-storage'],
 roles:['db','auth','rest','kong','inbucket','storage'],resources:null});
function gate(value:unknown,phase='prepare',candidate=root){
 const run=(gates as unknown as {convergencePreparationGate?:(p:unknown,r:string,phase:string)=>{pass:boolean;runtimeAllowed:boolean;errors:string[]}}).convergencePreparationGate;
 expect(run,'existing boundary module must expose the preparation gate').toBeTypeOf('function');
 return run!(value,candidate,phase);
}
describe('disposable convergence preparation, no physical authorization',()=>{
 it('accepts an exact proposed namespace but never authorizes runtime',()=>expect(gate(profile())).toMatchObject({pass:true,runtimeAllowed:false}));
 for(const [name,change] of [
  ['live project',(p:ReturnType<typeof profile>)=>p.project='digitap-dev'],
  ['live API',(p:ReturnType<typeof profile>)=>p.apiOrigin='http://127.0.0.1:57651'],
  ['live DB',(p:ReturnType<typeof profile>)=>p.databasePort=57652],
  ['foreign HTTPS',(p:ReturnType<typeof profile>)=>p.apiOrigin='https://example.invalid'],
  ['wildcard',(p:ReturnType<typeof profile>)=>p.frontendOrigin='http://0.0.0.0:3215'],
  ['production metadata',(p:ReturnType<typeof profile>)=>Object.assign(p,{VERCEL_ENV:'production'})],
  ['credential field',(p:ReturnType<typeof profile>)=>Object.assign(p,{token:'SYNTHETIC_NOT_A_SECRET'})],
  ['existing volume',(p:ReturnType<typeof profile>)=>p.volumes[0]='digitap-patrimonial-20261201-db'],
  ['extra role',(p:ReturnType<typeof profile>)=>p.roles.push('admin')],
  ['duplicate role',(p:ReturnType<typeof profile>)=>p.roles[0]='auth'],
  ['claimed active resources',(p:ReturnType<typeof profile>)=>Object.assign(p,{resources:{database:'existing'}})],
  ['self-approved',(p:ReturnType<typeof profile>)=>p.state='AUTHORIZED'],
  ['other root',(p:ReturnType<typeof profile>)=>p.candidateRoot='/tmp/other'],
 ] as const)it('rejects '+name,()=>{const p=profile();change(p);expect(gate(p).pass).toBe(false);});
 it('rejects absent evidence and null',()=>expect(gate(null).pass).toBe(false));
 it('rejects another execution directory',()=>expect(gate(profile(),'prepare','/tmp/other').pass).toBe(false));
 it('cannot promote prepared profile to execution in any phase',()=>{
  for(const phase of ['demo','runtime','apply','start'])expect(gate(profile(),phase)).toMatchObject({pass:false,runtimeAllowed:false});
 });
 it('preparation CLI uses the real gate with synthetic input, without accessing a private profile or executing services',async()=>{
  const source=readFileSync('scripts/beta-local.mjs','utf8');
  const branch=source.slice(source.indexOf("}else if(mode==='convergence-prepare'){")+6).replace(/else await preflight\(\);\s*$/,'');
  let output='';const bytes=Buffer.from(JSON.stringify(profile()));
  await runInNewContext('(async()=>{'+branch+'})()', {mode:'convergence-prepare',root,path:{join:(...s:string[])=>s.join('/')},lstatSync:()=>({isFile:()=>true,isSymbolicLink:()=>false}),readFileSync:()=>bytes,convergencePreparationGate:gates.convergencePreparationGate,createHash:requireHash,console:{log:(s:string)=>output=s},stop:(s:string)=>{throw Error(s);}});
  expect(JSON.parse(output)).toMatchObject({state:'PREPARED_NOT_AUTHORIZED',runtimeAllowed:false,blockers:['PHYSICAL_RESOURCE_MANIFEST_REQUIRED']});
 });
 it('supervisor refuses physical execution of a preparation-only profile before CLI or spawn',()=>{
  try{execFileSync(process.execPath,['scripts/e2e-server.mjs'],{cwd:sourceRoot,encoding:'utf8',env:{PATH:process.env.PATH,NODE_ENV:'test',DIGITAP_CONVERGENCE_PREPARE:'1'},stdio:['ignore','pipe','pipe']});throw Error('Supervisor unexpectedly started');}
  catch(error){const failure=error as {stderr?:Buffer;status?:number};expect(String(failure.stderr)).toContain(sourceRoot===root?'PHYSICAL_RESOURCE_MANIFEST_REQUIRED':'Diretório não autorizado.');expect(failure.status).toBe(1);}
 });
 it('browser contract fails closed without physical manifest and does not mock persistence',()=>{
  const source=readFileSync('tests/e2e/convergence-cycle.spec.mjs','utf8');
  expect(source).toContain('chromiumSandbox: true');expect(source).toContain('PHYSICAL_RESOURCE_MANIFEST_REQUIRED');
  expect(source).not.toContain('route.fulfill');expect(source).not.toContain('test.skip');
 });
});

describe('CONVERGENCIA bound native runtime',()=>{
 const manifest=()=>({project:'digitap-convergencia01-20261210',candidateRoot:root,state:'READY_NATIVE_SCHEMA',
  network:{name:'digitap-convergencia01-20261210-network',id:'a'.repeat(64)},
  volumes:['digitap-convergencia01-20261210-db','digitap-convergencia01-20261210-storage'],
  containers:['db','auth','rest','kong','storage','mail'].map((role,i)=>({role,name:'digitap-convergencia01-20261210-'+role,id:String(i+1).repeat(64),image:'sha256:'+'a'.repeat(64)}))});
 const local=()=>({APP_ORIGIN:'http://127.0.0.1:3215',NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:58651',SUPABASE_DB_URL:'postgresql://postgres:fixture-password@127.0.0.1:58652/postgres',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_convergence',SUPABASE_SECRET_KEY:'sb_secret_synthetic_convergence'});
 function run(p:unknown,l:unknown,candidate=root){
  const fn=(gates as unknown as {convergenceConnectionGate?:(p:unknown,l:unknown,r:string)=>{pass:boolean}}).convergenceConnectionGate;
  expect(fn).toBeTypeOf('function');return fn!(p,l,candidate);
 }
 it('accepts fixed project and exact synthetic endpoints only',()=>expect(run(manifest(),local()).pass).toBe(true));
 for(const key of ['APP_ORIGIN','NEXT_PUBLIC_SUPABASE_URL','SUPABASE_DB_URL'] as const)it('denies foreign '+key,()=>{const l=local();l[key]='https://foreign.invalid';expect(run(manifest(),l).pass).toBe(false);});
 it('denies canonical live DB despite valid namespace',()=>{const l=local();l.SUPABASE_DB_URL=l.SUPABASE_DB_URL.replace('58652','57652');expect(run(manifest(),l).pass).toBe(false);});
 it('requires six distinct container identities',()=>{const p=manifest();p.containers[1].id=p.containers[0].id;expect(run(p,local()).pass).toBe(false);});
 it('rejects foreign namespace and root',()=>{const p=manifest();p.project='digitap-dev';expect(run(p,local()).pass).toBe(false);expect(run(manifest(),local(),'/tmp/other').pass).toBe(false);});
 it('rejects missing native schema readiness',()=>{const p=manifest();p.state='PREPARED';expect(run(p,local()).pass).toBe(false);});
 it('rejects foreign volumes',()=>{const p=manifest();p.volumes[0]='digitap-patrimonial-20261201-db';expect(run(p,local()).pass).toBe(false);});
});

describe('CONVERGENCIA container resource and durable mount contract',()=>{
 const container=()=>({host:{Memory:768*1024*1024,NanoCpus:500000000,PidsLimit:128,PidMode:'',IpcMode:'private',CapAdd:null,Devices:[],VolumesFrom:null},mounts:[{Name:'digitap-convergencia01-20261210-db',Destination:'/var/lib/postgresql/data',RW:true,Driver:'local',Type:'volume'}]});
 function run(c:unknown){const fn=(gates as unknown as {convergenceContainerGate?:(c:unknown,role:string)=>boolean}).convergenceContainerGate;expect(fn).toBeTypeOf('function');return fn!(c,'db');}
 it('accepts exact bounded DB and durable writable mount',()=>expect(run(container())).toBe(true));
 it('rejects unlimited PIDs',()=>{const c=container();c.host.PidsLimit=-1;expect(run(c)).toBe(false);});
 it('rejects memory above approved budget',()=>{const c=container();c.host.Memory*=2;expect(run(c)).toBe(false);});
 it('rejects CPU above approved budget',()=>{const c=container();c.host.NanoCpus*=2;expect(run(c)).toBe(false);});
 it('rejects wrong mount destination',()=>{const c=container();c.mounts[0].Destination='/elsewhere';expect(run(c)).toBe(false);});
 it('rejects read-only data mount',()=>{const c=container();c.mounts[0].RW=false;expect(run(c)).toBe(false);});
 it('rejects host PID mode',()=>{const c=container();c.host.PidMode='host';expect(run(c)).toBe(false);});
});

describe('CONVERGENCIA independent listeners and probes',()=>{
 const listeners=()=>['58651','58652','58654'].map(port=>({port,address:'127.0.0.1',pid:123}));
 const results=()=>['58651','58652','58654'].flatMap(port=>[{port,scope:'local-v4',outcome:'CONNECTED'},{port,scope:'local-v6-unpublished',outcome:'ECONNREFUSED'},{port,scope:'own-host-non-loopback',outcome:'TIMEOUT'}]);
 function run(l:unknown,r:unknown){const fn=(gates as unknown as {convergenceProbeGate?:(l:unknown,r:unknown)=>boolean}).convergenceProbeGate;expect(fn).toBeTypeOf('function');return fn!(l,r);}
 it('accepts filtered probes only with independently proven loopback listeners',()=>expect(run(listeners(),results())).toBe(true));
 it('rejects absent listener evidence despite timeouts',()=>expect(run([],results())).toBe(false));
 it('rejects wildcard listener',()=>{const l=listeners();l[0].address='*';expect(run(l,results())).toBe(false);});
 it('rejects successful foreign interface connection',()=>{const r=results();r[2].outcome='CONNECTED';expect(run(listeners(),r)).toBe(false);});
 it('rejects missing IPv6 negative coverage',()=>expect(run(listeners(),results().filter(r=>r.scope!=='local-v6-unpublished'))).toBe(false));
});

it('CONVERGENCIA reuses native create args with no pull and dedicated network only',async()=>{
 const {createArgs}=await import('../../operations/productive-memory/convergencia-01/functional-execution/create-args.mjs');
 const project='digitap-convergencia01-20261210';
 const service={container_name:project+'-db',hostname:'db',pids_limit:128,mem_limit:'768m',cpus:0.5,labels:{'com.supabase.cli.project':project},networks:{local:{aliases:['db']}},image:'sha256:'+'a'.repeat(64),volumes:[{source:'db',target:'/var/lib/postgresql/data'}],ports:[{host_ip:'127.0.0.1',published:'58652',target:5432}],entrypoint:['sh'],command:['-c','native-init']};
 const args=createArgs('db',service,{project,root:'/private/tmp/synthetic/'});
 expect(args).toContain('--pull=never');expect(args[args.indexOf('--network')+1]).toBe(project+'-network');
 expect(args).toContain('127.0.0.1:58652:5432/tcp');expect(args).not.toContain('--privileged');
 expect(()=>createArgs('db',{...service,container_name:'supabase_db_digitap-dev'},{project,root:'/private/tmp/synthetic/'})).toThrow();
});

it('browser setup rejects altered proposal before constructing native client or creating identities',async()=>{
 const source=readFileSync('tests/e2e/convergence-cycle.spec.mjs','utf8');
 const code=source.slice(source.indexOf('test.beforeAll(async()=>{'),source.indexOf('async function identity(){'));
 let clientCreated=false;const proposed=profile();proposed.frontendOrigin='https://foreign.invalid';
 const result=runInNewContext(code,{test:{beforeAll:(fn:()=>Promise<void>)=>fn()},profile:proposed,process:{cwd:()=>root},
  convergencePreparationGate:(gates as Record<string,unknown>).convergencePreparationGate,
  loadConvergenceRuntime:async()=>({local:{APP_ORIGIN:'http://127.0.0.1:3215',NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:58651',SUPABASE_SECRET_KEY:'sb_secret_synthetic_convergence'}}),
  createClient:()=>{clientCreated=true;return {};}});
 await expect(result).rejects.toThrow('CONVERGENCE_PROPOSAL_INVALID');expect(clientCreated).toBe(false);
});


describe('MVP-01 full native productive cycle contract',()=>{
 const journey=()=>readFileSync('tests/e2e/convergence-cycle.spec.mjs','utf8');
 it('starts from private memory and confirms a human decision before native idea conversion',()=>{
  const source=journey();
  const imported=source.indexOf('const source=await importReviewed');
  const idea=source.indexOf("page.goto('/meu-espaco/ideia')",imported);
  const decision=source.indexOf("name:'Confirmar decisão'",idea);
  const conversion=source.indexOf("name:'Criar rascunho privado a partir desta ideia'",decision);
  expect(imported).toBeGreaterThan(-1);expect(idea).toBeGreaterThan(imported);
  expect(decision).toBeGreaterThan(idea);expect(conversion).toBeGreaterThan(decision);
  expect(source).not.toContain("page.request.post('/api/atividades',");
  expect(source).toContain("name:'Consultar memórias documentais'");
  expect(source).toContain("name:'Acrescentar trecho e fontes à proposta'");
  expect(source).toContain('expect(ideaText).toContain(record.text)');
 });
 it('writes and reads back private realization before closing the first session',()=>{
  const source=journey();
  const save=source.indexOf("name:'Salvar declaração privada'");
  const read=source.indexOf('const realization=await privateRealization',save);
  const close=source.indexOf('await first.context.close()',read);
  expect(save).toBeGreaterThan(-1);expect(read).toBeGreaterThan(save);expect(close).toBeGreaterThan(read);
  expect(source).toContain('origem_informacao:realizationSource');
  expect(source).toContain('expect(await privateRealization(resumed.page,activity.id)).toEqual(realization)');
 });
 it('recovers native idea version, decision history, origin and sources in a fresh identity session',()=>{
  const source=journey();
  for(const assertion of [
   'expect(recoveredIdea).toEqual(idea)',
   'expect(recoveredDecisions).toEqual(decisionHistory)',
   'await expectOrigin(resumed.page,idea,decisionText)',
   'sources:record.sources',
   "'/api/ideias?conhecimento=1&id='+idea.id",
   "'/api/ideias?decisions=1&id='+idea.id",
   '`/api/atividades/${activity.id}/registro`',
   'await expectOrigin(page,idea,decisionText)',
  ])expect(source).toContain(assertion);
  expect(source).toContain('const deniedDecision=await foreign.page.request.post');
  expect(source).toContain('const deniedRealization=await foreign.page.request.post');
 });
});


it('MVP-01 rejects private payload leakage in every denied mutation response',()=>{
 const source=readFileSync('tests/e2e/convergence-cycle.spec.mjs','utf8');
 const loop=source.indexOf('for(const deniedMutation of [deniedWrite,deniedDecision,deniedRealization])');
 expect(loop).toBeGreaterThan(-1);
 const check=source.slice(loop,source.indexOf('expect(await privateRealization(resumed.page,activity.id)).toEqual(realization)',loop));
 expect(check).toContain('const raw=await deniedMutation.text()');
 for(const value of ['source.text','returned.text','source.title','returned.title','ideaText','ideaTitle','decisionText','realizationText','realizationSource','activityTitle','action'])expect(check).toContain(value);
 expect(check).toContain('expect(raw).not.toContain(privateValue)');
 expect(check).toContain('expect(raw).not.toContain(JSON.stringify(privateValue).slice(1,-1))');
});

describe('MVP-01 fresh native physical binding',()=>{
 const api=()=>gates;
 it('pins a fresh namespace, two networks and images in a reviewable profile',()=>{
  const p=structuredClone(gates.mvpProfile);
  expect(p.project).toBe('digitap-mvp01-homolog-20261210');
  expect(p.network).toBe(p.project+'-backend');expect(p.ingress).toBe(p.project+'-ingress');
  expect(p.apiOrigin).toBe('http://127.0.0.1:59651');expect(p.databasePort).toBe(59652);
  expect(Object.keys(p.images).sort()).toEqual(['auth','db','kong','mail','rest','storage']);
  expect(api().mvpProfile).toEqual(p);
 });
 it('refuses MVP runtime before Docker or PostgreSQL when manifest is absent',()=>{
  for(const args of [['scripts/beta-local.mjs','--mvp-check'],['scripts/e2e-server.mjs','--mvp-demo']]){
   try{execFileSync(process.execPath,args,{encoding:'utf8',env:{PATH:process.env.PATH,NODE_ENV:'test'},stdio:['ignore','pipe','pipe']});throw Error('unexpected start');}
   catch(error){expect(String((error as {stderr?:Buffer}).stderr)).toContain(sourceRoot===root?'PHYSICAL_RESOURCE_MANIFEST_REQUIRED':'MVP_RUNTIME_UNAVAILABLE');}
  }
 });
 it('denies absent identity and foreign namespace before connection',()=>{
  expect(api().mvpConnectionGate).toBeTypeOf('function');
  expect(api().mvpConnectionGate(null,null,root).pass).toBe(false);
 });
 it('requires native secrecy PASS, exact network sets and proxy-only publications',()=>{
  expect(api().mvpPhysicalGate).toBeTypeOf('function');
  expect(api().mvpPhysicalGate(null,null).pass).toBe(false);
 });
 it('routes native supervisor without paid provider or gateway mocks',()=>{
  const source=readFileSync('scripts/e2e-server.mjs','utf8');
  expect(source).toContain('loadMvpRuntime');expect(source).toContain("DIGITAP_MVP01_NATIVE:'1'");
 });
});

describe('MVP physical graph fail-closed matrix',()=>{
 const ns='digitap-mvp01-homolog-20261210',privateRoot='/private/tmp/'+ns+'-fixture/';
 const binding=()=>{
  const p=gates.mvpProfile;
  const m={project:ns,candidateRoot:root,state:'READY_NATIVE_SCHEMA',engineId:'synthetic-engine',network:{name:ns+'-backend',id:'a'.repeat(64)},ingress:{name:ns+'-ingress',id:'b'.repeat(64)},volumes:[ns+'-db',ns+'-storage'],privateRoot,envSha256:'c'.repeat(64),
   containers:Object.entries(p.images).map(([role,image],i)=>({role,image,name:ns+'-'+role,id:String(i+1).repeat(64)})),proxy:{id:'7'.repeat(64),name:ns+'-proxy',image:p.proxyImage,source:root+'/operations/productive-memory/mvp-01/physical/proxy.mjs',sha256:'d'.repeat(64)},bootstrap:{source:root+'/operations/productive-memory/mvp-01/physical/bootstrap/migrate-observed.sh',sha256:'e'.repeat(64),postinitSource:root+'/operations/productive-memory/mvp-01/physical/native-postinit.sql',postinitSha256:'c8ae607a1fdf807f28d9ffeeb8d4fae70cb8b5e618e9a8cd271fbed70b8a6ed8'},nativeSecrecy:{receipt:root+'/operations/productive-memory/mvp-01/physical/evidence/native-secrecy.json',sha256:'f'.repeat(64),markersSource:privateRoot+'inputs/native-markers.private.json',markersSha256:'d'.repeat(64)}};
  const containers=[...m.containers,{...m.proxy,role:'proxy'}].map((p)=>{
   const proxy=p.role==='proxy',volume=['db','storage'].includes(p.role)?[{Type:'volume',Name:ns+'-'+p.role,Destination:p.role==='db'?'/var/lib/postgresql/data':'/mnt',RW:true,Driver:'local'}]:[];
   const mounts=[...volume,...(p.role==='db'?[{Type:'bind',Source:m.bootstrap.source,Destination:'/docker-entrypoint-initdb.d/migrate.sh',RW:false},{Type:'bind',Source:m.bootstrap.postinitSource,Destination:'/etc/postgresql.schema.sql',RW:false}]:proxy?[{Type:'bind',Source:m.proxy.source,Destination:'/proxy.mjs',RW:false}]:[])];
   const ports:Record<string,{HostIp:string;HostPort:string}[]>=proxy?{'15432/tcp':[{HostIp:'127.0.0.1',HostPort:'59652'}],'18000/tcp':[{HostIp:'127.0.0.1',HostPort:'59651'}],'18025/tcp':[{HostIp:'127.0.0.1',HostPort:'59654'}]}:{};
   return {id:p.id,name:'/'+p.name,image:p.image,running:true,paused:false,user:proxy?'1000:1000':'',labels:{'com.supabase.cli.project':ns},host:{Dns:['127.0.0.1'],Memory:(proxy?128:p.role==='db'?768:384)*1024*1024,NanoCpus:proxy?250000000:500000000,PidsLimit:proxy?32:128,SecurityOpt:['no-new-privileges:true'],ReadonlyRootfs:proxy,CapDrop:proxy?['ALL']:null,NetworkMode:m.network.name,PortBindings:ports},ports,networks:{[m.network.name]:{NetworkID:m.network.id},...(proxy?{[m.ingress.name]:{NetworkID:m.ingress.id}}:{})},mounts};
  });
  const network=(n:{name:string;id:string},internal:boolean,ids:string[])=>({Name:n.name,Id:n.id,Driver:'bridge',Internal:internal,EnableIPv6:false,Labels:{'com.supabase.cli.project':ns},Options:{'com.docker.network.bridge.host_binding_ipv4':'127.0.0.1'},Containers:Object.fromEntries(ids.map(id=>[id,{}]))});
  const s={engineId:m.engineId,containers,backend:network(m.network,true,containers.map((c)=>c.id)),ingress:network(m.ingress,false,[m.proxy.id]),volumes:m.volumes.map((Name)=>({Name,Driver:'local',Options:{},Labels:{'com.supabase.cli.project':ns},consumers:[m.containers.find((c)=>Name===ns+'-'+c.role)!.id]}))};
  return {m,s,local:{APP_ORIGIN:'http://127.0.0.1:3215',NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:59651',SUPABASE_DB_URL:'postgresql://postgres:synthetic@127.0.0.1:59652/postgres',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',SUPABASE_SECRET_KEY:'sb_secret_fixture'}};
 };
 it('admits the complete exact graph and synthetic endpoint contract',()=>{const {m,s,local}=binding();expect(gates.mvpConnectionGate(m,local,root).pass).toBe(true);expect(gates.mvpPhysicalGate(m,s).pass).toBe(true);});
 for(const [name,mutate] of [
  ['wrong DNS',(x:ReturnType<typeof binding>)=>x.s.containers[0].host.Dns=['8.8.8.8']],
  ['missing DNS',(x:ReturnType<typeof binding>)=>x.s.containers[0].host.Dns=[]],
  ['foreign image',(x:ReturnType<typeof binding>)=>x.s.containers[0].image='sha256:'+'0'.repeat(64)],
  ['foreign engine',(x:ReturnType<typeof binding>)=>x.s.engineId='other'],
  ['backend egress',(x:ReturnType<typeof binding>)=>x.s.backend.Internal=false],
  ['foreign ingress member',(x:ReturnType<typeof binding>)=>x.s.ingress.Containers[x.m.containers[0].id]={}],
  ['missing backend member',(x:ReturnType<typeof binding>)=>delete x.s.backend.Containers[x.m.containers[0].id]],
  ['missing effective backend endpoint',(x:ReturnType<typeof binding>)=>x.s.containers[0].networks[x.m.network.name].NetworkID=''],
  ['backend publication',(x:ReturnType<typeof binding>)=>x.s.containers[0].ports={'5432/tcp':[{HostIp:'127.0.0.1',HostPort:'59652'}]}],
  ['wildcard proxy',(x:ReturnType<typeof binding>)=>x.s.containers[6].ports['15432/tcp'][0].HostIp='0.0.0.0'],
  ['extra auth mount',(x:ReturnType<typeof binding>)=>x.s.containers[1].mounts.push({Type:'bind',Source:'/tmp/x',Destination:'/x',RW:false})],
  ['writable bootstrap',(x:ReturnType<typeof binding>)=>x.s.containers[0].mounts[1].RW=true],
  ['memory drift',(x:ReturnType<typeof binding>)=>x.s.containers[0].host.Memory=0],
  ['extra volume consumer',(x:ReturnType<typeof binding>)=>x.s.volumes[0].consumers.push('9'.repeat(64))],
  ['dualnetwork backend',(x:ReturnType<typeof binding>)=>x.s.containers[0].networks[x.m.ingress.name]={NetworkID:x.m.ingress.id}],
 ] as const)it('rejects '+name,()=>{const x=binding();mutate(x);expect(gates.mvpPhysicalGate(x.m,x.s).pass).toBe(false);});
 it('rejects a private or unpinned postinit replacement',()=>{const x=binding();x.m.bootstrap.postinitSource=privateRoot+'inputs/db-postinit.sql';expect(gates.mvpConnectionGate(x.m,x.local,root).pass).toBe(false);x.m.bootstrap.postinitSource=root+'/operations/productive-memory/mvp-01/physical/native-postinit.sql';x.m.bootstrap.postinitSha256='f'.repeat(64);expect(gates.mvpConnectionGate(x.m,x.local,root).pass).toBe(false);});
 it('rejects old endpoint and wrong pinned manifest image',()=>{const x=binding();x.local.NEXT_PUBLIC_SUPABASE_URL='http://127.0.0.1:58651';expect(gates.mvpConnectionGate(x.m,x.local,root).pass).toBe(false);x.m.containers[0].image='sha256:'+'0'.repeat(64);expect(gates.mvpConnectionGate(x.m,binding().local,root).pass).toBe(false);});
});


describe('cooperative physical continuation preparation',()=>{
 it('uses the admitted native browser fixture, never a sandbox bypass',()=>{
  const source=readFileSync('tests/e2e/convergence-cycle.spec.mjs','utf8');
  expect(source).toContain('nativeBrowserTest');
  expect(source).toContain('DIGITAP_NATIVE_CDP');
  expect(source).not.toContain('--no-sandbox');
 });
 it('includes real two-party negotiation, independent history and receipt recovery',()=>{
  const source=readFileSync('tests/e2e/convergence-cycle.spec.mjs','utf8');
  expect(source).toContain('cooperativeJourney');
  const flow=readFileSync('tests/fixtures/cooperative-journey.mjs','utf8');
  for(const text of ['Aceitar explicitamente esta versão','Realização declarada','Recebimento manifestado','expectedVersion','negativeAuthority','freshSession','independentNegotiation'])expect(flow).toContain(text);
  expect(flow).not.toContain('route.fulfill');
 });
});

it('cooperative context selector matches the real route and asserts the selected source version',()=>{
 const flow=readFileSync('tests/fixtures/cooperative-journey.mjs','utf8');
 const route=readFileSync('src/app/atividade/[id]/cooperacao/page.tsx','utf8');
 expect(route).toContain('Preparar cooperação ·');expect(flow).toContain('name:/^Preparar cooperação ·/');
 expect(flow).toContain('Necessidade selecionada');expect(flow).toContain('atividade versão 1');
});

it('public operational sources do not embed a personal home and HOME cannot relocate admission',async()=>{
 const {userInfo}=await import('node:os');
 for(const name of ['operations/productive-memory/local-unblock/network-binding/check.mjs','scripts/e2e-server.mjs'])expect(readFileSync(name,'utf8')).not.toContain(userInfo().homedir);
 const script="import {convergenceRoot} from './operations/productive-memory/local-unblock/network-binding/check.mjs';process.stdout.write(convergenceRoot)";
 const reported=execFileSync(process.execPath,['--input-type=module','-e',script],{cwd:sourceRoot,encoding:'utf8',env:{PATH:process.env.PATH,HOME:'/tmp/forged-home',NODE_ENV:'test'}});
 expect(reported).toBe(root);
});
