import {test} from 'node:test';
import assert from 'node:assert/strict';
import {writeBoundaryFailure,canonicalPath,newState,admit,created,filterList,rollbackRequests,makePlan,checkPlan,receipt} from '../../scripts/megazord-terminal.mjs';
const id='a'.repeat(64),foreign='b'.repeat(64);
const state=()=>newState({run:'mz-'+ '1'.repeat(32),token:'2'.repeat(64),root:'/tmp/mz-test',images:['sha256:'+id]});
const owned=(_kind,name)=>({Id:id,ID:id,Name:name,Labels:{'digitap.megazord.owner':'2'.repeat(64)}});
test('barreira nega start/exec/delete de qualquer container não criado nesta execução',()=>{
 for(const method of ['POST','DELETE'])for(const suffix of ['start','stop','exec',''])assert.throws(()=>admit(method,'/containers/'+foreign+'/'+suffix,{},state()));
});
test('nega daemon remoto, imagens novas, prune, build, reset, secrets e caminhos API desconhecidos',()=>{
 for(const path of ['/images/create','/images/prune','/volumes/prune','/containers/prune','/build','/secrets/create','/unknown'])assert.throws(()=>admit('POST',path,{},state()));
});
test('container create recebe marcador novo e somente portas loopback e imagem existente',()=>{
 const s=state(),b=admit('POST','/containers/create?name=supabase_db_'+s.run,{Image:'sha256:'+id,HostConfig:{NetworkMode:'none',PortBindings:{'5432/tcp':[{HostIp:'',HostPort:'59852'}]}}},s);
 assert.equal(b.Labels['digitap.megazord.owner'],s.token);assert.equal(b.HostConfig.PortBindings['5432/tcp'][0].HostIp,'127.0.0.1');
});
test('nega bind de host externo, modo host, privilégios, volumes anônimos e devices',()=>{
 for(const HostConfig of [{Binds:['/etc:/x']},{NetworkMode:'host'},{Privileged:true},{Devices:[{}]},{Binds:['unknown:/x']},{VolumesFrom:['foreign']},{Mounts:[{Type:'bind',Source:'/etc',Target:'/x'}]}])
  assert.throws(()=>admit('POST','/containers/create?name=supabase_db_'+state().run,{Image:'sha256:'+id,HostConfig},state()));
});
test('volume existente não é adotado mesmo com o mesmo nome de projeto',()=>{
 const s=state();assert.throws(()=>created('volume',{Name:'supabase_db_'+s.run,Labels:{}},s));assert.equal(s.volumes.size,0);
});
test('ID de container somente entra no ledger após resposta de criação válida',()=>{
 const s=state();created('container',{Id:id},s);assert.equal(s.containers.has(id),true);assert.doesNotThrow(()=>admit('POST','/containers/'+id+'/start',{},s));
 assert.throws(()=>created('container',{Id:'truncado'},s));
});
test('nomes não substituem IDs exatos de execução para operações mutáveis',()=>{
 const s=state();created('container',{Id:id},s);assert.throws(()=>admit('POST','/containers/'+id.slice(0,12)+'/start',{},s));
});
test('listagens entregues ao bootstrap não revelam nem permitem adoção de recursos alheios',()=>{
 const s=state();created('container',{Id:id},s);assert.deepEqual(filterList('containers',[{Id:id},{Id:foreign}],s),[{Id:id}]);
});
test('rollback não faz prune/rm nem remove volume por nome; só para IDs próprios ainda marcados',()=>{
 const s=state();created('container',{Id:id},s);const ops=rollbackRequests(s,[owned('container','db')]);
 assert.deepEqual(ops,[{method:'POST',path:'/containers/'+id+'/stop?t=10'}]);assert.throws(()=>rollbackRequests(s,[{Id:id,Config:{Labels:{}}}]));
});
const snapshot={engine:'local-engine',memory:8*1024**3,disk:20*1024**3,portsFree:true,collisions:[],images:['sha256:'+id]};
test('plano é somente leitura e fixa HEAD/migrations/capacidade/engine; drift bloqueia',()=>{
 const p=makePlan({head:'27713f0f2899755e30c7518cf460e8ef97b34fab',digest:id,snapshot,run:'mz-'+ '1'.repeat(32),at:1000});
 assert.equal(p.readOnly,true);assert.equal(p.resources.project,p.run);assert.equal(p.capacity.vmDiskFree,null);assert.equal(p.ready,true);
 assert.doesNotThrow(()=>checkPlan(p,{...p},1001));assert.throws(()=>checkPlan(p,{...p,digest:foreign},1001));assert.throws(()=>checkPlan(p,p,1000+901000));
});
test('colisão, capacidade insuficiente ou portas ocupadas bloqueiam antes do bootstrap',()=>{
 for(const delta of [{collisions:['volume']},{portsFree:false},{memory:1},{disk:1}])assert.equal(makePlan({head:id,digest:id,snapshot:{...snapshot,...delta},run:'mz-'+ '1'.repeat(32),at:1000}).ready,false);
});
test('recibo não serializa erro bruto, senha, chave ou resposta de sessão',()=>{
 const r=receipt({state:'BLOCKED',phase:'auth',error:new Error('password=segredo'),password:'segredo',key:'sb_secret_abc',resources:{containers:[id]}});
 assert.equal(JSON.stringify(r).includes('segredo'),false);assert.equal(JSON.stringify(r).includes('sb_secret'),false);assert.equal(r.state,'BLOCKED');
});

