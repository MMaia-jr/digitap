import {createHash} from 'node:crypto';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
export const namespace='digitap-mvp01-homolog-20261210';
export const images=Object.freeze({db:'sha256:7bd84e6a1d5322c7b864b9751873a0ac50f48df3f20a776e88114eadb2948fc0',auth:'sha256:1736a63078f5922b198c4cbe50f80ab9a2d3b54fe8b7b6cfb2e9dc5dbbc12c6b',rest:'sha256:1347d7552b88f17832912c06afbf7c43209af6eeeb60834b04aae12c9bd9d5cc',kong:'sha256:1b53405d8680a09d6f44494b7990bf7da2ea43f84a258c59717d4539abf09f6d',storage:'sha256:dd4a100612635a8eb0d64387ddc38769fb30eb3ddd9b411d0fe3121e1cb223b3',mail:'sha256:ed9b00c609e77e99c79b93f1178255ebc271868920f2c69a8d166bd5634ed10d'});
export const patchedSource=fileURLToPath(new URL('./migrate-observed.sh',import.meta.url));
export const patchedSha256='d469d063694b22b2d5390077c378c1fa1f746ecfae199048c0799557c32871d3'; // Measured verified transformation; never inferred from a runtime receipt.
export const observedSource=patchedSource,observedSha256=patchedSha256;
export const publicPostinitSource=fileURLToPath(new URL('../native-postinit.sql',import.meta.url));
export const publicPostinitSha256='c8ae607a1fdf807f28d9ffeeb8d4fae70cb8b5e618e9a8cd271fbed70b8a6ed8';
const deny=()=>{throw Error('MVP01_CREATE_SCOPE');};
function verifiedBind(m,source,target,expected){
 if(m.source!==source||m.target!==target||m.read_only!==true||m.sha256!==expected||!/^[a-f0-9]{64}$/.test(expected))deny();
 const st=lstatSync(source);if(target==='/docker-entrypoint-initdb.d/migrate.sh'&&(st.mode&0o111)!==0o111)deny();if(!st.isFile()||st.isSymbolicLink()||realpathSync(source)!==source)deny();
 if(target==='/etc/postgresql.schema.sql'){
  if(source===publicPostinitSource){if(expected!==publicPostinitSha256||(st.mode&0o777)!==0o644)deny();}
  else if((st.mode&0o077)!==0)deny();
 }
 if(createHash('sha256').update(readFileSync(source)).digest('hex')!==expected)deny();
 return `type=bind,source=${source},target=${target},readonly`;
}
// Produces argv only. Execution/admission remains the caller's responsibility.
export function createMvpArgs(role,s,p){
 const root=p.privateRoot??p.root;
 if(p.project!==namespace||!Object.hasOwn(images,role)||s.container_name!==namespace+'-'+role||s.hostname!==role||s.image!==images[role]||!new RegExp('^/private/tmp/'+namespace+'-[A-Za-z0-9_-]+/$').test(root??'')||(s.ports??[]).length)deny();
 if(s.network_mode||s.privileged||s.cap_add?.length||s.devices?.length||s.pid||s.ipc||s.extra_hosts?.length)deny();
 if(!(s.pids_limit>0&&s.pids_limit<=256)||!/^\d+m$/.test(s.mem_limit)||(Number.parseInt(s.mem_limit)<1||Number.parseInt(s.mem_limit)>1024)||!(s.cpus>0&&s.cpus<=1))deny();
 if(Object.keys(s.networks??{}).join()!=='local'||JSON.stringify(s.networks.local.aliases)!==JSON.stringify([role]))deny();
 const args=['container','create','--pull=never','--name',s.container_name,'--hostname',role,'--network',namespace+'-backend','--dns','127.0.0.1','--restart','no','--security-opt','no-new-privileges:true','--pids-limit',String(s.pids_limit),'--memory',s.mem_limit,'--cpus',String(s.cpus)];
 const labels=s.labels??{};if(labels['com.supabase.cli.project']!==namespace)deny();
 for(const [key,value] of Object.entries(labels)){if(typeof value!=='string'||/[\r\n]/.test(value)||(!value.includes(namespace)&&key.includes('scope')))deny();args.push('--label',key+'='+value);}
 args.push('--network-alias',role);
 const volumes=s.volumes??[];
 const volumeRole=role==='db'?'db':role==='storage'?'storage':null;
 if(volumes.length!==(role==='db'?3:role==='storage'?1:0))deny();
 for(const m of volumes){
  if(m.type==='bind'){
   if(role!=='db')deny();
   if(m.target==='/docker-entrypoint-initdb.d/migrate.sh')args.push('--mount',verifiedBind(m,patchedSource,m.target,patchedSha256));
   else if(m.target==='/etc/postgresql.schema.sql'){
    if(m.source===publicPostinitSource){if(p.postinitSha256!==publicPostinitSha256)deny();args.push('--mount',verifiedBind(m,publicPostinitSource,m.target,publicPostinitSha256));}
    else args.push('--mount',verifiedBind(m,root+'inputs/db-postinit.sql',m.target,p.postinitSha256));
   }
   else deny();
  }else{
   const target=role==='db'?'/var/lib/postgresql/data':'/mnt';
   if(!volumeRole||m.source!==volumeRole||m.target!==target||(m.type&&m.type!=='volume'))deny();
   args.push('--mount',`type=volume,source=${namespace}-${volumeRole},target=${target}`);
  }
 }
 if(role==='db'&&new Set(volumes.map(m=>m.target)).size!==3)deny();
 if(s.user)args.push('--user',s.user);
 if(s.healthcheck)args.push('--health-cmd',s.healthcheck.test.slice(1).join(' '),'--health-interval',s.healthcheck.interval,'--health-timeout',s.healthcheck.timeout,'--health-retries',String(s.healthcheck.retries));
 args.push('--env-file',root+'inputs/'+role+'.env');
 if(s.entrypoint)args.push('--entrypoint',s.entrypoint[0]);
 args.push(s.image,...s.entrypoint?.slice(1)??[],...s.command??[]);return args;
}
// Fresh second branch only. Caller must prove main DB is stopped before creation/start.
export function createProbeDbArgs(baseDbService,p){
 const args=createMvpArgs('db',baseDbService,p);
 for(const flag of ['--name','--hostname','--network-alias'])args[args.indexOf(flag)+1]=flag==='--name'?namespace+'-probe-db':'probe-db';
 const mount=`type=volume,source=${namespace}-db,target=/var/lib/postgresql/data`;
 const index=args.indexOf(mount);if(index<0)deny();args[index]=mount.replace(namespace+'-db',namespace+'-probe-db');
 args.splice(args.indexOf('--env-file'),0,'--env','USE_DBMATE=1');return args;
}
