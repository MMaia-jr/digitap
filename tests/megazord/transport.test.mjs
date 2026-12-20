import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {newState,created,createBoundaryProxy} from '../../scripts/megazord-terminal.mjs';
const own='a'.repeat(64),other='b'.repeat(64),token='c'.repeat(64),run='mz-'+ 'd'.repeat(32);
function api(socket,method,path,body){return new Promise((ok,no)=>{const bytes=body?Buffer.from(JSON.stringify(body)):undefined;const q=http.request({socketPath:socket,method,path,agent:false,headers:bytes?{'content-type':'application/json','content-length':bytes.length}:{}},r=>{const bs=[];r.on('data',b=>bs.push(b));r.on('end',()=>ok({status:r.statusCode,body:JSON.parse(Buffer.concat(bs).toString()||'{}')}));});q.on('error',no);q.end(bytes);});}
test('HTTP real em sockets sintéticos: nega recurso alheio, marca criação e filtra listagem', {timeout:5000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'mz-wire-')),backend=join(dir,'b.sock'),front=join(dir,'p.sock'),calls=[];
 const engine=http.createServer(async(req,res)=>{let raw='';for await(const b of req)raw+=b;const body=raw?JSON.parse(raw):{};calls.push({path:req.url,body});
  const value=req.url==='/containers/'+own+'/json'?{Id:own,State:{Status:'exited',Running:false}}:req.url.startsWith('/images/')?{Config:{Volumes:{}}}:req.url.startsWith('/containers/create')?{Id:own}:req.url==='/containers/json'? [{Id:own},{Id:other}]:req.url==='/volumes/create'?{Name:body.Name,Labels:{}}:{};
  res.setHeader('content-type','application/json');res.end(JSON.stringify(value));
 });await new Promise(ok=>engine.listen(backend,ok));const s=newState({run,token,root:dir,images:['sha256:'+own]});const close=await createBoundaryProxy(backend,front,s,()=>{});
 try{
  assert.equal((await api(front,'POST','/containers/'+other+'/start',{})).status,403);assert.equal(calls.length,0);
  const absent=await api(front,'GET','/v1.55/containers/supabase_db_'+run+'/json');assert.equal(absent.status,404);assert.deepEqual(absent.body,{message:'No such container: supabase_db_'+run});assert.equal(calls.length,0);
  assert.equal((await api(front,'GET','/containers/'+other+'/json')).status,403);assert.equal(calls.length,0);
  const r=await api(front,'POST','/containers/create?name=supabase_db_'+run,{Image:'sha256:'+own,HostConfig:{NetworkMode:'none',PortBindings:{'5432/tcp':[{HostIp:'0.0.0.0',HostPort:'59852'}]}}});assert.equal(r.status,200);
  const create=calls.find(x=>x.path.startsWith('/containers/create')).body;assert.equal(create.Labels['digitap.megazord.owner'],token);assert.equal(create.HostConfig.PortBindings['5432/tcp'][0].HostIp,'127.0.0.1');
  assert.deepEqual((await api(front,'GET','/containers/json')).body,[{Id:own}]);
  assert.deepEqual((await api(front,'GET','/containers/supabase_db_'+run+'/json')).body,{Id:own,State:{Status:'exited',Running:false}});
  assert.equal((await api(front,'POST','/volumes/create',{Name:'supabase_db_'+run})).status,403);assert.equal(s.volumes.size,0);
  assert.equal((await api(front,'POST','/containers/'+own+'/start',{})).status,200);
 }finally{await close();engine.closeAllConnections();await new Promise(ok=>engine.close(ok));}
});
test('stream hijacked é encaminhado ao ID exato; alias não chega ao servidor', {timeout:5000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'mz-wire-')),backend=join(dir,'b.sock'),front=join(dir,'p.sock'),paths=[];
 const engine=http.createServer();const peers=new Set();engine.on('connection',s=>{peers.add(s);s.on('close',()=>peers.delete(s));});
 engine.on('upgrade',(req,socket)=>{paths.push(req.url);socket.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\nSYNTHETIC_STREAM');});
 await new Promise(ok=>engine.listen(backend,ok));const s=newState({run,token,root:dir,images:['sha256:'+own]}),name='supabase_db_'+run;created('container',{Id:own},s,name);const close=await createBoundaryProxy(backend,front,s,()=>{});
 let client;
 try{const text=await new Promise((ok,no)=>{client=net.connect(front,()=>client.write('GET /containers/'+name+'/attach?stream=1 HTTP/1.1\r\nHost: docker\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\n'));let data='';client.on('data',b=>{data+=b;if(data.includes('SYNTHETIC_STREAM'))ok(data);});client.on('error',no);});assert.ok(text.includes('101'));assert.deepEqual(paths,['/containers/'+own+'/attach?stream=1']);}
 finally{client?.destroy();await close();for(const peer of peers)peer.destroy();await new Promise(ok=>engine.close(ok));}
});
