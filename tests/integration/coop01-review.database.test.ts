import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

vi.mock('server-only', () => ({}));

const socket = process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixtureSQL = (file: string) => readFileSync(new URL('../../operations/private-community/' + file, import.meta.url), 'utf8');

it.runIf(Boolean(socket))('vincula revisão à resposta e separa as instalações GPT e Muse', async () => {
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
    const owner = '11111111-1111-4111-8111-111111111111';
    const group = '22222222-2222-4222-8222-222222222222';
    const secondGroup = '33333333-3333-4333-8333-333333333333';
    const digest = createHash('sha256').update('a'.repeat(64)).digest('hex');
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
    const { rows: [mandate] } = await client.query<{ id: string }>(`
      insert into public.mandatos_codex_grupo(grupo_id,solicitacao_id,credencial_sha256,expira_em)
      values ($1,$2,$3,clock_timestamp() + interval '1 hour') returning id`, [group, request.id, digest]);
    const { rows: [response] } = await client.query<{ id: string }>(`
      insert into public.comentarios_grupo_privado
      (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit)
      values ($1,$2,'Codex',$2,'comentario','Resposta selecionada',$3) returning id`, [group,mandate.id,'c'.repeat(40)]);
    const { rows: [gpt, muse] } = await client.query<{ id: string }>(`
      insert into public.vinculos_clientes_coop(agente,emissor,sujeito_externo)
      values ('GPT','synthetic-gpt','fixture-1'),('Muse/TxAI','synthetic-muse','fixture-1') returning id`);
    const addMandate = (agent: string, clientId: string, token: string) => client.query(`
      insert into public.mandatos_codex_grupo(grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
      values ($1,$2,$3,clock_timestamp()+interval '1 hour',$4,'revisar',$5)`,
      [group,response.id,createHash('sha256').update(token).digest('hex'),agent,clientId]);
    await expect(addMandate('GPT',muse.id,'d'.repeat(64))).rejects.toMatchObject({code:'23503'});
    await addMandate('GPT',gpt.id,'b'.repeat(64));
    await addMandate('Muse/TxAI',muse.id,'e'.repeat(64));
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
    }, { cooperation: true });
    const gptToken = 'Bearer ' + 'b'.repeat(64);
    const museToken = 'Bearer ' + 'e'.repeat(64);
    expect(await operate(gptToken,{action:'read'})).toMatchObject({agent:'GPT',request:{id:response.id,text:'Resposta selecionada'}});
    expect(await operate(museToken,{action:'read'})).toMatchObject({agent:'Muse/TxAI',request:{id:response.id}});
    const input={action:'contribute',request:{id:response.id,version:1},text:'Revisão da fixture.',commit:'d'.repeat(40)};
    const write=await operate(gptToken,input);
    expect(write).toMatchObject({repeated:false});
    expect(await operate(gptToken,input)).toMatchObject({...write,repeated:true});
    await client.query('update public.vinculos_clientes_coop set revogado_em=clock_timestamp() where id=$1',[gpt.id]);
    await expect(operate(gptToken,{action:'read'})).rejects.toMatchObject({status:404});
    expect(await operate(museToken,{action:'read'})).toMatchObject({agent:'Muse/TxAI'});
    const {rows:[record]}=await client.query(`
      select s.autor_nome as author, m.solicitacao_id as source
      from public.comentarios_grupo_privado s join public.mandatos_codex_grupo m on m.id=s.mandato_codex_id
      where s.autor_nome='GPT'`);
    expect(record).toEqual({author:'GPT',source:response.id});
  } finally {
    await client.end();
  }
}, 15_000);
