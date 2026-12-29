import { readFileSync } from 'node:fs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';
import { admitCooperation } from '../../src/lib/discussions/coop-admission.server';
import { bindMuseReview, type AuthorizedReview } from '../../src/lib/discussions/coop-handoff.server';
import type { Sql } from '../../src/lib/database.server';

vi.mock('server-only', () => ({}));

const socket = process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixtureSQL = (file: string) => readFileSync(new URL('../../operations/private-community/' + file, import.meta.url), 'utf8');

it.runIf(Boolean(socket))('reemite somente uma revisão Muse para a mesma identidade sem reativar a concessão anterior', async () => {
  if (!socket || !/^\/private\/var\/folders\/[\w/]+\/T\/digitap-codex\.[a-zA-Z0-9]+\/socket$/.test(socket)) {
    throw new Error('Use exclusivamente o socket descartável do ensaio Codex.');
  }
  const client = new Client({ host: socket, port: 5432, user: 'postgres', database: 'digitap_codex_fixture' });
  await client.connect();
  try {
    const { rows: [destination] } = await client.query('select current_database() as name, inet_server_addr() is null as local');
    expect(destination).toEqual({ name: 'digitap_codex_fixture', local: true });
    await client.query(`
      create role anon; create role authenticated; create role service_role;
      create table public.sujeitos_publicadores (id uuid primary key);
      create table public.projetos (id uuid primary key,sujeito_id uuid not null);
      create table public.vinculos_colaboracao (projeto_id uuid,status text);
      create table public.contas_acesso (id uuid primary key,auth_user_id uuid not null);
      create table public.atividades (id uuid primary key);
      create table public.registros_memoria (id uuid,versao integer,publica boolean,primary key(id,versao));
    `);
    await client.query(fixtureSQL('schema-review.sql'));
    await client.query(fixtureSQL('schema-codex-review.sql'));
    await client.query(fixtureSQL('schema-coop-review.sql'));
    await client.query(fixtureSQL('schema-muse-regrant-review.sql'));
    const owner = '11111111-1111-4111-8111-111111111111';
    const group = '22222222-2222-4222-8222-222222222222';
    const secondGroup = '33333333-3333-4333-8333-333333333333';
    const digest = (token: string) => createHash('sha256').update(token).digest('hex');
    await client.query(`
      insert into public.sujeitos_publicadores values ('${owner}');
      insert into public.contas_acesso values ('${owner}','${owner}');
      insert into public.projetos values ('${group}','${owner}'),('${secondGroup}','${owner}');
      insert into public.comunidades_privadas(id,titular_id,nome) values ('${owner}','${owner}','DigItap');
      insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome) values
        ('${group}','${owner}','${owner}','${group}','Desenvolvimento'),
        ('${secondGroup}','${owner}','${owner}','${secondGroup}','Outro grupo');
    `);
    const { rows: [request] } = await client.query<{ id: string }>(`
      insert into public.comentarios_grupo_privado(grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
      values ($1,$2,$2,'Titular',gen_random_uuid(),'comentario','Melhorar o contexto.')
      returning id`, [group, owner]);
    const issuer='https://tailnet.example';
    const subject='verified-device';
    const {rows:[identity]}=await client.query<{id:string}>(`
      insert into public.vinculos_clientes_coop(agente,emissor,sujeito_externo)
      values ('Muse/TxAI',$1,$2) returning id`,[issuer,subject]);
    const {rows:[codexIdentity]}=await client.query<{id:string}>(`
      insert into public.vinculos_clientes_coop(agente,emissor,sujeito_externo)
      values ('Codex','local','codex-local') returning id`);
    const { rows: [mandate] } = await client.query<{ id: string }>(`
      insert into public.mandatos_codex_grupo
        (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
      values ($1,$2,$3,clock_timestamp() + interval '1 hour','Codex','responder',$4) returning id`,
      [group, request.id, digest('a'.repeat(64)),codexIdentity.id]);
    const { rows: [response] } = await client.query<{ id: string }>(`
      insert into public.comentarios_grupo_privado
      (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit)
      values ($1,$2,'Codex',$2,'comentario','Resposta selecionada',$3) returning id`, [group,mandate.id,'c'.repeat(40)]);
    const { rows: [otherCodexSource] } = await client.query<{ id: string }>(`
      insert into public.comentarios_grupo_privado
      (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit)
      values ($1,$2,'Codex',$2,'comentario','Outra fonte Codex',$3) returning id`, [group,mandate.id,'d'.repeat(40)]);
    const previous='b'.repeat(64), current='c'.repeat(64);
    const grant=(key:string,source:string,reissued:boolean)=>client.query<{id:string}>(`
      insert into public.mandatos_codex_grupo
        (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,reemissao_muse)
      values ($1,$2,$3,clock_timestamp()+interval '15 minutes','Muse/TxAI','revisar',$4,$5) returning id`,
      [group,source,digest(key),identity.id,reissued]);
    const {rows:[old]}=await grant(previous,response.id,false);
    await expect(grant(current,response.id,true)).rejects.toMatchObject({code:'23514'});
    await client.query('update public.mandatos_codex_grupo set revogado_em=clock_timestamp() where id=$1',[old.id]);
    const {rows:[revocation]}=await client.query(`
      update public.vinculos_clientes_coop set revogado_em=clock_timestamp() where id=$1 returning revogado_em`,[identity.id]);
    // A revoked grant for another Codex source in the same group cannot authorize this source.
    await expect(grant(current,otherCodexSource.id,true)).rejects.toMatchObject({code:'23514'});
    await expect(client.query('update public.vinculos_clientes_coop set revogado_em=null where id=$1',[identity.id]))
      .rejects.toMatchObject({code:'23514'});
    await expect(client.query(`
      insert into public.vinculos_clientes_coop(agente,emissor,sujeito_externo)
      values ('Muse/TxAI',$1,$2)`, [issuer,subject])).rejects.toMatchObject({code:'23505'});
    await expect(grant('e'.repeat(64),response.id,false)).rejects.toMatchObject({code:'23514'});
    await expect(grant(current,request.id,true)).rejects.toMatchObject({code:'23514'});
    const review:AuthorizedReview={
      codexMandateId:mandate.id,groupId:group,requestId:request.id,codexContributionId:response.id,
      museBindingId:identity.id,museMandateId:randomUUID(),credentialDigest:digest(current),
      expiresAt:new Date(Date.now()+60_000).toISOString(),museRegrant:true,
    };
    await client.query('begin');
    try{
      await bindMuseReview(client as unknown as Sql,review);
      await client.query('commit');
    }catch(error){
      await client.query('rollback');
      throw error;
    }
    const {rows:[newGrant]}=await client.query<{id:string}>(
      'select id from public.mandatos_codex_grupo where id=$1',[review.museMandateId]);
    await expect(grant('f'.repeat(64),response.id,true)).rejects.toMatchObject({code:'23505'});
    await expect(client.query('update public.mandatos_codex_grupo set reemissao_muse=true where id=$1',[old.id]))
      .rejects.toMatchObject({code:'23514'});
    const transaction: Parameters<typeof createCodexGroupOperation>[0] = async work=>{
      await client.query('begin');
      try{
        const result=await work(client);
        await client.query('commit');
        return result;
      }catch(error){
        await client.query('rollback');
        throw error;
      }
    };
    const operate=createCodexGroupOperation(transaction,{cooperation:true,requireClientBinding:true,allowMuseRegrant:true});
    const defaultOperation=createCodexGroupOperation(transaction,{cooperation:true,requireClientBinding:true});
    await expect(operate('Bearer '+previous,{action:'read'})).rejects.toMatchObject({status:404});
    await expect(defaultOperation('Bearer '+current,{action:'read'})).rejects.toMatchObject({status:404});
    expect(await operate('Bearer '+current,null,'authorize')).toMatchObject({
      agent:'Muse/TxAI',issuer,subject,mandateId:newGrant.id,requestId:response.id,
    });
    await operate('Bearer '+current,{action:'read'});
    await operate('Bearer '+current,{action:'contribute',request:{id:response.id,version:1},
      text:'Revisão desta fonte pela mesma identidade.',commit:'d'.repeat(40)});
    await client.query('update public.mandatos_codex_grupo set revogado_em=clock_timestamp() where id=$1',[newGrant.id]);
    await expect(operate('Bearer '+current,{action:'read'})).rejects.toMatchObject({status:404});
    const {rows:[after]}=await client.query(`
      select v.revogado_em, c.autor_nome, m.solicitacao_id from public.vinculos_clientes_coop v
      join public.mandatos_codex_grupo m on m.vinculo_cliente=v.id
      join public.comentarios_grupo_privado c on c.mandato_codex_id=m.id where m.id=$1`,[newGrant.id]);
    expect(after).toEqual({revogado_em:revocation.revogado_em,autor_nome:'Muse/TxAI',solicitacao_id:response.id});

    const {rows:[unusedIdentity]}=await client.query<{id:string}>(`
      insert into public.vinculos_clientes_coop(agente,emissor,sujeito_externo)
      values ('Muse/TxAI','local','muse-never-admitted') returning id`);
    await client.query('update public.vinculos_clientes_coop set revogado_em=clock_timestamp() where id=$1',[unusedIdentity.id]);
    await expect(client.query(`
      insert into public.mandatos_codex_grupo
        (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,reemissao_muse)
      values ($1,$2,$3,clock_timestamp()+interval '15 minutes','Muse/TxAI','revisar',$4,true)`,
      [group,response.id,digest('g'.repeat(64)),unusedIdentity.id])).rejects.toMatchObject({code:'23514'});

    const {rows:[expiredCodex]}=await client.query<{id:string}>(`
      insert into public.mandatos_codex_grupo
        (grupo_id,solicitacao_id,credencial_sha256,criado_em,expira_em,agente,finalidade,vinculo_cliente)
      values ($1,$2,$3,clock_timestamp()-interval '2 hours',clock_timestamp()-interval '1 hour',
        'Codex','responder',$4) returning id`,[group,request.id,digest('h'.repeat(64)),codexIdentity.id]);
    const {rows:[expiredSource]}=await client.query<{id:string}>(`
      insert into public.comentarios_grupo_privado
        (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit)
      values ($1,$2,'Codex',$2,'comentario','Fonte vinculada a mandato expirado',$3) returning id`,
      [group,expiredCodex.id,'a'.repeat(40)]);
    await expect(client.query(`
      insert into public.mandatos_codex_grupo
        (grupo_id,solicitacao_id,credencial_sha256,criado_em,expira_em,agente,finalidade,vinculo_cliente,reemissao_muse)
      values ($1,$2,$3,clock_timestamp()-interval '30 minutes',clock_timestamp()+interval '15 minutes',
        'Muse/TxAI','revisar',$4,true)`,
      [group,expiredSource.id,digest('i'.repeat(64)),identity.id])).rejects.toMatchObject({code:'23514'});

    const admitNext = async (museBindingId:string, requestText:string) => {
      const requestOperationId=randomUUID();
      const {rows:[nextRequest]}=await client.query<{id:string}>(`
        insert into public.comentarios_grupo_privado
          (grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
        values ($1,$2,$2,'Titular',$4,'comentario',$3) returning id`,[group,owner,requestText,requestOperationId]);
      const nextCodexToken = randomBytes(32).toString('hex');
      const nextMuseToken = randomBytes(32).toString('hex');
      const nextCodexMandateId = randomUUID();
      const nextContributionId = randomUUID();
      const nextMuseMandateId = randomUUID();
      const window = {
        ownerId:owner,projectId:group,groupId:group,codexBindingId:codexIdentity.id,museBindingId,
        startsAt:new Date(Date.now()-1000).toISOString(),expiresAt:new Date(Date.now()+60_000).toISOString(),
        slots:[
          {requestOperationId,codexMandateId:nextCodexMandateId,codexDigest:digest(nextCodexToken),codexContributionId:nextContributionId,
            museMandateId:nextMuseMandateId,museDigest:digest(nextMuseToken)},
          {requestOperationId:randomUUID(),codexMandateId:randomUUID(),codexDigest:digest(randomUUID()),codexContributionId:randomUUID(),
            museMandateId:randomUUID(),museDigest:digest(randomUUID())},
        ],
      };
      const localReview:AuthorizedReview={
        codexMandateId:nextCodexMandateId,groupId:group,requestOperationId,
        codexContributionId:nextContributionId,museBindingId,museMandateId:nextMuseMandateId,
        credentialDigest:digest(nextMuseToken),expiresAt:window.expiresAt,museRegrant:true,
      };
      await admitCooperation(client as unknown as Sql,window,nextRequest.id,requestOperationId,[localReview]);
      return {nextRequest,requestOperationId,nextCodexToken,nextMuseToken,nextCodexMandateId,nextContributionId,nextMuseMandateId,window,localReview};
    };
    const resumed = await admitNext(identity.id,'Retomar com readmissão individual.');
    const nextCodexOperation=createCodexGroupOperation(transaction,{
      cooperation:true,requireClientBinding:true,reviews:()=>[resumed.localReview],
    });
    await nextCodexOperation('Bearer '+resumed.nextCodexToken,{action:'read'});
    const nextContribution=await nextCodexOperation('Bearer '+resumed.nextCodexToken,{
      action:'contribute',request:{id:resumed.nextRequest.id,version:1},
      text:'Contribuição Codex após readmissão autorizada.',commit:'e'.repeat(40),
    }) as {entryId:string};
    expect(nextContribution.entryId).toBe(resumed.nextContributionId);
    const nextMuseOperation=createCodexGroupOperation(transaction,{
      cooperation:true,requireClientBinding:true,allowMuseRegrant:true,
    });
    expect(await nextMuseOperation('Bearer '+resumed.nextMuseToken,{action:'read'})).toMatchObject({
      agent:'Muse/TxAI',request:{id:resumed.nextContributionId},
    });

    const blocked = await admitNext(unusedIdentity.id,'Contribuição sem histórico Muse deve reverter.');
    const blockedOperation=createCodexGroupOperation(transaction,{
      cooperation:true,requireClientBinding:true,reviews:()=>[blocked.localReview],
    });
    await blockedOperation('Bearer '+blocked.nextCodexToken,{action:'read'});
    await expect(blockedOperation('Bearer '+blocked.nextCodexToken,{
      action:'contribute',request:{id:blocked.nextRequest.id,version:1},
      text:'Isto deve sofrer rollback.',commit:'f'.repeat(40),
    })).rejects.toMatchObject({code:'23514'});
    const {rows:[rolledBack]}=await client.query<{count:string}>(`
      select count(*)::text as count from public.comentarios_grupo_privado where mandato_codex_id=$1`,
      [blocked.nextCodexMandateId]);
    expect(rolledBack.count).toBe('0');
  } finally {
    await client.end();
  }
}, 15_000);
