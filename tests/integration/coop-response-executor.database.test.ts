// Requires the existing DD01 synthetic bootstrap in a disposable local cluster.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

vi.mock('server-only',()=>({}));

const socket=process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const sha=(value:string)=>createHash('sha256').update(value).digest('hex');

it.runIf(Boolean(socket))('verifica seletor, reserva, contribuição e revogação no grant DD01', async()=>{
  if(!socket||!/^\/private\/(?:var\/folders\/[\w/]+\/T|tmp)\/digitap-codex\.[A-Za-z0-9]{8,12}\/socket$/.test(socket))
    throw Error('Use somente o socket local descartável qualificado.');
  const connection={host:socket,port:5432,database:'digitap_codex_fixture'};
  const owner=new Client({...connection,user:'postgres'});
  await owner.connect();
  const previousGate=process.env.DIGITAP_ALE_LOCAL_RESPONSE;
  try{
    const {rows:[target]}=await owner.query('select current_database() as name,inet_server_addr() is null as local');
    expect(target).toEqual({name:'digitap_codex_fixture',local:true});
    const {rows}=await owner.query(`select r.mandate_id as mandate,r.participant_id as participant,
      r.group_id as "group",r.activity_id as activity,r.decided_by as owner,m.expira_em as expires,
      c.id as source,c.autor_conta_id as account,c.autor_sujeito_id as subject,c.texto as text
      from digitap_beta.coop_browser_requests r
      join public.mandatos_codex_grupo m on m.id=r.mandate_id
      join public.comentarios_grupo_privado c on c.grupo_id=r.group_id and c.atividade_id=r.activity_id
      where r.session_digest=repeat('d',64) and c.texto='Demanda sintética de continuidade'`);
    expect(rows).toHaveLength(1);
    const scope=rows[0];
    await owner.query(readFileSync(new URL('../../supabase/migrations/20270102120000_ale_response_executor_identifier.sql',import.meta.url),'utf8'));
    const token=randomBytes(32).toString('hex'), executor='response:third-client', commit='a'.repeat(40);
    const attempt=randomUUID(),revokedSource=randomUUID(),revokedAttempt=randomUUID();
    await owner.query('update digitap_beta.coop_browser_requests set remembered_digest=$1 where mandate_id=$2',[sha(token),scope.mandate]);
    await owner.query(`insert into public.comentarios_grupo_privado
      (id,grupo_id,atividade_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
      values($1,$2,$3,$4,$5,'Curadoria',$6,'comentario',$7)`,
    [revokedSource,scope.group,scope.activity,scope.account,scope.subject,randomUUID(),scope.text]);
    for(const source of [scope.source,revokedSource])await owner.query(`insert into digitap_beta.ale_local_response
      (mandate_id,source_id,owner_id,participant_id,activity_id,group_id,source_sha,base_commit,executor,expires_at)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [scope.mandate,source,scope.owner,scope.participant,scope.activity,scope.group,sha(scope.text),commit,executor,scope.expires]);

    process.env.DIGITAP_ALE_LOCAL_RESPONSE='enabled';
    const operate=createCodexGroupOperation(async <T>(work:(sql:Client)=>Promise<T>)=>{
      const db=new Client({...connection,user:'digitap_beta_coop'});
      await db.connect();
      try{
        await db.query('begin');
        const result=await work(db);
        await db.query('commit');
        return result;
      }catch(error){await db.query('rollback');throw error;}
      finally{await db.end();}
    },{cooperation:true,requireClientBinding:true,dailyActivity:true});
    const call=(sourceId:string|null,input:unknown)=>operate(`Bearer ${token}`,input,'operation',
      {sourceId,groupId:scope.group,activityId:scope.activity,expectedMandate:scope.mandate});
    const reserve={action:'aleReserve',attempt,commit,hash:sha(scope.text),executor};
    const answer=(source:string,id:string,selector:string)=>({action:'contribute',request:{id:source,version:1},
      text:'Resposta sintética com recibo verificável.',commit,aleAttempt:id,aleExecutor:selector});

    expect(await call(null,{action:'aleList',commit,executor})).toMatchObject({executor,participant:{id:scope.participant}});
    await expect(call(scope.source,{...reserve,executor:'response:other'})).rejects.toMatchObject({status:404});
    expect(await call(scope.source,reserve)).toMatchObject({executor,source:scope.source,attempt,status:'RESERVED'});
    await call(scope.source,{action:'read'});
    await expect(call(scope.source,answer(scope.source,attempt,'response:other'))).rejects.toMatchObject({status:404});
    await expect(call(scope.source,answer(scope.source,randomUUID(),executor))).rejects.toMatchObject({status:404});
    expect(await call(scope.source,answer(scope.source,attempt,executor))).toMatchObject({repeated:false});
    await expect(call(scope.source,answer(scope.source,attempt,'response:other'))).rejects.toMatchObject({status:404});
    const {rows:[count]}=await owner.query(`select count(*)::int as total from public.comentarios_grupo_privado
      where mandato_codex_id=$1 and coop_source_id=$2`,[scope.mandate,scope.source]);
    expect(count.total).toBe(1);

    await call(revokedSource,{action:'read'});
    await call(revokedSource,{...reserve,attempt:revokedAttempt});
    await owner.query('update digitap_beta.ale_local_response set revoked_at=clock_timestamp() where source_id=$1',[revokedSource]);
    await expect(call(revokedSource,{...reserve,action:'aleCheck',attempt:revokedAttempt})).rejects.toMatchObject({status:404});
    await expect(call(revokedSource,answer(revokedSource,revokedAttempt,executor))).rejects.toMatchObject({status:404});
  }finally{
    if(previousGate===undefined)delete process.env.DIGITAP_ALE_LOCAL_RESPONSE;
    else process.env.DIGITAP_ALE_LOCAL_RESPONSE=previousGate;
    await owner.end();
  }
});
