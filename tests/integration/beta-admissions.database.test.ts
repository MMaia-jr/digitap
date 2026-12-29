import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Pool, type PoolClient } from 'pg';
import { setTimeout as delay } from 'node:timers/promises';

vi.mock('server-only',()=>({}));
const fake = vi.hoisted(() => ({
  transaction: vi.fn(), user: vi.fn(), create: vi.fn(), get: vi.fn(), send: vi.fn(),
}));
vi.mock('../../src/lib/database.server',()=>({withTransaction:fake.transaction}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:async()=>({auth:{getUser:fake.user}})}));
vi.mock('../../src/lib/supabase/admin.server',()=>({adminClient:()=>({auth:{admin:{
  createUser:fake.create, getUserById:fake.get, inviteUserByEmail:fake.send,
}}})}));
vi.mock('../../src/lib/supabase/config.server',()=>({appOrigin:()=> 'https://beta.example.invalid',mutationOrigins:(origin:string)=>[origin]}));

import { POST } from '../../src/app/api/beta/participantes/route';
import { inviteBetaParticipant, listBetaInvitations, revokeBetaParticipant } from '../../src/lib/beta-admissions/owner.server';
import { admitBetaSignIn, betaInvitationCurrent, recordAcceptedBetaInvite, requireBetaParticipant } from '../../src/lib/beta-admissions/admission.server';

import { createProjectDiscussion } from '../../src/lib/discussions/service.server';
import type { Transaction } from '../../src/lib/database.server';

const owner='f0200000-0000-4000-8000-000000000001';
const occupants=[2,3,4].map(v=>`f0200000-0000-4000-8000-00000000000${v}`);
const ids=[5,6,7,8,9].map(v=>`f0200000-0000-4000-8000-00000000000${v}`);
const earlier=['a@example.invalid','b@example.invalid','c@example.invalid'];
const sqlUrl=process.env.DIGITAP_BETA_ADMISSIONS_TEST_SQL;
const marker=process.env.DIGITAP_BETA_ADMISSIONS_TEST_MARKER;
const target=sqlUrl?new URL(sqlUrl):null;
if(target&&!(target.protocol==='postgresql:'&&target.hostname==='127.0.0.1'&&target.port&&
    target.username==='postgres'&&/^\/digitap_beta_admission_[a-f0-9]{10}$/.test(target.pathname)&&
    /^[a-f0-9]{40}$/.test(marker??'')&&!target.search&&!target.hash)){
  throw new Error('O ensaio requer o PostgreSQL descartável identificado pelo runner local.');
}
const pool=target?new Pool({connectionString:sqlUrl,max:8}):null;
const identity=(id:string)=>({email_confirmed_at:'2026-12-19T00:00:00Z',id});
type MockIdentity={id:string;email:string;email_confirmed_at:null;app_metadata:{digitap_beta_generation:string}};
const users=new Map<string,MockIdentity>();
function defer<T>() {
  let resolve!:(v:T)=>void;
  const promise=new Promise<T>(accept=>{resolve=accept;});
  return {promise,resolve};
}

async function betaInvitationStatus(id:string) {
  const {rows:[row]}=await pool!.query('select status from digitap_beta.admissions where id=$1',[id]);
  return row?.status;
}
async function waitForRevocationLock() {
  let waiting=false;
  for(let attempt=0;attempt<50&&!waiting;attempt++){
    const result=await pool!.query(
      "select exists(select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and position('digitap_beta.admissions where id' in query)>0) as waiting",
    );
    waiting=result.rows[0].waiting;
    if(!waiting)await delay(20);
  }
  expect(waiting).toBe(true);
}