test('nega a conexão de containers novos a bridge/default e publicação de portas não planejadas',()=>{
 for(const h of [{NetworkMode:'bridge'},{NetworkMode:'default'},{PublishAllPorts:true}])assert.throws(()=>admit('POST','/containers/create?name=supabase_db_'+state().run,{Image:'sha256:'+id,HostConfig:h},state()));
});
test('plano com horário não numérico não passa na expiração',()=>{
 const p=makePlan({head:'27713f0f2899755e30c7518cf460e8ef97b34fab',digest:id,snapshot,run:'mz-'+ '1'.repeat(32),at:1000});assert.throws(()=>checkPlan({...p,at:'invalid'},p,1001));
});
test('inspect de nome próprio ainda não criado retorna not-found sem consultar recurso existente',()=>{
 try{admit('GET','/containers/supabase_db_'+state().run+'/json',{},state());assert.fail('deveria recusar');}catch(e){assert.equal(e.code,'OBJECT_NOT_CREATED');}
});
test('um volume criado com marcador exclusivo pode ser montado; nenhum outro nome pode',()=>{
 const s=state(),name='supabase_db_'+s.run;created('volume',{Name:name,Labels:{'digitap.megazord.owner':s.token}},s);
 const body={Image:'sha256:'+id,HostConfig:{NetworkMode:'none',Binds:[name+':/data']}};
 assert.doesNotThrow(()=>admit('POST','/containers/create?name=supabase_db_'+s.run,body,s));
 assert.throws(()=>admit('POST','/containers/create?name=supabase_db_'+s.run,{...body,HostConfig:{NetworkMode:'none',Binds:['preexisting:/data']}},s));
});
test('rede nova usa ID retornado pela criação, sem permitir conexão de container alheio',()=>{
 const s=state();created('network',{Id:foreign},s,'supabase_network_'+s.run);created('container',{Id:id},s);
 assert.doesNotThrow(()=>admit('POST','/networks/'+foreign+'/connect',{Container:id},s));
 assert.throws(()=>admit('POST','/networks/'+foreign+'/connect',{Container:'c'.repeat(64)},s));
});
test('imagem ausente é bloqueada, sem download implícito',()=>assert.throws(()=>admit('POST','/containers/create?name=supabase_db_'+state().run,{Image:'unknown',HostConfig:{NetworkMode:'none'}},state())));
test('barreira também vale em caminhos versionados da Docker API',()=>assert.throws(()=>admit('POST','/v1.47/containers/'+foreign+'/start',{},state())));
test('campos extras em resources não vazam para o recibo',()=>{
 const r=receipt({state:'BLOCKED',phase:'bootstrap',resources:{containers:[id],password:'segredo'},checks:[]});assert.equal(JSON.stringify(r).includes('segredo'),false);
});

