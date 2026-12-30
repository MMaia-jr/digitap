import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Client } from 'pg';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import type { Transaction } from '../../src/lib/database.server';

vi.mock('server-only', () => ({}));
import { createProjectDiscussion } from '../../src/lib/discussions/service.server';

const endpoint = process.env.DIGITAP_IDEAS_PILOT_TEST_SQL;
const ids = { owner: randomUUID(), account: randomUUID(), subject: randomUUID(),
  project: randomUUID(), group: randomUUID(), activity: randomUUID(), request: randomUUID() };
let writer: Client;
let reader: Client;

function connection() {
  const url = new URL(endpoint ?? '');
  if (url.protocol !== 'postgresql:' || url.hostname !== '127.0.0.1' || Number(url.port) < 1024 ||
      !/^\/digitap_ideas_pilot_[a-f0-9]{8}$/.test(url.pathname) || url.search || url.hash) {
    throw new Error('Somente PostgreSQL descartável em loopback.');
  }
  return new Client({ connectionString: url.toString(), connectionTimeoutMillis: 2400 });
}

function transaction(client: Client): Transaction {
  return async operation => {
    await client.query('begin');
    try {
      await client.query("set local statement_timeout='4s'");
      const result = await operation(client);
      await client.query('commit');
      return result;
    } catch (error) { await client.query('rollback'); throw error; }
  };
}

function discussion(client: Client) {
  return createProjectDiscussion({ groupId: ids.group, transaction: transaction(client),
    actor: async () => ({ id: ids.owner, email_confirmed_at: 'synthetic' }) });
}

beforeAll(async () => {
  if (!endpoint) return;
  vi.stubEnv('DIGITAP_PRIVATE_COMMUNITY', 'enabled');
  vi.stubEnv('DIGITAP_BETA_PERIMETER', 'closed');
  vi.stubEnv('DIGITAP_ACCESS_MODE', 'invite-only');
  vi.stubEnv('DIGITAP_BETA_ADMISSIONS', 'disabled');
  writer = connection();
  await writer.connect();
  await writer.query(`
    create table public.contas_acesso(id uuid primary key,auth_user_id uuid,papel text,situacao text,organizacao_id uuid);
    create table public.pessoas_fisicas(conta_id uuid,sujeito_id uuid);
    create table public.sujeitos_publicadores(id uuid primary key,criado_por_conta_id uuid,nome_publico text,tipo text,estado text);
    create table public.vinculos_publicadores(sujeito_id uuid,conta_id uuid,escopos text[],atual boolean,situacao text,papel_vinculo text);
    create table public.projetos(id uuid primary key,sujeito_id uuid,titulo text);
    create table public.vinculos_colaboracao(id uuid primary key default gen_random_uuid(),projeto_id uuid,sujeito_id uuid,status text);
    create table public.atividades(id uuid primary key,projeto_id uuid,criada_por_conta_id uuid,criado_por_sujeito_id uuid);
    create table public.registros_memoria(id uuid,versao integer,publica boolean,primary key(id,versao));
  `);
  await writer.query(readFileSync(new URL('../../operations/private-community/schema-review.sql', import.meta.url), 'utf8'));
  await writer.query(`insert into public.contas_acesso values($1,$2,'publicador','ativa',null)`, [ids.account, ids.owner]);
  await writer.query('insert into public.pessoas_fisicas values($1,$2)', [ids.account, ids.subject]);
  await writer.query("insert into public.sujeitos_publicadores values($1,$2,'Titular','pessoa_fisica','ativo')", [ids.subject, ids.account]);
  await writer.query("insert into public.vinculos_publicadores values($1,$2,array['ler_privado','editar'],true,'ativo','titular')", [ids.subject, ids.account]);
  await writer.query("insert into public.projetos values($1,$2,'Projeto descartável')", [ids.project, ids.subject]);
  await writer.query("insert into public.comunidades_privadas(titular_id,nome) values($1,'Comunidade descartável')", [ids.subject]);
  const community = (await writer.query('select id from public.comunidades_privadas')).rows[0].id;
  await writer.query("insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome) values($1,$2,$3,$4,'Grupo descartável')",
    [ids.group, community, ids.subject, ids.project]);
  await writer.query('insert into public.atividades values($1,$2,$3,$4)', [ids.activity, ids.project, ids.account, ids.subject]);
});

afterAll(async () => { await reader?.end(); await writer?.end(); vi.unstubAllEnvs(); });

it.runIf(Boolean(endpoint))('persiste decisão autorizada e recupera em nova conexão sem segunda escrita', async () => {
  const choice = { operationId: ids.request, kind: 'decisao', text: 'Prosseguir no DD-01.', activityId: ids.activity };
  const saved = await discussion(writer).send(ids.project, choice);
  expect(saved.repeated).toBe(false);
  expect(saved.entry).toMatchObject({ tipo: 'decisao', texto: choice.text, atividade_id: ids.activity, autor: 'Titular' });
  await writer.end();
  reader = connection();
  await reader.connect();
  const recovered = await discussion(reader).latestOwnActivityDecision(ids.project, ids.activity);
  expect(recovered).toMatchObject({ id: saved.entry.id, ordem: saved.entry.ordem,
    tipo: 'decisao', texto: choice.text, autor: 'Titular', atividade_id: ids.activity });
  expect((await reader.query('select count(*)::int as n from public.comentarios_grupo_privado')).rows[0].n).toBe(1);
  expect((await discussion(reader).read(ids.project, undefined, saved.entry.id, ids.activity)).entries[0].id).toBe(saved.entry.id);
});
