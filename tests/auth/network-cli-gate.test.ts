import {it,expect,vi} from 'vitest';
import {EventEmitter} from 'node:events';
import path from 'node:path';
const calls=vi.hoisted(()=>({tcp:0}));
vi.mock('node:os',async importOriginal=>({...await importOriginal<typeof import('node:os')>(),networkInterfaces:()=>({fixture:[{address:'192.0.2.1',family:'IPv4',internal:false}]})}));
vi.mock('node:net',()=>({createConnection:({host}:{host:string})=>{calls.tcp++;const s=new EventEmitter() as EventEmitter&{destroy:()=>void;setTimeout:()=>void};s.destroy=()=>{};s.setTimeout=()=>{};queueMicrotask(()=>host==='127.0.0.1'?s.emit('connect'):s.emit('error',{code:'ECONNREFUSED'}));return s;}}));
vi.mock('node:child_process',()=>({execFileSync:(_cmd:string,args:string[])=>{
 expect(_cmd).toBe('docker');
 expect(args.slice(0,2)).toEqual(['--context','desktop-linux']);
 args=args.slice(2);
 if(args[0]==='ps')return args.includes('volume=digitap-patrimonial-20261201-db')?'writer1\nwriter2\n':'service1\nservice2\nservice3\n';
 if(args[0]==='network')return JSON.stringify([{Name:'supabase_network_digitap-dev',Driver:'bridge',Options:{'com.docker.network.bridge.host_binding_ipv4':'127.0.0.1'}}]);
 if(args[0]==='inspect'&&args[2].includes('mounts'))return ['writer1','writer2'].map(id=>JSON.stringify({id,running:true,paused:false,mounts:[{Name:'digitap-patrimonial-20261201-db',RW:true}]})).join('\n');
 return [['kong','8000/tcp','57651'],['db','5432/tcp','57652'],['inbucket','8025/tcp','57654']].map(([n,p,port])=>JSON.stringify({name:'/supabase_'+n+'_digitap-dev',running:true,paused:false,requested:{[p]:[{HostIp:'127.0.0.1',HostPort:port}]},runtime:{[p]:[{HostIp:'127.0.0.1',HostPort:port}]}})).join('\n');
}}));
it('CLI verify fails before TCP probes when two DB writers are observed',async()=>{
 const oldArgv=process.argv,oldExit=process.exitCode;
 const log=vi.spyOn(console,'log').mockImplementation(()=>{});
 process.argv=['node',path.resolve('operations/productive-memory/local-unblock/network-binding/check.mjs'),'--verify'];process.exitCode=0;
 try{await import('../../operations/productive-memory/local-unblock/network-binding/check.mjs');expect(process.exitCode).toBe(1);expect(calls.tcp).toBe(0);}finally{process.argv=oldArgv;process.exitCode=oldExit;log.mockRestore();}
});