test('streams attach também usam ID imutável, nunca alias que possa ser substituído',()=>{
 const s=state(),name='supabase_db_'+s.run;created('container',{Id:id},s,name);assert.equal(canonicalPath('/v1.47/containers/'+name+'/attach?stream=1',s),'/v1.47/containers/'+id+'/attach?stream=1');
});
test('connect substitui o alias de container pelo ID imutável no corpo',()=>{
 const s=state(),name='supabase_db_'+s.run;created('network',{Id:otherId()},s);created('container',{Id:id},s,name);assert.equal(admit('POST','/networks/'+otherId()+'/connect',{Container:name},s).Container,id);
});
function otherId(){return 'e'.repeat(64);}
test('create substitui aliases de rede por IDs tanto no HostConfig quanto nos endpoints',()=>{
 const s=state(),name='supabase_network_'+s.run;created('network',{Id:otherId()},s,name);
 const r=admit('POST','/containers/create?name=supabase_db_'+s.run,{Image:'sha256:'+id,HostConfig:{NetworkMode:name},NetworkingConfig:{EndpointsConfig:{[name]:{}}}},s);assert.equal(r.HostConfig.NetworkMode,otherId());assert.deepEqual(Object.keys(r.NetworkingConfig.EndpointsConfig),[otherId()]);
});

function boundaryFailure(method,path,s,error){
 if(!error){try{admit(method,path,{},s);assert.fail('expected refusal');}catch(e){error=e;}}
 const response={status:null,headers:{},body:null,writeHead(status,headers={}){this.status=status;this.headers=headers;return this;},end(body){this.body=JSON.parse(body);return this;}};
 writeBoundaryFailure(response,error,method,path,s);return response;
}
test('inspect próprio ainda não criado:404 JSON Docker No such container, sem inventar saúde',()=>{
 const s=state(),name='supabase_db_'+s.run,r=boundaryFailure('GET','/v1.55/containers/'+name+'/json',s);
 assert.equal(r.status,404);assert.equal(r.headers['Content-Type'],'application/json');assert.deepEqual(r.body,{message:'No such container: '+name});assert.equal(s.containers.size,0);
});
test('inspect próprio existente permanece autorizado e encaminhado pelo ID imutável',()=>{
 const s=state(),name='supabase_db_'+s.run;created('container',{Id:id},s,name);assert.doesNotThrow(()=>admit('GET','/v1.55/containers/'+name+'/json',{},s));assert.equal(canonicalPath('/v1.55/containers/'+name+'/json',s),'/v1.55/containers/'+id+'/json');
 assert.equal(boundaryFailure('GET','/containers/'+name+'/json',s,{code:'OBJECT_NOT_CREATED'}).status,403);
});
test('inspect alheio é negado; nenhum nome alheio aparece como No such container',()=>{
 const r=boundaryFailure('GET','/containers/'+foreign+'/json',state());assert.equal(r.status,403);assert.deepEqual(r.body,{message:'MEGAZORD Docker boundary denied'});
});
test('IDs inválidos e operações não autorizadas não viram404',()=>{
 const s=state(),name='supabase_db_'+s.run;
 for(const [method,path] of [['GET','/containers/%2e%2e%2f'+name+'/json'],['GET','/containers/truncado/json'],['POST','/containers/'+name+'/start'],['DELETE','/containers/'+name]])assert.equal(boundaryFailure(method,path,s).status,403);
 assert.equal(boundaryFailure('GET','/containers/'+name+'/json',s,new Error('falha genérica')).status,403);
});
