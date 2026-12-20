// Opt-in physical service journey. Only the server-only import marker is mocked.
// Auth, PostgreSQL, services, commit/rollback and persisted reads are real.
import {it,expect,vi} from 'vitest';
import {readFileSync,writeFileSync,lstatSync,openSync,closeSync,constants} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {dirname,resolve} from 'node:path';
import {Client} from 'pg';
import {createClient} from '@supabase/supabase-js';
import {createIdeasService} from '../../src/lib/ideas/service.server';
import {createActivityService} from '../../src/lib/activities/service.server';
import {createMemoryService} from '../../src/lib/memory/service.server';
import {createPublicMemory} from '../../src/lib/memory/read.server';
import type {Transaction} from '../../src/lib/database.server';
vi.mock('server-only',()=>({}));
type Connection={run:string;api:string;db:string;secret:string;publishable:string;token:string;fixture:string;receipt:string};
type Actor={id:string;subject:string;email:string;password:string};
type Fixture={a:Actor;b:Actor;memory:string;idea:string;activity:string;result:string;original:string;command:Record<string,unknown>};
function privateRead<T>(path:string):T{const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);try{if(lstatSync(path).mode&0o077)throw Error('PRIVATE_FILE_REQUIRED');return JSON.parse(readFileSync(fd,'utf8'));}finally{closeSync(fd);}}
const enabled=Boolean(process.env.MEGAZORD_CONNECTION_FILE);
it.skipIf(!enabled)('memória → ideia revisada → atividade privada → resultado → outro processo/sessão → apagamento',async()=>{
 const file=process.env.MEGAZORD_CONNECTION_FILE!,local=privateRead<Connection>(file),stage=process.env.MEGAZORD_STAGE;
 if(!['create','recover'].includes(stage??'')||!/^mz-[a-f0-9]{32}$/.test(local.run)||! /^[a-f0-9]{64}$/.test(local.token))throw Error('INVALID_RUN');
 const dbUrl=new URL(local.db);
 if(local.api!=='http://127.0.0.1:59851'||dbUrl.hostname!=='127.0.0.1'||dbUrl.port!=='59852'||dbUrl.pathname!=='/postgres'||dbUrl.username!=='postgres'||dbUrl.search||dbUrl.hash)throw Error('ISOLATED_ENDPOINT_REQUIRED');
 for(const path of [local.fixture,local.receipt])if(dirname(resolve(path))!==dirname(resolve(file)))throw Error('OUTPUT_OUTSIDE_RUN');
 const db=new Client({connectionString:local.db,connectionTimeoutMillis:5000});await db.connect();
 const opts={auth:{persistSession:false,autoRefreshToken:false}};
 const tx:Transaction=async operation=>{await db.query('begin');try{await db.query("set local statement_timeout='10s'");const r=await operation(db);await db.query('commit');return r;}catch(e){await db.query('rollback');throw e;}};
 const client=()=>createClient(local.api,local.publishable,opts);
 const checks:{property:string;state:string}[]=[];
 const priorChecks=stage==='recover'?privateRead<{checks:typeof checks}>(local.receipt).checks:[];
 const done=(property:string)=>{checks.push({property,state:'PASS'});writeFileSync(local.receipt,JSON.stringify({state:'RUNNING_'+stage,checks:[...priorChecks,...checks]}),{mode:0o600});};
 const ca=client(),cb=client();
 const user=async(c:ReturnType<typeof client>)=>{const r=await c.auth.getUser();if(r.error)throw Error('REAL_AUTH_VERIFICATION_FAILED');return r.data.user;};
 const services=(c:ReturnType<typeof client>)=>({memory:createMemoryService({transaction:tx,actor:()=>user(c)}),activity:createActivityService({transaction:tx,verifyUser:()=>user(c)})});
 async function login(c:ReturnType<typeof client>,a:Actor){const r=await c.auth.signInWithPassword({email:a.email,password:a.password});expect(r.error).toBeNull();expect(r.data.user?.id).toBe(a.id);}
 try{
  const anchor=(await db.query('select run,token from megazord_proof.identity')).rows;expect(anchor).toEqual([{run:local.run,token:local.token}]);done('database_run_anchor');
  const ideas=createIdeasService(tx),empty={estado:'revisao_humana_pendente' as const,verificacao:'nao_verificada' as const,dados:{sujeitos:[],projetos:[],atividades:[],capacidades:[],relacoes:[],fontes:[],informacoes_nao_verificadas:[]}};
  if(stage==='create'){
   expect(Number((await db.query('select count(*)::int n from auth.users')).rows[0].n)).toBe(0);
   const admin=createClient(local.api,local.secret,opts);
   async function actor(label:string):Promise<Actor>{const email=`${local.run}-${label}@example.invalid`,password=randomUUID()+'Aa1!';const r=await admin.auth.admin.createUser({email,password,email_confirm:true});if(r.error||!r.data.user)throw Error('SYNTHETIC_AUTH_CREATE_FAILED');const p=await admin.rpc('criar_pf_com_sujeito',{p_auth_user_id:r.data.user.id,p_nome_publico:'Pessoa sintética MEGAZORD '+label});if(p.error||!p.data)throw Error('SYNTHETIC_PROFILE_CREATE_FAILED');return{id:r.data.user.id,subject:p.data,email,password};}
   const a=await actor('A'),b=await actor('B');await login(ca,a);await login(cb,b);done('real_auth_A_B');
   const own=services(ca),other=services(cb);
   const content={title:'Aprendizado sintético MEGAZORD',text:'O registro sintético anterior recomenda revisar os materiais antes de realizar uma oficina privada.',kind:'conhecimento',qualification:'Relato sintético para homologação',start:null,end:null,precision:'Data do registro',sources:[{title:'Fonte sintética local',author:'Conta sintética A',nature:'Autorrelato sintético',date:null,url:null,license:null,pages:null}],limits:'Não representa pessoa, evento ou resultado real.',public:false,projectIds:[]};
   const mem=await own.memory.save({subjectId:a.subject,expectedVersion:0,requestId:randomUUID(),content});
   const recovered=(await own.memory.history(mem.id)).find(x=>x.version===1)!;expect(recovered.text).toBe(content.text);expect(recovered.public).toBe(false);expect(recovered.sources[0].title).toBe(content.sources[0].title);done('private_memory_source_version_persisted');
   await expect(other.memory.history(mem.id)).rejects.toMatchObject({status:404});await expect(createPublicMemory(tx).get(mem.id)).rejects.toMatchObject({status:404});done('memory_other_account_and_public_denied');
   const original=`Próxima ação sintética. Fonte: ${recovered.title}; versão ${recovered.version}. Trecho literal: ${recovered.text}. Limite: ${recovered.limits}`;
   const idea=await ideas.create(a.id,{title:'Intenção sintética revisável',originalText:original,originalInterpretation:empty,revisedInterpretation:empty});
   const reviewed=original+' Revisão humana sintética: conferir materiais e registrar o resultado; nenhuma publicação autorizada.';
   const revised=await ideas.update(a.id,idea.id,{expectedVersion:1,title:'Próxima ação sintética revisada',revisedText:reviewed,revisedInterpretation:null});expect(revised.version).toBe(2);done('idea_explicit_review_persisted');
   const command={versao_esperada:2,pedido_id:randomUUID(),titulo:'Oficina privada sintética',descricao:'Preparar e conferir os materiais da oficina sintética, sem publicação.',inicio_previsto:new Date(Date.now()-86400000).toISOString(),retrospectiva:true,orientacao_acesso:'Somente exercício sintético local.',referencia_oficial:null};
   const activity=await own.activity.convertIdea(idea.id,command);expect(activity.estado_editorial).toBe('rascunho');expect((await own.activity.convertIdea(idea.id,command)).repetida).toBe(true);
   expect(Number((await db.query('select count(*)::int n from public.atividades where id=$1',[activity.id])).rows[0].n)).toBe(1);done('private_conversion_idempotent');
   const origin=await own.activity.getIdeaOriginSnapshot(activity.id);expect(origin).toMatchObject({ideaId:idea.id,version:2,text:reviewed});
   await ideas.update(a.id,idea.id,{expectedVersion:2,title:'Ideia revisada depois da conversão',revisedText:'Revisão sintética posterior; não deve reescrever a origem da atividade.',revisedInterpretation:null});expect((await own.activity.getIdeaOriginSnapshot(activity.id))?.text).toBe(reviewed);done('origin_snapshot_stable_after_revision');
   const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
   const result=await own.activity.createRecord(activity.id,{versao_esperada:activity.versao_submetida,pedido_id:randomUUID(),data_realizacao:day,descricao_factual:'Resultado sintético: materiais conferidos e próximos passos registrados no exercício local.',origem_informacao:'Observação sintética declarada pela conta A.'});
   expect((await own.activity.getRecord(activity.id)).id).toBe(result.id);await expect(other.activity.getRecord(activity.id)).rejects.toMatchObject({status:404});await expect(other.activity.getIdeaOriginSnapshot(activity.id)).rejects.toMatchObject({status:404});done('private_result_persisted_and_other_account_denied');
   await ca.auth.signOut({scope:'local'});await cb.auth.signOut({scope:'local'});done('real_session_signout');
   writeFileSync(local.fixture,JSON.stringify({a,b,memory:mem.id,idea:idea.id,activity:activity.id,result:result.id,original:reviewed,command} satisfies Fixture),{mode:0o600,flag:'wx'});
   writeFileSync(local.receipt,JSON.stringify({state:'PASS_PHYSICAL_CREATE_STAGE',checks}),{mode:0o600});
  }else{
   const f=privateRead<Fixture>(local.fixture);await login(ca,f.a);await login(cb,f.b);done('fresh_process_new_auth_session_A_B');
   const own=services(ca),other=services(cb);
   expect((await own.memory.history(f.memory))[0].version).toBe(1);expect((await ideas.get(f.a.id,f.idea)).version).toBe(3);expect((await own.activity.getRecord(f.activity)).id).toBe(f.result);expect((await own.activity.getIdeaOriginSnapshot(f.activity))?.text).toBe(f.original);expect((await own.activity.convertIdea(f.idea,f.command)).repetida).toBe(true);done('fresh_process_memory_idea_result_origin_recovered');
   await expect(ideas.get(f.b.id,f.idea)).rejects.toMatchObject({status:404});await expect(other.memory.history(f.memory)).rejects.toMatchObject({status:404});await expect(other.activity.get(f.activity)).rejects.toMatchObject({status:404});await expect(ideas.delete(f.b.id,f.idea)).rejects.toMatchObject({status:404});done('fresh_session_other_account_read_delete_denied');
   await db.query('begin');try{await db.query('set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[f.b.id]);expect((await db.query('select id from public.ideias_privadas where id=$1',[f.idea])).rows).toEqual([]);}finally{await db.query('rollback');}done('physical_RLS_other_account_select_denied');
   await ideas.delete(f.a.id,f.idea);expect(await own.activity.getIdeaOriginSnapshot(f.activity)).toBeNull();expect((await own.activity.get(f.activity)).id).toBe(f.activity);expect((await own.activity.getRecord(f.activity)).id).toBe(f.result);
   const rows=(await db.query("select justificativa_restrita from public.eventos_editoriais where objeto_id=$1 and acao='atividade_criada_de_ideia'",[f.activity])).rows;expect(rows).toHaveLength(1);const event=JSON.parse(rows[0].justificativa_restrita);expect(event).not.toHaveProperty('origin_snapshot');expect(event.pedido_id).toBe(f.command.pedido_id);expect((await own.activity.convertIdea(f.idea,f.command)).repetida).toBe(true);done('origin_erased_activity_result_retry_metadata_preserved');
   // Exercise the prepared trigger with a direct DELETE, separately from app erasure.
   const direct=await ideas.create(f.a.id,{title:'Origem sintética DELETE direto',originalText:'Texto sintético para verificar o trigger de apagamento na fronteira persistida.',originalInterpretation:empty,revisedInterpretation:empty});
   const a2=await own.activity.convertIdea(direct.id,{...f.command,pedido_id:randomUUID(),versao_esperada:1});await db.query('delete from public.ideias_privadas where id=$1',[direct.id]);expect(await own.activity.getIdeaOriginSnapshot(a2.id)).toBeNull();const scrub=JSON.parse((await db.query("select justificativa_restrita from public.eventos_editoriais where objeto_id=$1 and acao='atividade_criada_de_ideia'",[a2.id])).rows[0].justificativa_restrita);expect(scrub).not.toHaveProperty('origin_snapshot');done('prepared_DELETE_trigger_physically_exercised');
   writeFileSync(local.receipt,JSON.stringify({state:'PASS_PHYSICAL_SERVICE_JOURNEY',run:local.run,scope:'Real Auth+PostgreSQL+domain services; no Next HTTP/browser or human acceptance',checks:[...priorChecks,...checks],objects:{memory:f.memory,idea:f.idea,activity:f.activity,result:f.result}}),{mode:0o600});
  }
 }catch(error){writeFileSync(local.receipt,JSON.stringify({state:'FAIL_PHYSICAL_'+stage,checks:[...priorChecks,...checks],failure:{kind:error instanceof Error?error.name:'Unknown',code:error instanceof Error&&/^[A-Z0-9_]{1,100}$/.test(error.message)?error.message:typeof (error as {code?:unknown})?.code==='string'&&/^[A-Z0-9_]{1,100}$/.test((error as {code:string}).code)?(error as {code:string}).code:null,httpStatus:Number.isInteger((error as {status?:unknown})?.status)?(error as {status:number}).status:null,after:checks.at(-1)?.property??'initialization'}}),{mode:0o600});throw error;}finally{await ca.auth.signOut({scope:'local'}).catch(()=>{});await cb.auth.signOut({scope:'local'}).catch(()=>{});await db.end();}
});
