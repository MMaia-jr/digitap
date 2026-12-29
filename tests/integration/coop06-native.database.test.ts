// Opt-in physical PostgreSQL contract. No Docker, HTTP, cleanup or product mocks.
// The controlled actor reads synthetic auth.users; this does not verify JWT/GoTrue.
import {expect, it, vi} from 'vitest';
import {readFileSync, writeFileSync, existsSync, statSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash, randomUUID} from 'node:crypto';
import {Client} from 'pg';
import type {Sql, Transaction} from '../../src/lib/database.server';
import {createActivityService} from '../../src/lib/activities/service.server';
import {createCooperationService} from '../../src/lib/cooperation/service.server';
import {createCommerceService} from '../../src/lib/commerce/service.server';
import {createMemoryService} from '../../src/lib/memory/service.server';
import {advance, type CooperationEvent} from '../../src/lib/cooperation/domain';
import {createSubjectSnapshot} from '../../src/lib/activities/publication';
import {snapshotHash} from '../../src/lib/activities/publication.server';
import {negotiationEvents} from '../../src/lib/cooperation/negotiations.server';
vi.mock('server-only', () => ({}));

it('COOP-06: migration, real services, history, security and independent transaction races', async () => {
 const root = resolve('.c6'), evidence = resolve('operations/megazord-01/coop-06-physical');
 if(process.env.COOP06_NATIVE_ROOT !== root || process.env.COOP06_EVIDENCE_DIR !== evidence) throw Error('C6_EXPLICIT_SCOPE_REQUIRED');
 if(!existsSync(root+'/data/postmaster.pid') || statSync(root+'/s').mode & 0o077) throw Error('C6_PRIVATE_RUNNING_CLUSTER_REQUIRED');
 const report: {state:string;steps:{name:string;state:string;ms:number;code?:string}[];limits:string[];objects:Record<string,unknown>} = {
  state:'RUNNING',steps:[],limits:['No GoTrue/JWT/PostgREST/browser equivalence','Synthetic authenticated principals','No production rollout or reverse migration'],objects:{}};
 const persist = () => writeFileSync(evidence+'/physical-results.json', JSON.stringify(report,null,2)+'\n',{mode:0o600});
 const opened = new Set<Client>();
 async function connect(database:string,user='postgres') {
  if(!['coop06_empty','coop06_valid','coop06_ambiguous'].includes(database) || !['postgres','coop06_service','coop06_anon','coop06_authenticated'].includes(user)) throw Error('C6_CONNECTION_SCOPE');
  const c = new Client({host:root+'/s',port:59972,user,database,password:'',connectionTimeoutMillis:5000,application_name:'coop06-native-contract'});
  await c.connect();opened.add(c);
  const r=(await c.query("select current_setting('server_version_num') v,inet_server_addr() ip,current_database() db")).rows[0];
  expect(r).toEqual({v:'170012',ip:null,db:database});
  if(user==='postgres')expect((await c.query("select current_setting('data_directory') d,current_setting('listen_addresses') l")).rows[0]).toEqual({d:root+'/data',l:''});return c;
 }
 async function close(c:Client){await c.end();opened.delete(c);}
 const txFor=(database='coop06_valid'):Transaction=>async fn=>{
  const c=await connect(database,'coop06_service');
  try{await c.query('begin');await c.query('set local role service_role');await c.query("set local statement_timeout='12s'");await c.query("set local lock_timeout='5s'");const r=await fn(c);await c.query('commit');return r;}
  catch(e){await c.query('rollback');throw e;}finally{await close(c);}
 };
 async function step(name:string,fn:()=>Promise<void>){const start=performance.now();try{await fn();report.steps.push({name,state:'PASS',ms:performance.now()-start});persist();}catch(e){report.steps.push({name,state:'FAIL',ms:performance.now()-start,code:String((e as {code?:string}).code??(e as Error).name)});persist();throw e;}}
 const manifest=JSON.parse(readFileSync(evidence+'/manifest.json','utf8')) as {hashes:Record<string,string>};
 const migrationPath='supabase/migrations/20261206120000_cooperation_negotiations.sql';
 const migration=readFileSync(migrationPath,'utf8');
 expect(createHash('sha256').update(migration).digest('hex')).toBe(manifest.hashes[migrationPath]);
 type Person={auth:string;sid:string;account:string};
 const persons:Person[]=[];let admin:Client,ambiguous:Client,empty:Client;
 const transaction=txFor();
 const actor=(p:Person)=>async()=>{
  const row=(await admin.query('select id,email_confirmed_at::text from auth.users where id=$1',[p.auth])).rows[0];
  return row?{id:String(row.id),email_confirmed_at:String(row.email_confirmed_at)}:null;
 };
 const services:ReturnType<typeof createCooperationService>[]=[];
 const project=randomUUID(),needs=[randomUUID(),randomUUID()],interests=[randomUUID(),randomUUID()],authorization=randomUUID();
 let activity='',legacy:Record<string,unknown>[]=[],c1='',c2='';
 const offer={kind:'proposta',expected:0,text:'Condições sintéticas COOP-06',modality:'voluntaria',expires:'2099-12-31'};
 const today=new Date().toISOString().slice(0,10);
 const selection=(n=0,who=1)=>({activityId:activity,needId:needs[n],interestId:interests[n],providerId:persons[1].sid,subjectId:persons[who].sid});
 try{
  admin=await connect('coop06_valid');ambiguous=await connect('coop06_ambiguous');empty=await connect('coop06_empty');
  await step('baseline_without_target_and_synthetic_dependencies',async()=>{
   for(const c of [admin,ambiguous,empty])expect((await c.query("select to_regclass('public.cooperation_negotiations') n")).rows[0].n).toBeNull();
   await admin.query('begin');
   try{
    for(let n=0;n<3;n++){
     const auth=randomUUID();await admin.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,clock_timestamp())',[auth,`coop06-${auth}@example.invalid`]);
     const sid=(await admin.query('select public.criar_pf_com_sujeito($1,$2) id',[auth,'COOP-06 pessoa sintética '+n])).rows[0].id;
     const account=(await admin.query('select id from public.contas_acesso where auth_user_id=$1',[auth])).rows[0].id;persons.push({auth,sid,account});
    }
    await admin.query("update public.sujeitos_publicadores set estado='ativo',risco='baixo' where id=$1",[persons[0].sid]);
    await admin.query("insert into public.projetos(id,sujeito_id,titulo,ano) values($1,$2,'COOP-06 projeto sintético',2026)",[project,persons[0].sid]);
    await admin.query("insert into public.vinculos_colaboracao(sujeito_id,projeto_id,papel,status,origem) values($1,$2,'colaborador','ativo','convite')",[persons[1].sid,project]);
    for(let n=0;n<2;n++){
     await admin.query("insert into public.necessidades_projeto(id,projeto_id,criado_por_conta_id,descricao,categorias,visibilidade) values($1,$2,$3,$4,array['educacao'],'visivel')",[needs[n],project,persons[0].account,'Necessidade sintética '+n]);
     await admin.query("insert into public.interesses_necessidade(id,necessidade_id,sujeito_id,criado_por_conta_id,owner_auth_user_id,request_id,request_hash) values($1,$2,$3,$4,$5,$6,$7)",[interests[n],needs[n],persons[1].sid,persons[1].account,persons[1].auth,randomUUID(),'a'.repeat(64)]);
    }
    await admin.query('commit');
   }catch(e){await admin.query('rollback');throw e;}
   // Existing service creates the activity; publication metadata is an explicit synthetic editorial fixture.
   const a=await createActivityService({transaction,verifyUser:actor(persons[0])}).create({titulo:'Atividade COOP-06 sintética',descricao:'Atividade sintética para homologação isolada de negociações independentes.',inicio_previsto:new Date(Date.now()+86400000).toISOString(),orientacao_acesso:'Ensaio local sintético.',referencia_oficial:null,projeto_id:project});activity=a.id;
   const snapshot=createSubjectSnapshot(a,{id:persons[0].sid,tipo:'pessoa_fisica',nome_publico:'COOP-06 pessoa sintética 0'},'programada',new Date(),new Date());
   await admin.query('begin');
   try{
    await admin.query("insert into public.autorizacoes_publicacao(id,objeto_tipo,objeto_id,escopo_autorizado,papel_autorizante,comprovante_restrito,autorizada_em) values($1,'atividade',$2,array['divulgacao','atividade:versao:1'],'Responsável sintético','Evidência sintética de autorização editorial',clock_timestamp())",[authorization,activity]);
    await admin.query("update public.atividades set estado_editorial='publicada',versao_publicada=$2,numero_versao_publicada=1,publicada_em=clock_timestamp() where id=$1",[activity,JSON.stringify(snapshot)]);
    await admin.query("insert into public.eventos_editoriais(objeto_tipo,objeto_id,acao,executada_por_conta_id,estado_anterior,estado_novo,justificativa_restrita) values('atividade',$1,'atividade_publicada',$2,'aprovada','publicada',$3)",[activity,persons[0].account,JSON.stringify({tipo:'publicacao.v1',pedido_id:randomUUID(),versao_esperada:1,autorizacao_id:authorization,aprovacao_evento_id:randomUUID(),snapshot_sha256:snapshotHash(snapshot)})]);
    let history:CooperationEvent[]=[];
    for(const [who,command] of [[1,offer],[1,{kind:'aceite',expected:1}],[0,{kind:'aceite',expected:1}],[1,{kind:'realizacao',expected:1,text:'Entrega histórica sintética',occurred:today}]] as const){
     const p=persons[who],event=advance(history,{requester:persons[0].sid,provider:persons[1].sid},{subject:p.sid,account:p.account},command,new Date());history=[...history,event];
     await admin.query('insert into public.cooperation_events(activity_id,need_id,requester_id,provider_id,subject_id,account_id,sequence,request_id,kind,version,payload,created_at) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',[activity,needs[0],persons[0].sid,persons[1].sid,event.subject,event.account,event.sequence,randomUUID(),event.kind,event.version,JSON.stringify(event.payload),event.created]);
    }
    await admin.query("insert into public.capacidades(sujeito_id,criado_por_conta_id,descricao,categoria,origem_atividade_id,origem_sequencia) values($1,$2,'Capacidade de origem histórica','educacao',$3,4)",[persons[1].sid,persons[1].account,activity]);
    await admin.query('update public.interesses_necessidade set origem_atividade_id=$2,origem_sequencia=4 where id=$1',[interests[1],activity]);
    await admin.query('commit');
   }catch(e){await admin.query('rollback');throw e;}
   legacy=(await admin.query('select * from public.cooperation_events order by sequence')).rows;
   // Copy the valid pre-migration schema/data into the dedicated ambiguity database via explicit rows only.
   await ambiguous.query('begin');
   try{
    for(const p of persons){await ambiguous.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,clock_timestamp())',[p.auth,`ambiguous-${p.auth}@example.invalid`]);}
    // The ambiguity fixture needs only FK-valid subjects/accounts, not application authorization.
    for(const p of persons){const row=(await admin.query('select * from public.contas_acesso where id=$1',[p.account])).rows[0];await ambiguous.query('insert into public.contas_acesso(id,auth_user_id,papel,situacao) values($1,$2,$3,$4)',[row.id,row.auth_user_id,row.papel,row.situacao]);}
    for(let n=0;n<persons.length;n++){const p=persons[n];await ambiguous.query("insert into public.sujeitos_publicadores(id,tipo,nome_publico,estado,modo_publicacao,risco,origem,criado_por_conta_id) values($1,'pessoa_fisica',$2,'pendente','curadoria_previa','medio','cadastro',$3)",[p.sid,'Ambiguidade sintética '+n,p.account]);await ambiguous.query('insert into public.pessoas_fisicas(sujeito_id,conta_id) values($1,$2)',[p.sid,p.account]);}
    await ambiguous.query("insert into public.projetos(id,sujeito_id,titulo,ano) values($1,$2,'Projeto histórico ambíguo',2026)",[project,persons[0].sid]);
    for(const need of needs)await ambiguous.query("insert into public.necessidades_projeto(id,projeto_id,criado_por_conta_id,descricao,categorias) values($1,$2,$3,'Necessidade histórica sintética',array['educacao'])",[need,project,persons[0].account]);
    await ambiguous.query("insert into public.atividades(id,sujeito_id,politica_publicacao,criada_por_conta_id,titulo,descricao,inicio_previsto,orientacao_acesso,projeto_id) values($1,$2,'i4',$3,'Histórico ambíguo','Histórico sintético com duas necessidades',clock_timestamp(),'Local sintético',$4)",[activity,persons[0].sid,persons[0].account,project]);
    for(let n=0;n<2;n++)await ambiguous.query("insert into public.cooperation_events(activity_id,need_id,requester_id,provider_id,subject_id,account_id,sequence,request_id,kind,version,payload) values($1,$2,$3,$4,$4,$5,$6,$7,'realizacao',1,'{}')",[activity,needs[n],persons[0].sid,persons[1].sid,persons[1].account,n+1,randomUUID()]);
    await ambiguous.query('commit');
   }catch(e){await ambiguous.query('rollback');throw e;}
   persons.forEach(p=>services.push(createCooperationService({transaction,actor:actor(p)})));
   report.objects={activity,project,needs,interests,persons};
  });
  await step('migration_empty_valid_and_ambiguous_atomic_abort',async()=>{
   await empty.query(migration);expect((await empty.query('select count(*)::int n from public.cooperation_negotiations')).rows[0].n).toBe(0);
   await admin.query(migration);
   const before=(await ambiguous.query('select * from public.cooperation_events order by sequence')).rows;
   await expect(ambiguous.query(migration)).rejects.toMatchObject({message:'COOP_NEGOTIATION_AMBIGUOUS_HISTORY'});await ambiguous.query('rollback');
   expect((await ambiguous.query("select to_regclass('public.cooperation_negotiations') n")).rows[0].n).toBeNull();
   expect((await ambiguous.query('select * from public.cooperation_events order by sequence')).rows).toEqual(before);
  });
  await step('historical_bytes_locators_domain_and_memory_FKs_preserved',async()=>{
   const migrated=(await admin.query('select * from public.cooperation_events order by sequence')).rows;
   expect(migrated.map(({negotiation_id: _n,negotiation_sequence: _s,...old})=>old)).toEqual(legacy);
   expect(migrated.map(e=>e.negotiation_sequence)).toEqual([1,2,3,4]);expect(new Set(migrated.map(e=>e.negotiation_id)).size).toBe(1);
   const events=await transaction(sql=>negotiationEvents(sql,migrated[0].negotiation_id));expect(events.at(-1)).toMatchObject({sequence:4,legacySequence:4,kind:'realizacao'});
   for(const table of ['capacidades','interesses_necessidade'])expect((await admin.query(`select origem_sequencia from public.${table} where origem_atividade_id=$1`,[activity])).rows).toEqual([{origem_sequencia:4}]);
   expect((await admin.query("select conname from pg_constraint where conname in ('capacidades_origem_evento','interesses_origem_evento') and convalidated")).rows).toHaveLength(2);
   await admin.query('begin');try{await expect(admin.query('update public.capacidades set origem_sequencia=999999 where origem_atividade_id=$1',[activity])).rejects.toMatchObject({code:'23503'});}finally{await admin.query('rollback');}
  });
  await step('resolveContext_is_read_only_and_explicit_start_is_idempotent',async()=>{
   const count=async()=> (await admin.query('select (select count(*)::int from public.cooperation_negotiations) n,(select count(*)::int from public.cooperation_events) e')).rows[0];const before=await count();
   expect((await services[1].resolveContext(selection())).agreement).toBe(false);expect(await count()).toEqual(before);
   const key=randomUUID();c1=(await services[1].startNegotiation(selection(),key)).negotiationId;
   expect((await services[1].startNegotiation(selection(),key)).negotiationId).toBe(c1);
   await expect(services[1].startNegotiation(selection(1),key)).rejects.toMatchObject({status:409});
   c2=(await services[1].startNegotiation(selection(1),randomUUID())).negotiationId;expect(c2).not.toBe(c1);report.objects={...report.objects,c1,c2};
  });
  await step('C1_C2_proposals_versions_and_request_id_isolation',async()=>{
   const requestId=randomUUID();await services[1].actNegotiation(c1,persons[1].sid,{...offer,requestId});await services[1].actNegotiation(c2,persons[1].sid,{...offer,requestId});
   await services[1].actNegotiation(c1,persons[1].sid,{...offer,requestId});
   await services[1].actNegotiation(c1,persons[1].sid,{...offer,expected:1,text:'Revisão exclusiva C1',requestId:randomUUID()});
   expect((await services[1].readNegotiation(c1,persons[1].sid)).history.map(e=>e.version)).toEqual([1,2]);
   expect((await services[1].readNegotiation(c2,persons[1].sid)).history.map(e=>e.version)).toEqual([1]);
   await expect(services[1].actNegotiation(c2,persons[1].sid,{kind:'aceite',expected:2,requestId:randomUUID()})).rejects.toMatchObject({status:409});
  });
  await step('C1_C2_acceptance_delivery_receipt_evaluation_isolation',async()=>{
   await services[1].actNegotiation(c1,persons[1].sid,{kind:'aceite',expected:2,requestId:randomUUID()});
   await services[0].actNegotiation(c1,persons[0].sid,{kind:'aceite',expected:2,requestId:randomUUID()});
   expect((await services[0].readNegotiation(c1,persons[0].sid)).state).toBe('aceita');expect((await services[0].readNegotiation(c2,persons[0].sid)).state).toBe('aberta');
   const key=randomUUID();await services[1].actNegotiation(c1,persons[1].sid,{kind:'realizacao',expected:2,text:'Entrega exclusiva C1',occurred:today,requestId:key});
   await expect(services[1].actNegotiation(c2,persons[1].sid,{kind:'realizacao',expected:1,text:'Entrega indevida C2',occurred:today,requestId:key})).rejects.toMatchObject({status:409});
   const history=(await services[0].readNegotiation(c1,persons[0].sid)).history,delivery=history.find(e=>e.kind==='realizacao')!;
   await services[0].actNegotiation(c1,persons[0].sid,{kind:'recebimento',expected:2,target:delivery.sequence,text:'Recebimento C1',occurred:today,requestId:randomUUID()});
   const receipt=(await services[0].readNegotiation(c1,persons[0].sid)).history.find(e=>e.kind==='recebimento')!;
   await services[0].actNegotiation(c1,persons[0].sid,{kind:'avaliacao',expected:2,target:receipt.sequence,text:'Avaliação exclusiva C1',requestId:randomUUID()});
   await expect(services[0].actNegotiation(c2,persons[0].sid,{kind:'recebimento',expected:1,target:delivery.sequence,text:'Não pertence a C2',occurred:today,requestId:randomUUID()})).rejects.toMatchObject({status:409});
   expect((await services[0].readNegotiation(c2,persons[0].sid)).history).toHaveLength(1);
  });
  await step('successive_legitimate_agreements_same_need_and_parties',async()=>{
   const c3=(await services[1].startNegotiation(selection(),randomUUID())).negotiationId;expect([c1,c2]).not.toContain(c3);
   await services[1].actNegotiation(c3,persons[1].sid,{...offer,requestId:randomUUID()});
   await services[1].actNegotiation(c3,persons[1].sid,{kind:'aceite',expected:1,requestId:randomUUID()});
   await services[0].actNegotiation(c3,persons[0].sid,{kind:'aceite',expected:1,requestId:randomUUID()});
   expect((await services[0].readNegotiation(c3,persons[0].sid)).state).toBe('aceita');expect((await services[0].readNegotiation(c1,persons[0].sid)).history).toHaveLength(7);
  });
  await step('real_concurrent_retries_versions_and_independent_row_locks',async()=>{
   const key=randomUUID();const created=await Promise.all([services[1].startNegotiation(selection(1),key),services[1].startNegotiation(selection(1),key)]);expect(created[0]).toEqual(created[1]);const cid=created[0].negotiationId;
   const command={...offer,requestId:randomUUID()};await Promise.all([services[1].actNegotiation(cid,persons[1].sid,command),services[1].actNegotiation(cid,persons[1].sid,command)]);
   expect((await services[1].readNegotiation(cid,persons[1].sid)).history).toHaveLength(1);
   const races=await Promise.allSettled(['A','B'].map(text=>services[1].actNegotiation(cid,persons[1].sid,{...offer,expected:1,text:'Versão concorrente '+text,requestId:randomUUID()})));
   expect(races.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(races.filter(r=>r.status==='rejected').map(r=>(r as PromiseRejectedResult).reason.status)).toEqual([409]);
   const lock=await connect('coop06_valid','coop06_service');
   try{await lock.query('begin');await lock.query('set local role service_role');await lock.query('select id from public.cooperation_negotiations where id=$1 for update',[c1]);
    const independent:Transaction=async fn=>{const c=await connect('coop06_valid','coop06_service');try{await c.query('begin');await c.query('set local role service_role');await c.query("set local lock_timeout='700ms'");const value=await fn(c);await c.query('commit');return value;}catch(e){await c.query('rollback');throw e;}finally{await close(c);}};
    await createCooperationService({transaction:independent,actor:actor(persons[1])}).actNegotiation(c2,persons[1].sid,{kind:'aceite',expected:1,requestId:randomUUID()});
   }finally{await lock.query('rollback');await close(lock);}
  });
  await step('third_party_revocation_withdrawal_and_editorial_authorization_denied',async()=>{
   const unchanged=async()=> (await admin.query('select count(*)::int n from public.cooperation_events')).rows[0].n;const before=await unchanged();
   await expect(services[2].readNegotiation(c1,persons[2].sid)).rejects.toMatchObject({status:404});await expect(services[2].readNegotiation(randomUUID(),persons[2].sid)).rejects.toMatchObject({status:404});
   await expect(services[2].actNegotiation(c1,persons[2].sid,{...offer,requestId:randomUUID()})).rejects.toMatchObject({status:404});
   await expect(services[1].resolveContext({...selection(),interestId:interests[1]})).rejects.toMatchObject({status:404});
   // Negative state changes are transaction-local and always rolled back.
   for(const sql of ["update public.vinculos_colaboracao set status='recusado' where projeto_id=$1", "update public.interesses_necessidade set status='retirado' where necessidade_id=$1", "update public.autorizacoes_publicacao set situacao='revogada' where objeto_id=$1"]){
    await admin.query('begin');try{
     await admin.query(sql,[sql.includes('vinculos_colaboracao')?project:sql.includes('interesses_necessidade')?needs[0]:activity]);
     await admin.query('set local role service_role');
     const scoped=createCooperationService({transaction:fn=>fn(admin),actor:async()=>({id:persons[1].auth,email_confirmed_at:'synthetic'})});
     await expect(scoped.readNegotiation(c1,persons[1].sid)).rejects.toMatchObject({status:404});
    }finally{await admin.query('rollback');}
   }
   expect(await unchanged()).toBe(before);
  });
  await step('grants_RLS_peer_logins_and_immutable_binding_constraints',async()=>{
   const tables=['cooperation_negotiations','cooperation_events'];
   expect((await admin.query("select relname from pg_class where relname=any($1::text[]) and relrowsecurity and relforcerowsecurity",[tables])).rows).toHaveLength(2);
   for(const login of ['coop06_anon','coop06_authenticated','coop06_service']){
    const c=await connect('coop06_valid',login);try{
     await expect(c.query('set role postgres')).rejects.toMatchObject({code:'42501'});
     await c.query('set role '+{coop06_anon:'anon',coop06_authenticated:'authenticated',coop06_service:'service_role'}[login]);
     if(login!=='coop06_service')for(const table of tables)await expect(c.query('select * from public.'+table)).rejects.toMatchObject({code:'42501'});
     if(login==='coop06_service'){
      const q=(await c.query('select current_user,session_user')).rows[0];expect(q).toEqual({current_user:'service_role',session_user:'coop06_service'});
      for(const sql of ['update public.cooperation_negotiations set id=id where id=$1','delete from public.cooperation_negotiations where id=$1']){
       await c.query('begin');try{await expect(c.query(sql,[c1])).rejects.toMatchObject(sql.startsWith('update')?{message:'COOP_NEGOTIATION_IMMUTABLE'}:{code:'42501'});}finally{await c.query('rollback');}
      }
     }
    }finally{await close(c);}
   }
   for(const sql of ['update public.cooperation_events set payload=payload where negotiation_id=$1','delete from public.cooperation_events where negotiation_id=$1']){
    await admin.query('begin');try{await expect(admin.query(sql,[c1])).rejects.toMatchObject({message:'COOP_NEGOTIATION_IMMUTABLE'});}finally{await admin.query('rollback');}
   }
   await admin.query('begin');try{
    await expect(admin.query("insert into public.cooperation_events(negotiation_id,negotiation_sequence,activity_id,need_id,requester_id,provider_id,subject_id,account_id,sequence,request_id,kind,version,payload) values($1,99,$2,$3,$4,$5,$5,$6,999999,$7,'realizacao',1,'{}')",[c1,activity,needs[1],persons[0].sid,persons[1].sid,persons[1].account,randomUUID()])).rejects.toMatchObject({message:'COOP_NEGOTIATION_BINDING'});
   }finally{await admin.query('rollback');}
  });
  await step('commercial_shared_engine_concurrent_selection_bilateral_retry_and_history',async()=>{
   for(const p of persons.slice(1)){
    await createMemoryService({transaction,actor:actor(p)}).save({subjectId:p.sid,requestId:randomUUID(),expectedVersion:0,content:{title:'Fornecedor sintético COOP-06',text:'Apresentação sintética para verificar a continuidade do contrato comercial.',kind:'memoria',qualification:'Ensaio sintético',start:null,end:null,precision:'Data desconhecida',sources:[{title:'Fixture COOP-06',author:'Conta sintética',nature:'Ensaio local',date:null,url:null,license:null,pages:null}],limits:'Não representa fornecedor real.',public:true,projectIds:[]}});
    await transaction(sql=>sql.query("insert into public.capacidades(sujeito_id,criado_por_conta_id,descricao,categoria,visibilidade) values($1,$2,'Fornecimento sintético','agroecologia','publica')",[p.sid,p.account]));
   }
   const commerce=persons.map(p=>createCommerceService({transaction,actor:actor(p)}));const pid=randomUUID();const future=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
   await commerce[0].save(persons[0].sid,pid,0,{title:'Pedido comercial sintético',deliveryFrom:today,deliveryBy:future,quality:'Frescos',items:[{description:'Tomate',quantity:'50',unit:'kg'}],baseline:null});
   for(let n=1;n<3;n++){await commerce[0].grant(persons[0].sid,pid,persons[n].sid,true);await commerce[n].quote(persons[n].sid,pid,1,0,{expires:future,delivery:today,quality:'Frescos',payment:'Após recebimento',freight:'included',freightCents:null,totalCents:25000,items:[{position:1,quantity:'50',unit:'kg',unitCents:500}]});}
   const races=await Promise.allSettled([1,2].map(n=>commerce[0].act(persons[0].sid,pid,persons[n].sid,{kind:'aceite',expected:1,requestId:randomUUID()})));
   expect(races.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(races.filter(r=>r.status==='rejected').map(r=>(r as PromiseRejectedResult).reason.status)).toEqual([409]);
   const r=await commerce[0].read(persons[0].sid,pid),winner=persons.findIndex(p=>p.sid===r.selectedProvider);expect(winner).toBeGreaterThan(0);
   const command={kind:'aceite',expected:1,requestId:randomUUID()};await Promise.all([commerce[winner].act(persons[winner].sid,pid,persons[winner].sid,command),commerce[winner].act(persons[winner].sid,pid,persons[winner].sid,command)]);
   const q=(await commerce[0].read(persons[0].sid,pid)).quotes.find(q=>q.provider===persons[winner].sid)!;expect(q.state).toBe('aceita');expect(q.history.filter(e=>e.kind==='aceite')).toHaveLength(2);
   const next=await commerce[0].repeat(persons[0].sid,pid);expect((await commerce[0].read(persons[0].sid,next.id)).quotes).toEqual([]);
   expect((await admin.query('select count(distinct negotiation_id)::int n from public.cooperation_events where purchase_id=$1',[pid])).rows[0].n).toBe(2);
   expect((await services[0].readNegotiation(c1,persons[0].sid)).history).toHaveLength(7);report.objects={...report.objects,commercial:pid};
  });
  report.state='PASS_PHYSICAL_SQL_SCOPE';persist();
 }catch(e){report.state='FAIL';persist();throw e;}
 finally{await Promise.allSettled([...opened].map(c=>close(c)));}
},120000);

it('COOP-06 supplement: historical commercial events and revocation of commands',async()=>{
 const root=resolve('.c6'),evidence=resolve('operations/megazord-01/coop-06-physical');
 if(process.env.COOP06_NATIVE_ROOT!==root||process.env.COOP06_EVIDENCE_DIR!==evidence)throw Error('C6_EXPLICIT_SCOPE_REQUIRED');
 const report:{state:string;checks:string[];limit:string;error?:string}={state:'RUNNING',checks:[],limit:'SQL dependency subset; synthetic principals, no JWT/GoTrue/PostgREST'};
 const persist=()=>writeFileSync(evidence+'/supplement-results.json',JSON.stringify(report,null,2)+'\n',{mode:0o600});
 const opened=new Set<Client>();
 async function connection(db:string,user='postgres'){
  if(!['coop06_base','coop06_valid'].includes(db)||!['postgres','coop06_service'].includes(user))throw Error('C6_SCOPE');
  const c=new Client({host:root+'/s',port:59972,user,database:db,password:'',connectionTimeoutMillis:5000,application_name:'coop06-native-supplement'});await c.connect();opened.add(c);
  expect((await c.query("select current_setting('server_version_num') v,current_database() db,inet_server_addr() ip")).rows[0]).toEqual({v:'170012',db,ip:null});return c;
 }
 async function close(c:Client){await c.end();opened.delete(c);}
 try{
  const db=await connection('coop06_base');
  expect((await db.query("select to_regclass('public.cooperation_negotiations') n")).rows[0].n).toBeNull();
  expect((await db.query('select count(*)::int n from auth.users')).rows[0].n).toBe(0);
  const tx:Transaction=async fn=>{const c=await connection('coop06_base','coop06_service');try{await c.query('begin');await c.query('set local role service_role');await c.query("set local lock_timeout='5s'");await c.query("set local statement_timeout='12s'");const r=await fn(c);await c.query('commit');return r;}catch(e){await c.query('rollback');throw e;}finally{await close(c);}};
  const people:{auth:string;sid:string;account:string}[]=[];
  for(let n=0;n<2;n++){
   const auth=randomUUID();await db.query('begin');try{await db.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,clock_timestamp())',[auth,`commercial-history-${auth}@example.invalid`]);
    const sid=(await db.query('select public.criar_pf_com_sujeito($1,$2) id',[auth,'Histórico comercial sintético '+n])).rows[0].id;
    const account=(await db.query('select id from public.contas_acesso where auth_user_id=$1',[auth])).rows[0].id;people.push({auth,sid,account});await db.query('commit');
   }catch(e){await db.query('rollback');throw e;}
  }
  const actor=(n:number)=>async()=>{const row=(await db.query('select id,email_confirmed_at::text from auth.users where id=$1',[people[n].auth])).rows[0];return {id:String(row.id),email_confirmed_at:String(row.email_confirmed_at)};};
  await createMemoryService({transaction:tx,actor:actor(1)}).save({subjectId:people[1].sid,requestId:randomUUID(),expectedVersion:0,content:{title:'Fornecedor histórico sintético',text:'Apresentação sintética para o contrato comercial anterior à migration.',kind:'memoria',qualification:'Ensaio sintético',start:null,end:null,precision:'Data desconhecida',sources:[{title:'Fixture COOP-06',author:'Conta sintética',nature:'Ensaio local',date:null,url:null,license:null,pages:null}],limits:'Não representa fornecedor real.',public:true,projectIds:[]}});
  await tx(sql=>sql.query("insert into public.capacidades(sujeito_id,criado_por_conta_id,descricao,categoria,visibilidade) values($1,$2,'Fornecimento histórico sintético','agroecologia','publica')",[people[1].sid,people[1].account]));
  const commerce=people.map((_,n)=>createCommerceService({transaction:tx,actor:actor(n)})),pid=randomUUID();
  const today=new Date().toISOString().slice(0,10),future=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
  await commerce[0].save(people[0].sid,pid,0,{title:'Pedido anterior à migration',deliveryFrom:today,deliveryBy:future,quality:'Frescos',items:[{description:'Tomate',quantity:'50',unit:'kg'}],baseline:null});
  await commerce[0].grant(people[0].sid,pid,people[1].sid,true);
  const event=advance([],{requester:people[0].sid,provider:people[1].sid},{subject:people[1].sid,account:people[1].account},{kind:'proposta',expected:0,text:`Cotação estruturada da revisão 1: Frescos. Entrega ${today}. Pagamento: Após recebimento. Frete: included.`,amount:25000,expires:future,modality:'remunerada'},new Date());
  const request=randomUUID();
  await db.query('begin');try{
   await db.query("insert into public.commercial_quotes(request_id,request_version,provider_id,version,account_id,expires,delivery,quality,payment,freight,total_cents) values($1,1,$2,1,$3,$4,$5,'Frescos','Após recebimento','included',25000)",[pid,people[1].sid,people[1].account,future,today]);
   await db.query("insert into public.commercial_quote_items(request_id,provider_id,quote_version,request_version,position,quantity_milli,unit,unit_cents) values($1,$2,1,1,1,50000,'kg',500)",[pid,people[1].sid]);
   await db.query('insert into public.cooperation_events(purchase_id,requester_id,provider_id,subject_id,account_id,sequence,request_id,kind,version,payload,created_at) values($1,$2,$3,$3,$4,1,$5,$6,1,$7,$8)',[pid,people[0].sid,people[1].sid,people[1].account,request,event.kind,JSON.stringify(event.payload),event.created]);await db.query('commit');
  }catch(e){await db.query('rollback');throw e;}
  const before=(await db.query('select * from public.cooperation_events')).rows[0];
  const manifest=JSON.parse(readFileSync(evidence+'/manifest.json','utf8'));const migration=readFileSync('supabase/migrations/20261206120000_cooperation_negotiations.sql');expect(createHash('sha256').update(migration).digest('hex')).toBe(manifest.hashes['supabase/migrations/20261206120000_cooperation_negotiations.sql']);
  await db.query(migration.toString());
  const migrated=(await db.query('select * from public.cooperation_events')).rows[0];
  const original=Object.fromEntries(Object.keys(before).map(key=>[key,migrated[key]]));expect(original).toEqual(before);expect(migrated.negotiation_sequence).toBe(1);
  expect((await commerce[0].read(people[0].sid,pid)).quotes[0].state).toBe('aberta');
  report.checks.push('historical_commercial_row_payload_keys_and_reader_preserved');persist();
  const acceptance={kind:'aceite',expected:1,requestId:randomUUID()};
  await commerce[0].act(people[0].sid,pid,people[1].sid,acceptance);await commerce[0].act(people[0].sid,pid,people[1].sid,acceptance);
  await commerce[1].act(people[1].sid,pid,people[1].sid,{kind:'aceite',expected:1,requestId:randomUUID()});
  await commerce[1].act(people[1].sid,pid,people[1].sid,{kind:'realizacao',expected:1,requestId:randomUUID(),text:'Entrega comercial após migration',occurred:today});
  const history=(await commerce[0].read(people[0].sid,pid)).quotes[0].history;expect(history.map(e=>e.sequence)).toEqual([1,2,3,4]);expect(history.map(e=>e.kind)).toEqual(['proposta','aceite','aceite','realizacao']);
  expect((await db.query('select count(*)::int n from public.cooperation_negotiations where purchase_id=$1 and legacy',[pid])).rows[0].n).toBe(1);
  report.checks.push('historical_commerce_continues_with_bilateral_acceptance_retry_and_delivery');persist();
  // Inspect command revocation in the other, already migrated fixture; all changes roll back.
  const valid=await connection('coop06_valid'),fixture=JSON.parse(readFileSync(evidence+'/physical-results.json','utf8')).objects;
  const p=fixture.persons[1],selection={activityId:fixture.activity,needId:fixture.needs[0],interestId:fixture.interests[0],providerId:p.sid,subjectId:p.sid};
  const count=async()=> (await valid.query('select (select count(*)::int from public.cooperation_negotiations) n,(select count(*)::int from public.cooperation_events) e')).rows[0];const counts=await count();
  for(const [sql,value] of [["update public.vinculos_colaboracao set status='recusado' where projeto_id=$1",fixture.project],["update public.interesses_necessidade set status='retirado' where id=$1",fixture.interests[0]],["update public.autorizacoes_publicacao set situacao='revogada' where id=$1",(await valid.query('select id from public.autorizacoes_publicacao where objeto_id=$1',[fixture.activity])).rows[0].id],["update public.contas_acesso set situacao='bloqueada' where id=$1",p.account]] as const){
   await valid.query('begin');try{
    await valid.query(sql,[value]);await valid.query('set local role service_role');
    const scoped=createCooperationService({transaction:fn=>fn(valid as Sql),actor:async()=>({id:p.auth,email_confirmed_at:'synthetic'})});
    await expect(scoped.startNegotiation(selection,randomUUID())).rejects.toMatchObject({status:404});
    await expect(scoped.actNegotiation(fixture.c1,p.sid,{kind:'realizacao',expected:2,requestId:randomUUID(),text:'Deve bloquear por revogação',occurred:today})).rejects.toMatchObject({status:404});
   }finally{await valid.query('rollback');}
  }
  expect(await count()).toEqual(counts);report.checks.push('revoked_collaboration_interest_publication_and_account_block_start_and_act_without_writes');
  report.state='PASS';persist();
 }catch(e){report.state='FAIL';report.error=String((e as {code?:string}).code??(e as Error).name);persist();throw e;}
 finally{await Promise.allSettled([...opened].map(c=>close(c)));}
},120000);
