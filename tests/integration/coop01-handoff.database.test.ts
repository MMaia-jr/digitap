import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

vi.mock('server-only', () => ({}));

const socket = process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixtureSQL = (file: string) => readFileSync(new URL('../../operations/private-community/' + file, import.meta.url), 'utf8');

it.runIf(Boolean(socket))('encadeia a contribuição na transação do novo mandato individual', async () => {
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
      create table public.contas_acesso (id uuid primary key);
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
    await client.query(`
      insert into public.sujeitos_publicadores values ('${owner}');
      insert into public.contas_acesso values ('${owner}');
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
    const digest = (token: string) => createHash('sha256').update(token).digest('hex');
    const codexToken = 'a'.repeat(64);
    const museToken = 'b'.repeat(64);
    const codex = 'Bearer ' + codexToken;
    const muse = 'Bearer ' + museToken;
    const expiresAt = new Date(Date.now() + 120_000).toISOString();
    const reviewId = '44444444-4444-4444-8444-444444444444';
    const contributionId = '55555555-5555-4555-8555-555555555555';
    const {rows:[codexBinding,museBinding]} = await client.query<{id:string}>(`
      insert into public.vinculos_clientes_coop(agente,emissor,sujeito_externo)
      values ('Codex','local','codex'),('Muse/TxAI','tailnet','muse') returning id`);
    const {rows:[mandate]} = await client.query<{id:string}>(`
      insert into public.mandatos_codex_grupo(grupo_id,solicitacao_id,credencial_sha256,expira_em,vinculo_cliente)
      values ($1,$2,$3,$4,$5) returning id`,[group,request.id,digest(codexToken),expiresAt,codexBinding.id]);
    const operate = createCodexGroupOperation(async run => {
      await client.query('begin');
      try {
        const result = await run(client);
        await client.query('commit');
        return result;
      } catch (error) {
        await client.query('rollback');
        throw error;
      }
    }, { cooperation:true, requireClientBinding:true, reviews:() => [{
      codexMandateId:mandate.id, groupId:group, requestId:request.id, museBindingId:museBinding.id,
      codexContributionId:contributionId, museMandateId:reviewId, credentialDigest:digest(museToken), expiresAt,
      museRegrant:false,
    }] });
    await expect(operate(muse,{action:'read'})).rejects.toMatchObject({status:404});
    await operate(codex,{action:'read'});
    const publish = {action:'contribute',request:{id:request.id,version:1},text:'Resultado Codex.',commit:'c'.repeat(40)};
    const result = await operate(codex,publish) as {entryId:string;repeated:boolean};
    expect(result).toEqual({entryId:contributionId,repeated:false});
    expect(await operate(codex,publish)).toEqual({...result,repeated:true});
    expect(await operate(muse,{action:'read'})).toMatchObject({
      agent:'Muse/TxAI',mandateId:reviewId,groupId:group,request:{id:result.entryId,text:publish.text},
    });
    await expect(operate(muse,publish)).rejects.toMatchObject({status:409});
    const review = {...publish,request:{id:result.entryId,version:1},text:'Revisão Muse.'};
    const reviewed = await operate(muse,review);
    expect(await operate(muse,review)).toMatchObject({...reviewed,repeated:true});
    const {rows} = await client.query(`
      select c.autor_nome as author, m.solicitacao_id as source
      from public.comentarios_grupo_privado c join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id
      where m.id in ($1,$2) order by c.ordem`,[mandate.id,reviewId]);
    expect(rows).toEqual([{author:'Codex',source:request.id},{author:'Muse/TxAI',source:result.entryId}]);
    await client.query('update public.mandatos_codex_grupo set revogado_em=clock_timestamp() where id=$1',[reviewId]);
    await expect(operate(muse,{action:'read'})).rejects.toMatchObject({status:404});
    expect(await operate(codex,publish)).toEqual({...result,repeated:true});
  } finally {
    await client.end();
  }
}, 15_000);
