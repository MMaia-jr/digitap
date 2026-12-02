// Opt-in local measurement using the existing fixture, transaction and services.
import {it,expect,vi} from 'vitest';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {writeFileSync,existsSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import os from 'node:os';
import {Client} from 'pg';
import {createClient,type SupabaseClient,type User} from '@supabase/supabase-js';
import {createIdeasService,ideaView} from '../../src/lib/ideas/service.server';
import {createActivityService} from '../../src/lib/activities/service.server';
import {withTransaction,closeDatabasePool,type Sql,type Transaction} from '../../src/lib/database.server';
vi.mock('server-only',()=>({}));

it.skipIf(process.env.DIGITAP_MEMORY_BENCHMARK!=='1')('benchmark local 10/100/1000: backend + Auth real, sem alegar navegador',async()=>{
 if(process.env.A_PRACA_ALLOW_FIXTURE_CLEANUP!=='1')throw Error('Autorização explícita de fixtures requerida.');
 const output=process.env.DIGITAP_MEMORY_BENCHMARK_OUTPUT??'operations/productive-memory/benchmark-20261201-raw.json';
 if(!/^operations\/productive-memory\/benchmark-[a-zA-Z0-9-]+-raw\.json$/.test(output))throw Error('Saída fora do acervo autorizado.');
 if(existsSync(output))throw Error('Preservar execução anterior; não sobrescrever resultados.');
 const local=JSON.parse(execFileSync('./node_modules/.bin/supabase',['status','--output','json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env,SUPABASE_TELEMETRY_DISABLED:'1'}}));
 const url=new URL(local.DB_URL);
 if(local.API_URL!=='http://127.0.0.1:56151'||url.hostname!=='127.0.0.1'||url.port!=='56152'||url.pathname!=='/postgres')throw Error('Somente stack local autorizada.');
 vi.stubEnv('SUPABASE_DB_URL',local.DB_URL);
 const db=new Client(local.DB_URL);await db.connect();
 const raw:{[key:string]:unknown}={status:'RUNNING',scope:'LOCAL_SERVICE_AND_AUTH_ONLY; browser prerequisite failed',startedAt:new Date().toISOString(),
  environment:{node:process.version,platform:process.platform,arch:process.arch,osRelease:os.release(),logicalCpus:os.cpus().length,totalMemoryBytes:os.totalmem(),mode:'Vitest, single worker, native local PostgreSQL/Auth; no Next server or browser'},
  method:{volumes:[10,100,1000],repetitions:20,warmupIterations:2,volumeOrder:'ascending',cache:'warm after seeding; not reset',sqlCoverage:'Statements inside injected service transaction; excludes BEGIN/COMMIT/timeouts and Auth internals',byteCoverage:'JSON UTF8 result projection + SDK HTTP request/decoded response bodies, not PostgreSQL wire/RSC/browser bytes',resourceCoverage:'Benchmark worker CPU and endpoint RSS samples; not application/server/PostgreSQL/container resources',clock:'performance.now',retryPolicy:'none',browserJourney:false},preparation:[],samples:[],auth:[],errors:[],cleanup:null};
 type Sample={volume:number;iteration:number;stage:string;ms:number;queries:number;reads:number;writes:number;sqlResultRows:number;sqlResultJsonBytes:number;http:number;httpRequestBodyBytes:number;httpResponseBodyBytes:number;resultJsonBytes:number;cpuUserUs:number;cpuSystemUs:number;rssBefore:number;rssAfter:number;success:boolean};
 let active:Sample|null=null;
 const fetcher:typeof fetch=async(input,init)=>{
  const target=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);
  if(target.origin!==local.API_URL)throw Error('OUTSIDE_LOCAL_AUTH_BLOCKED');
  const response=await fetch(input,{...init,signal:init?.signal??AbortSignal.timeout(5000)});
  if(active){active.http++;active.httpRequestBodyBytes+=typeof init?.body==='string'?Buffer.byteLength(init.body):0;active.httpResponseBodyBytes+=(await response.clone().arrayBuffer()).byteLength;}
  return response;
 };
 const admin=createClient(local.API_URL,local.SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:fetcher}});
 type Fixture={id:string;subject:string;email:string;password:string;client:SupabaseClient;user:User|null};
 const fixtures:Fixture[]=[],activities:string[]=[];
 const preparation=raw.preparation as object[],samples=raw.samples as Sample[],auth=raw.auth as Sample[];
 const empty={estado:'revisao_humana_pendente' as const,verificacao:'nao_verificada' as const,dados:{sujeitos:[],projetos:[],atividades:[],capacidades:[],relacoes:[],fontes:[],informacoes_nao_verificadas:[]}};
 const tx:Transaction=operation=>withTransaction(sql=>operation({query:(async(text:string,values?:unknown[])=>{
  if(active){active.queries++;const withoutLock=text.replace(/for\s+(?:no\s+key\s+)?update/gi,'');if(/^\s*(?:insert|update|delete)\b/i.test(text)||/^\s*with\b/i.test(text)&&/\b(?:insert|update|delete)\b/i.test(withoutLock))active.writes++;else active.reads++;}
  const result=await sql.query(text,values);
  if(active){active.sqlResultRows+=result.rows.length;active.sqlResultJsonBytes+=Buffer.byteLength(JSON.stringify(result.rows));}
  return result;
 }) as Sql['query']}));
 const ideas=createIdeasService(tx);
 async function measure<T>(volume:number,iteration:number,stage:string,operation:()=>Promise<T>,destination=samples):Promise<T>{
  const sample:Sample={volume,iteration,stage,ms:0,queries:0,reads:0,writes:0,sqlResultRows:0,sqlResultJsonBytes:0,http:0,httpRequestBodyBytes:0,httpResponseBodyBytes:0,resultJsonBytes:0,cpuUserUs:0,cpuSystemUs:0,rssBefore:process.memoryUsage().rss,rssAfter:0,success:false};
  const cpu=process.cpuUsage(),start=performance.now();active=sample;
  try{const result=await operation();sample.resultJsonBytes=Buffer.byteLength(JSON.stringify(result)??'null');sample.success=true;return result;}
  finally{sample.ms=performance.now()-start;const used=process.cpuUsage(cpu);sample.cpuUserUs=used.user;sample.cpuSystemUs=used.system;sample.rssAfter=process.memoryUsage().rss;destination.push(sample);active=null;}
 }
 async function fixture(label:string):Promise<Fixture>{
  const email=`bench-memory-${randomUUID()}@example.invalid`,password=randomUUID()+'Aa1!';
  const created=await admin.auth.admin.createUser({email,password,email_confirm:true});if(created.error||!created.data.user)throw Error('FIXTURE_AUTH_CREATE_FAILED');
  const f:Fixture={id:created.data.user.id,subject:'',email,password,user:null,client:createClient(local.API_URL,local.PUBLISHABLE_KEY??local.ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:fetcher}})};fixtures.push(f);
  const profile=await admin.rpc('criar_pf_com_sujeito',{p_auth_user_id:f.id,p_nome_publico:'Benchmark sintético '+label});if(profile.error||!profile.data)throw Error('FIXTURE_PROFILE_CREATE_FAILED');f.subject=profile.data;return f;
 }
 async function signIn(f:Fixture){const r=await f.client.auth.signInWithPassword({email:f.email,password:f.password});if(r.error||!r.data.user)throw Error('LOCAL_AUTH_SIGNIN_FAILED');f.user=r.data.user;return {authenticated:true};}
 async function signOut(f:Fixture){const r=await f.client.auth.signOut({scope:'local'});if(r.error)throw Error('LOCAL_AUTH_SIGNOUT_FAILED');f.user=null;return {signedOut:true};}
 function activityService(f:Fixture){return createActivityService({transaction:tx,verifyUser:async()=>f.user});}
 try{
  expect((await db.query("select count(*)::int n from auth.users where email like 'bench-memory-%@example.invalid'")).rows[0].n).toBe(0);
  const outsider=await fixture('outra conta');
  const prepared=[];
  // All data preparation ends before any measured authentication or recovery.
  for(const volume of [10,100,1000]){
   const start=performance.now(),owner=await fixture('titular '+volume);let target='';
   await withTransaction(async sql=>{const seed=createIdeasService(operation=>operation(sql));for(let i=0;i<volume;i++){
    const row=await seed.create(owner.id,{title:`Decisão empresarial sintética ${i}`,originalText:'Ata sintética: equipe de demonstração. Decisão anterior: reservar dez unidades. Fonte declarada, sem valor financeiro ou dados pessoais.',originalInterpretation:empty,revisedInterpretation:empty});target=row.id;
   }});
   await ideas.update(owner.id,target,{expectedVersion:1,title:'Decisão empresarial vigente — fonte sintética',revisedText:'Revisão da ata sintética pela equipe de demonstração: preparar vinte unidades para a próxima atividade privada.',revisedInterpretation:null});
   await ideas.confirmDecisions(owner.id,target,{expectedVersion:2,decisions:[{chave:'quantidade',estado:'PROVISÓRIO',descricao:'Dez unidades, ainda provisório.'}]});
   await ideas.confirmDecisions(owner.id,target,{expectedVersion:3,decisions:[{chave:'quantidade',estado:'DEFINIDO',descricao:'Vinte unidades, decisão vigente da titular.'}]});
   prepared.push({volume,owner,target});preparation.push({volume,records:volume,decisionRevisions:2,elapsedMs:performance.now()-start});
  }
  raw.preparationFinishedAt=new Date().toISOString();
  for(const {volume,owner,target} of prepared){
   await measure(volume,-1,'auth-initial',()=>signIn(owner),auth);
   const service=activityService(owner);let last='';
   for(let iteration=-2;iteration<20;iteration++){
    const beginning=samples.length,start=performance.now();
    const list=await measure(volume,iteration,'list-authorized',async()=>(await ideas.list(owner.id)).map(ideaView));expect(list).toHaveLength(volume);expect(list.some(r=>r.id===target)).toBe(true);
    const recovered=await measure(volume,iteration,'recover-current',()=>ideas.recover(owner.id,target));expect(recovered.decisions?.[0]).toMatchObject({estado:'DEFINIDO',versao_ideia:4});
    const history=await measure(volume,iteration,'history-and-author',async()=>{
     const history=await ideas.decisionHistory(owner.id,target);
     const authors=await tx(sql=>sql.query('select distinct autor_id from public.ideia_decisoes_revisoes where ideia_id=$1',[target]));
     expect(authors.rows).toEqual([{autor_id:owner.id}]);return history;
    });expect(history.history.map(r=>r.estado)).toEqual(['DEFINIDO','PROVISÓRIO']);
    const activity=await measure(volume,iteration,'reuse-private-activity',()=>service.convertIdea(target,{versao_esperada:4,pedido_id:randomUUID(),titulo:`Atividade sintética benchmark ${volume} ${iteration}`,descricao:'Preparação privada baseada na decisão vigente e na ata sintética da equipe.',inicio_previsto:new Date(Date.now()+86400000).toISOString(),orientacao_acesso:'Acesso sintético a confirmar.',referencia_oficial:null}));activities.push(activity.id);last=activity.id;
    const snapshot=await measure(volume,iteration,'read-origin-snapshot',()=>service.getIdeaDecisionSnapshot(activity.id));expect(snapshot?.decisoes[0]).toMatchObject({estado:'DEFINIDO',versao_ideia:4});
    const detail=await measure(volume,iteration,'recover-private-activity',()=>service.get(activity.id));expect(detail.estado_editorial).toBe('rascunho');
    samples.push({volume,iteration,stage:'backend-total',ms:performance.now()-start,queries:samples.slice(beginning).reduce((n,s)=>n+s.queries,0),reads:0,writes:0,sqlResultRows:0,sqlResultJsonBytes:0,http:0,httpRequestBodyBytes:0,httpResponseBodyBytes:0,resultJsonBytes:0,cpuUserUs:0,cpuSystemUs:0,rssBefore:0,rssAfter:0,success:true});
   }
   await measure(volume,-1,'auth-logout',()=>signOut(owner),auth);
   await measure(volume,-1,'auth-new-login',()=>signIn(owner),auth);
   const readback=await measure(volume,-1,'new-auth-service-readback',()=>activityService(owner).getIdeaDecisionSnapshot(last),auth);expect(readback?.versao_ideia).toBe(4);
   await measure(volume,-1,'other-account-login',()=>signIn(outsider),auth);
   await measure(volume,-1,'other-account-denial',async()=>{await expect(ideas.recover(outsider.id,target)).rejects.toMatchObject({status:404});await expect(activityService(outsider).getIdeaDecisionSnapshot(last)).rejects.toMatchObject({status:404});return {denied:true};},auth);
   await signOut(outsider);await signOut(owner);
  }
  raw.status='PASS_LOCAL_BACKEND_AUTH_ONLY';
 }catch(error){raw.status='FAIL';(raw.errors as object[]).push({name:error instanceof Error?error.name:'Unknown',message:error instanceof Error?error.message:'benchmark failed'});throw error;}
 finally{
  active=null;await closeDatabasePool();
  try{
   for(const f of fixtures)if(f.user)await signOut(f);
   await db.query('begin');
   await db.query("delete from public.eventos_editoriais where objeto_tipo='atividade' and objeto_id=any($1::uuid[])",[activities]);
   await db.query('delete from public.atividades where id=any($1::uuid[])',[activities]);
   await db.query('delete from public.ideias_privadas where owner_id=any($1::uuid[])',[fixtures.map(f=>f.id)]);
   await db.query('delete from public.vinculos_publicadores where sujeito_id=any($1::uuid[])',[fixtures.map(f=>f.subject).filter(Boolean)]);
   await db.query('delete from public.pessoas_fisicas where sujeito_id=any($1::uuid[])',[fixtures.map(f=>f.subject).filter(Boolean)]);
   await db.query('delete from public.sujeitos_publicadores where id=any($1::uuid[])',[fixtures.map(f=>f.subject).filter(Boolean)]);
   await db.query('delete from public.contas_acesso where auth_user_id=any($1::uuid[])',[fixtures.map(f=>f.id)]);
   await db.query('commit');
   for(const f of fixtures){const r=await admin.auth.admin.deleteUser(f.id);if(r.error)throw Error('FIXTURE_AUTH_CLEANUP_FAILED');}
   const remaining=(await db.query('select (select count(*)::int from auth.users where id=any($1::uuid[])) users,(select count(*)::int from public.ideias_privadas where owner_id=any($1::uuid[])) ideas,(select count(*)::int from public.atividades where id=any($2::uuid[])) activities',[fixtures.map(f=>f.id),activities])).rows[0];
   expect(remaining).toEqual({users:0,ideas:0,activities:0});raw.cleanup={status:'PASS',remaining,scope:'Only own tracked fixture IDs; no stale namespace cleanup'};
  }catch(error){await db.query('rollback').catch(()=>{});raw.cleanup={status:'FAIL',name:error instanceof Error?error.name:'unknown'};throw error;}
  finally{await db.end();vi.unstubAllEnvs();raw.finishedAt=new Date().toISOString();raw.workerResourceUsage=process.resourceUsage();writeFileSync(output,JSON.stringify(raw,null,2)+'\n');}
 }
},180000);
