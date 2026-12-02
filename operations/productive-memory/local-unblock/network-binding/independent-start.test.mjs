import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {runInNewContext} from 'node:vm';
const source=fs.readFileSync(process.env.DIGITAP_START_TEST_SOURCE??'scripts/start-local.mjs','utf8');
async function exercise(change=()=>{}){
 const kinds=['db','auth','rest','storage','kong','inbucket'],volume={database:{name:'digitap-patrimonial-20261201-db'},storage:{name:'supabase_storage_digitap-dev'},mailpit:{name:'supabase_mailpit_digitap-dev'}};
 const services=Object.fromEntries(kinds.map(k=>[k,{image:'sha256:'+k,container_name:'supabase_'+k+'_digitap-dev',volumes:k==='db'?[{type:'volume',source:'database',target:'/var/lib/postgresql/data'}]:[],ports:k==='db'?[{host_ip:'127.0.0.1',published:'57652',target:5432}]:k==='kong'?[{host_ip:'127.0.0.1',published:'57651',target:8000}]:k==='inbucket'?[{host_ip:'127.0.0.1',published:'57654',target:8025}]:[]} ]));
 const profile=JSON.stringify({services,volumes:volume}),digest=crypto.createHash('sha256').update(profile).digest('hex');
 const containers=kinds.map(k=>({Id:k,Name:'/supabase_'+k+'_digitap-dev',Config:{Image:services[k].image,Labels:{'com.supabase.cli.project':'digitap-dev'}},Image:services[k].image,State:{Running:false,Paused:false,Error:'',OOMKilled:false,ExitCode:0},HostConfig:{Privileged:false,PublishAllPorts:false,PidMode:'',NetworkMode:'supabase_network_digitap-dev',PortBindings:Object.fromEntries(services[k].ports.map(p=>[p.target+'/tcp',[{HostIp:p.host_ip,HostPort:p.published}]]))},NetworkSettings:{Networks:{supabase_network_digitap_dev:{}}},Mounts:services[k].volumes.map(v=>({Type:'volume',Name:volume[v.source].name,Destination:v.target}))}));
 for(const c of containers)c.NetworkSettings.Networks={'supabase_network_digitap-dev':{NetworkID:'new-network'}};
 const state={containers,profile,volumeSafe:true,portFree:true,starts:[],exitCode:0,pathsSafe:true};change(state);
 const process={cwd:()=>'/Users/fixture/projects/digitap-dev',getuid:()=>501,env:{HOME:'/Users/fixture',PATH:'/usr/bin'},exitCode:0};
 const createServer=()=>({once(_event,fn){this.error=fn;return this;},listen(_port,_host,fn){if(state.portFree)fn();else this.error(new Error('occupied'));return this;},close(fn){fn();}});
 const execFileSync=(_binary,args)=>{const op=args[2];if(op==='context')return 'unix:///fixture.sock';if(op==='network')return JSON.stringify([{Id:'new-network'}]);if(op==='inspect')return JSON.stringify(state.containers);if(op==='compose'&&args.includes('ps'))return kinds.join('\n');if(op==='compose'&&args.includes('start')){state.starts.push(args);for(const c of state.containers){c.State.Running=true;c.NetworkSettings.Ports=c.HostConfig.PortBindings;}return '';}throw new Error('Unexpected command');};
 const context={assert,execFileSync,createHash:crypto.createHash,readFileSync:()=>state.profile,lstatSync:p=>({uid:501,mode:p.endsWith('.json')?0o600:0o700,isFile:()=>true,isDirectory:()=>true,isSymbolicLink:()=>!state.pathsSafe}),realpathSync:p=>p,homedir:()=>'/Users/fixture',resolve:path.resolve,dirname:path.dirname,fileURLToPath:()=>'/Users/fixture/projects/digitap-dev/scripts/start-local.mjs',createServer,inspect:()=>({databaseConsumers:[]}),databaseStartGate:()=>({pass:state.volumeSafe}),boundary:()=>({pass:true}),volumeSafety:()=>({pass:true}),probes:async()=>({pass:true}),process,console:{log(){},error(){}}};
 const code=source.replace(/^import .*;\n/gm,'').replaceAll('import.meta.url','"fixture:module"').replace('f940f697ca75d55deab8b01ca47023ff7008202903b90c2c7a55944422103660',digest);
 await runInNewContext('(async()=>{'+code+'})()',context);state.exitCode=process.exitCode;return state;
}
test('canonical start only starts the six existing scoped services, no create/up/pull',async()=>{const s=await exercise();assert.equal(s.exitCode,0);assert.equal(s.starts.length,4);assert(s.starts.every(a=>!a.includes('create')&&!a.includes('up')&&!a.includes('pull')));});
for(const [name,mutate] of [['tampered profile',s=>s.profile+=' '],['wildcard binding',s=>s.containers[0].HostConfig.PortBindings['5432/tcp'][0].HostIp='0.0.0.0'],['paused volume writer',s=>s.volumeSafe=false],['occupied new port',s=>s.portFree=false],['lost network after failed start',s=>s.containers[0].NetworkSettings.Networks={}],['mixed live/stopped state',s=>s.containers[0].State.Running=true],['symlink profile',s=>s.pathsSafe=false]])test('canonical start blocks '+name+' before starting',async()=>{const s=await exercise(mutate);assert.equal(s.exitCode,1);assert.equal(s.starts.length,0);});