describe.skipIf(!pool)('Beta · concorrência e revogação em PostgreSQL descartável',()=>{
  beforeAll(async()=>{
    const result=await pool!.query('select marker from public.digitap_disposable_gate');
    expect(result.rows).toEqual([{marker}]);
  });
  beforeEach(async()=>{
    vi.resetAllMocks();
    vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
    vi.stubEnv('DIGITAP_BETA_ADMISSIONS','database');
    vi.stubEnv('DIGITAP_BETA_OWNER_ID',owner);
    users.clear();
    await pool!.query('truncate digitap_beta.admission_events,digitap_beta.admissions');
    await pool!.query("delete from auth.sessions");
    await pool!.query('delete from auth.users where id = any($1::uuid[])',[ids.slice(3)]);
    await pool!.query("insert into auth.users(id,email) values($1,'owner@example.invalid') on conflict do nothing",[owner]);
    await pool!.query("insert into public.contas_acesso(auth_user_id,papel,situacao) values($1,'publicador','ativa') on conflict do nothing",[owner]);
    for(const [i,id] of occupants.entries()){
      await pool!.query('insert into auth.users(id,email) values($1,$2) on conflict do nothing',[id,earlier[i]]);
      await pool!.query("insert into digitap_beta.admissions(id,auth_user_id,email,created_by,status,credential_confirmed_at) values($1,$2,$3,$4,'active',now())",[ids[i],id,earlier[i],owner]);
      await pool!.query("update public.contas_acesso set situacao='ativa' where auth_user_id=$1",[id]);
      await pool!.query("select public.criar_pf_com_sujeito($1,'Autoria sintética')",[id]);
    }
    fake.user.mockResolvedValue({data:{user:identity(owner)},error:null});
    fake.transaction.mockImplementation(async (callback:(sql:PoolClient)=>Promise<unknown>)=>{
      const client=await pool!.connect();
      try{await client.query('begin');await client.query("set local lock_timeout='3s'");const result=await callback(client);await client.query('commit');return result;}
      catch(error){await client.query('rollback');throw error;}finally{client.release();}
    });
    fake.create.mockImplementation(async ({email,app_metadata}:{email:string;app_metadata:MockIdentity['app_metadata']})=>{
      const id=email==='first@example.invalid'?ids[3]:ids[4];
      const user={id,email,app_metadata,email_confirmed_at:null} as const;
      await pool!.query('insert into auth.users(id,email) values($1,$2)',[id,email]);
      users.set(email,user);
      return {data:{user},error:null};
    });
    fake.get.mockImplementation(async (id:string)=>({data:{user:[...users.values()].find(u=>u.id===id)},error:null}));
    fake.send.mockImplementation(async (email:string)=>({data:{user:users.get(email)},error:null}));
  });

  it('serializa a última vaga e não despacha após revogação durante a confirmação da identidade',async()=>{
    const entered=defer<void>(), release=defer<void>();
    fake.get.mockImplementationOnce(async(id:string)=>{
      entered.resolve();
      await release.promise;
      return {data:{user:[...users.values()].find(u=>u.id===id)},error:null};
    });
    const call=inviteBetaParticipant(crypto.randomUUID(),'first@example.invalid');
    try {
      await entered.promise;
      const first=(await listBetaInvitations()).find(x=>x.email==='first@example.invalid')!;
      await expect(inviteBetaParticipant(crypto.randomUUID(),'second@example.invalid')).rejects.toMatchObject({status:409});
      await revokeBetaParticipant(first.id);
      const replacement=await inviteBetaParticipant(crypto.randomUUID(),'third@example.invalid');
      release.resolve();
      expect(await call).toMatchObject({status:'revoked'});
      expect(await betaInvitationCurrent(ids[3],first.id)).toBe(false);
      await expect(recordAcceptedBetaInvite(ids[3],first.id)).rejects.toMatchObject({status:403});
      await expect(admitBetaSignIn(ids[3],first.id)).rejects.toMatchObject({status:403});
      await expect(admitBetaSignIn(ids[4],replacement.id)).rejects.toMatchObject({status:403});
      expect(await listBetaInvitations()).toEqual(expect.arrayContaining([
        expect.objectContaining({id:replacement.id,status:'provider_accepted',inviteAccepted:false}),
        expect.objectContaining({id:first.id,status:'revoked',inviteAccepted:false}),
      ]));
      await fake.transaction((sql:PoolClient)=>requireBetaParticipant(sql,occupants[0]));
      const events=await pool!.query("select status from digitap_beta.admission_events where admission_id=$1 order by id",[first.id]);
      expect(events.rows.map(row=>row.status)).toEqual(['reserved','sending','revoked']);
      expect(fake.send).toHaveBeenCalledOnce();
      expect(fake.send.mock.calls[0][0]).toBe('third@example.invalid');
    } finally {
      release.resolve();
      await call.catch(()=>{});
    }
  },10000);

  it('serializa a revogação com um envio já iniciado e invalida seu convite',async()=>{
    const id=crypto.randomUUID(), entered=defer<void>(), release=defer<void>();
    fake.send.mockImplementationOnce(async(email:string)=>{
      entered.resolve();
      await release.promise;
      return {data:{user:users.get(email)},error:null};
    });
    const sending=inviteBetaParticipant(id,'first@example.invalid');
    let revoking:Promise<unknown>|undefined;
    try {
      await Promise.race([entered.promise,sending]);
      revoking=revokeBetaParticipant(id);
      await waitForRevocationLock();
      expect(await betaInvitationStatus(id)).toBe('sending');
      release.resolve();
      expect(await sending).toMatchObject({status:'provider_accepted'});
      await revoking;
      expect(await betaInvitationStatus(id)).toBe('revoked');
      expect(await betaInvitationCurrent(ids[3],id)).toBe(false);
      expect(fake.send).toHaveBeenCalledOnce();
    } finally {
      release.resolve();
      await sending.catch(()=>{});
      await revoking?.catch(()=>{});
    }
  },10000);

  it('recupera a mesma geração após rollback do recibo de envio, sem novo e-mail',async()=>{
    const id=crypto.randomUUID();
    await pool!.query("alter table digitap_beta.admission_events add constraint fixture_receipt_failure check (status<>'provider_accepted') not valid");
    try {
      await expect(inviteBetaParticipant(id,'first@example.invalid')).rejects.toMatchObject({code:'23514'});
    } finally {
      await pool!.query('alter table digitap_beta.admission_events drop constraint fixture_receipt_failure');
    }
    expect(await inviteBetaParticipant(id,'first@example.invalid')).toMatchObject({status:'sending'});
    expect(fake.send).toHaveBeenCalledOnce();
    await expect(admitBetaSignIn(ids[3],id)).rejects.toMatchObject({status:403});
    await expect(recordAcceptedBetaInvite(ids[3],ids[2])).rejects.toMatchObject({status:403});
    await recordAcceptedBetaInvite(ids[3],id);
    await admitBetaSignIn(ids[3],id);
    expect(await inviteBetaParticipant(id,'first@example.invalid')).toMatchObject({status:'active'});
    expect(fake.send).toHaveBeenCalledOnce();
  });

  it('revoga sessão da identidade afetada e preserva outra e o papel do gestor',async()=>{
    const sessions=['f0300000-0000-4000-8000-000000000002','f0300000-0000-4000-8000-000000000003'];
    await pool!.query('insert into auth.sessions(id,user_id) values($1,$2),($3,$4)',[sessions[0],occupants[0],sessions[1],occupants[1]]);
    fake.user.mockResolvedValueOnce({data:{user:identity(occupants[1])},error:null});
    await expect(listBetaInvitations()).rejects.toMatchObject({status:403});
    vi.stubEnv('DIGITAP_BETA_PARTICIPANT_IDS',occupants[0]);
    await revokeBetaParticipant(ids[0]);
    await expect(fake.transaction((sql:PoolClient)=>requireBetaParticipant(sql,occupants[0]))).rejects.toMatchObject({status:403});
    await fake.transaction((sql:PoolClient)=>requireBetaParticipant(sql,occupants[1]));
    expect((await pool!.query('select id from auth.sessions')).rows).toEqual([{id:sessions[1]}]);
    expect((await pool!.query('select papel,situacao from public.contas_acesso where auth_user_id=$1',[owner])).rows).toEqual([{papel:'publicador',situacao:'ativa'}]);
  });

  it('preserva a mensagem e a autoria da transação anterior e nega escrita e recuperação após revogação',async()=>{
    const authId=occupants[0];
    const {rows:[{id:subject}]}=await pool!.query("select public.criar_pf_com_sujeito($1,'Autoria sintética') id",[authId]);
    const {rows:[{id:project}]}=await pool!.query("insert into public.projetos(sujeito_id,titulo,descricao,ano) values($1,'Projeto sintético','',2026) returning id",[subject]);
    const {rows:[{id:account}]}=await pool!.query('select id from public.contas_acesso where auth_user_id=$1',[authId]);
    const entered=defer<void>(), release=defer<void>();
    const transaction:Transaction=operation=>fake.transaction(operation);
    const actor=async()=>identity(authId);
    const discussion=createProjectDiscussion({actor,transaction});
    const paused=createProjectDiscussion({actor,transaction:operation=>transaction(async sql=>{
      const result=await operation(sql);
      entered.resolve();
      await release.promise;
      return result;
    })});
    const command={operationId:crypto.randomUUID(),kind:'comentario',text:'Registro sintético anterior à revogação'};
    const writing=paused.send(project,command);
    let revoking:Promise<unknown>|undefined;
    const comments=()=>pool!.query('select id,autor_conta_id,autor_sujeito_id,texto from public.comentarios_projeto where projeto_id=$1',[project]);
    try{
      await Promise.race([entered.promise,writing]);
      revoking=revokeBetaParticipant(ids[0]);
      await waitForRevocationLock();
      expect((await comments()).rows).toEqual([]);
      release.resolve();
      const written=await writing;
      await revoking;
      const expected=[{id:written.entry.id,autor_conta_id:account,autor_sujeito_id:subject,texto:command.text}];
      expect((await comments()).rows).toEqual(expected);
      await expect(discussion.recover(project,command.operationId)).rejects.toMatchObject({status:403});
      await expect(discussion.send(project,{...command,operationId:crypto.randomUUID()})).rejects.toMatchObject({status:403});
      expect((await comments()).rows).toEqual(expected);
    }finally{
      release.resolve();
      await writing.catch(()=>{});
      await revoking?.catch(()=>{});
    }
  });
  it('recusa outra origem e outro participante antes de gravar ou enviar',async()=>{
    const command=crypto.randomUUID();
    const request=(origin:string)=>new Request('https://beta.example.invalid/api/beta/participantes',{
      method:'POST',headers:{origin,host:'beta.example.invalid','content-type':'application/json'},
      body:JSON.stringify({action:'invite',id:command,email:'first@example.invalid'}),
    });
    expect((await POST(request('https://outra.example.invalid'))).status).toBe(403);
    expect(fake.user).not.toHaveBeenCalled();
    fake.user.mockResolvedValueOnce({data:{user:identity(occupants[1])},error:null});
    expect((await POST(request('https://beta.example.invalid'))).status).toBe(403);
    expect(fake.create).not.toHaveBeenCalled();
    const response=await POST(request('https://beta.example.invalid'));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(await response.text()).not.toContain('first@example.invalid');
    expect(fake.send).toHaveBeenCalledTimes(1);
  });
  afterAll(async()=>{vi.unstubAllEnvs();await pool?.end();});
});
