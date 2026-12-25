import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

vi.mock('server-only', () => ({}));

const socket = process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixtureSQL = (file: string) => readFileSync(new URL('../../operations/private-community/' + file, import.meta.url), 'utf8');

it.runIf(Boolean(socket))('persiste autoria Codex, recupera sem duplicar e corta o acesso após revogar', async () => {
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
    await expect(client.query(`
      insert into public.mandatos_codex_grupo(grupo_id,solicitacao_id,credencial_sha256,expira_em)
      values ($1,$2,$3,clock_timestamp() + interval '1 hour')`, [secondGroup, request.id, digest]))
      .rejects.toMatchObject({ code: '23503' });
    await client.query(`
      insert into public.mandatos_codex_grupo(grupo_id,solicitacao_id,credencial_sha256,expira_em)
      values ($1,$2,$3,clock_timestamp() + interval '1 hour')`, [group, request.id, digest]);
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
    });
    const credential = 'Bearer ' + 'a'.repeat(64);
    expect(await operate(credential, { action: 'read' })).toMatchObject({
      request: { id: request.id, version: 1, text: 'Melhorar o contexto.' }, groupId: group,
    });
    const payload = { action: 'contribute', request: { id: request.id, version: 1 },
      text: 'Ajuste e evidência de teste da fixture.', commit: 'c'.repeat(40) };
    const contribution = await operate(credential, payload);
    expect(contribution).toMatchObject({ repeated: false });
    expect(await operate(credential, payload)).toMatchObject({ ...contribution, repeated: true });
    await client.query('update public.mandatos_codex_grupo set revogado_em=clock_timestamp() where credencial_sha256=$1', [digest]);
    await expect(operate(credential, { action: 'read' })).rejects.toMatchObject({ status: 404 });
    await expect(operate(credential, payload)).rejects.toMatchObject({ status: 404 });
    await expect(client.query('update public.mandatos_codex_grupo set revogado_em=null')).rejects.toMatchObject({ code: '23514' });
    await expect(client.query("update public.mandatos_codex_grupo set expira_em=expira_em + interval '1 minute'"))
      .rejects.toMatchObject({ code: '23514' });
    const { rows } = await client.query(`
      select c.autor_conta_id,c.autor_sujeito_id,c.autor_nome,c.evidencia_commit,m.solicitacao_id
      from public.comentarios_grupo_privado c join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id
      where c.grupo_id=$1`, [group]);
    expect(rows).toEqual([{ autor_conta_id: null, autor_sujeito_id: null, autor_nome: 'Codex',
      evidencia_commit: payload.commit, solicitacao_id: request.id }]);
    const { rows: [acl] } = await client.query(`
      select has_table_privilege('authenticated','public.mandatos_codex_grupo','SELECT') as authenticated,
        has_table_privilege('anon','public.mandatos_codex_grupo','SELECT') as anon`);
    expect(acl).toEqual({ authenticated: false, anon: false });
  } finally {
    await client.end();
  }
}, 15_000);
