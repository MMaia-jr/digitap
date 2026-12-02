import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {createServer} from 'node:net';
import {homedir} from 'node:os';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inspect,boundary,probes,volumeSafety,databaseStartGate} from '../operations/productive-memory/local-unblock/network-binding/check.mjs';
const root=resolve(homedir(),'projects/digitap-dev');
const profile=resolve(homedir(),'Library/Application Support/DigItap/LocalRuntime/digitap-dev/compose.json');
const expectedHash='f940f697ca75d55deab8b01ca47023ff7008202903b90c2c7a55944422103660';
const cliEnv={HOME:homedir(),PATH:process.env.PATH,COMPOSE_DISABLE_ENV_FILE:'1'};
const docker=args=>execFileSync('docker',['--context','desktop-linux',...args],{encoding:'utf8',stdio:['ignore','pipe','pipe'],env:cliEnv}).trim();
const compose=['compose','--project-name','digitap-dev','--file',profile];
try{
 assert.equal(process.cwd(),root);assert.equal(realpathSync(root),root);assert.equal(resolve(dirname(fileURLToPath(import.meta.url)),'..'),root);
 assert(process.env.NODE_ENV!=='production'&&!process.env.VERCEL&&!process.env.VERCEL_ENV);
 for(const [p,mode] of [[dirname(profile),0o700],[profile,0o600]]){const s=lstatSync(p);assert(!s.isSymbolicLink());assert.equal(s.uid,process.getuid());assert.equal(s.mode&0o777,mode);}
 const bytes=readFileSync(profile);assert.equal(createHash('sha256').update(bytes).digest('hex'),expectedHash);
 const model=JSON.parse(bytes);assert.equal(Object.keys(model.services).length,6);
 assert(docker(['context','inspect','desktop-linux','--format','{{.Endpoints.docker.Host}}']).startsWith('unix://'));
 const ids=docker([...compose,'ps','--all','--quiet']).split(/\s+/).filter(Boolean);assert.equal(ids.length,6);
 const containers=()=>JSON.parse(docker(['inspect',...ids]));const initial=containers();
 for(const c of initial){
  const s=Object.values(model.services).find(s=>'/'+s.container_name===c.Name);assert(s);assert.equal(c.Image,s.image);assert.equal(c.Config.Labels['com.supabase.cli.project'],'digitap-dev');
  assert(!c.State.Paused&&!c.State.Error&&!c.State.OOMKilled);assert.equal(c.State.ExitCode,0);assert.equal(c.HostConfig.Privileged,false);assert(!c.HostConfig.PublishAllPorts);assert.equal(c.HostConfig.PidMode,'');assert.equal((c.HostConfig.CapAdd??[]).length,0);
  assert(c.NetworkSettings.Networks['supabase_network_digitap-dev']);
  const requested=Object.entries(c.HostConfig.PortBindings??{}).flatMap(([key,bs])=>(bs??[]).map(b=>({...b,key})));const expected=s.ports??[];assert.equal(requested.length,expected.length);
  for(const p of expected)assert(requested.some(b=>b.HostIp==='127.0.0.1'&&b.HostPort===p.published&&b.key===p.target+'/tcp'));
  const mounts=s.volumes??[];assert.equal(c.Mounts.length,mounts.length);for(const m of mounts)assert(c.Mounts.some(a=>a.Type==='volume'&&a.Name===model.volumes[m.source].name&&a.Destination===m.target));
 }
 const running=initial.filter(c=>c.State.Running).length;assert(running===0||running===6,'Partial state requires explicit recovery; failed CIDs are never retried');
 if(running===0){
  assert(databaseStartGate(inspect()).pass);
  for(const port of [57651,57652,57654])await new Promise((ok,no)=>{const s=createServer();s.once('error',no);s.listen(port,'127.0.0.1',()=>s.close(ok));});
  for(const group of [['db'],['inbucket'],['auth','rest','storage'],['kong']]){
   docker([...compose,'start','--wait','--wait-timeout','120',...group]);
   for(const c of containers().filter(c=>c.State.Running)){
    const s=Object.values(model.services).find(s=>'/'+s.container_name===c.Name);const expected=s.ports??[];const actual=Object.entries(c.NetworkSettings.Ports??{}).flatMap(([key,bs])=>(bs??[]).map(b=>({...b,key})));assert.equal(actual.length,expected.length);
    for(const p of expected)assert(actual.some(b=>b.HostIp==='127.0.0.1'&&b.HostPort===p.published&&b.key===p.target+'/tcp'));
   }
  }
 }
 const observed=inspect();assert(boundary(observed).pass);assert(volumeSafety(observed.databaseConsumers).pass);assert((await probes()).pass);
 console.log('Infraestrutura local verificada. Next e migrations não foram iniciados; execute beta:check para o gate de aplicação.');
}catch{
 console.error('Inicialização bloqueada: perfil/estado/rede/volume/conectividade não comprovados. Nenhum CID falho é reutilizado; não executar up, pull ou recriação automática.');process.exitCode=1;
}
