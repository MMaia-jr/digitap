import { readFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

import { createProjectDiscussion } from '../../src/lib/discussions/service.server';
import type { Transaction } from '../../src/lib/database.server';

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
    const owner=randomUUID(), outsider=randomUUID(), group=randomUUID();
    await client.query(`
      alter table public.sujeitos_publicadores add column nome_publico text not null default 'Pessoa de teste',
        add column tipo text not null default 'pessoa_fisica', add column estado text not null default 'ativo',
        add column criado_por_conta_id uuid;
      alter table public.contas_acesso add column auth_user_id uuid, add column papel text not null default 'publicador',
        add column situacao text not null default 'ativa', add column organizacao_id uuid;
      alter table public.projetos add column titulo text not null default 'Projeto sintético';
      alter table public.vinculos_colaboracao add column id uuid, add column sujeito_id uuid;
      create table public.pessoas_fisicas(conta_id uuid primary key,sujeito_id uuid not null);
      create table public.vinculos_publicadores(sujeito_id uuid,conta_id uuid,escopos text[],atual boolean,situacao text,papel_vinculo text);
    `);
    for (const user of [owner,outsider]){
      await client.query('insert into public.sujeitos_publicadores(id,criado_por_conta_id) values ($1,$1)',[user]);
      await client.query('insert into public.contas_acesso(id,auth_user_id) values ($1,$1)',[user]);
      await client.query('insert into public.pessoas_fisicas values ($1,$1)',[user]);
      await client.query("insert into public.vinculos_publicadores values ($1,$1,array['ler_privado','editar'],true,'ativo','titular')",[user]);
    }
    await client.query('insert into public.projetos(id,sujeito_id) values ($1,$2)',[group,owner]);
    await client.query("insert into public.comunidades_privadas(id,titular_id,nome) values ($1,$1,'DigItap')",[owner]);
    await client.query(`insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome)
      values ($1,$2,$2,$1,'Desenvolvimento')`,[group,owner]);
    await client.query(`insert into public.vinculos_colaboracao(id,projeto_id,sujeito_id,status,grupo_privado_id)
      values (gen_random_uuid(),$1,$2,'ativo',$1)`,[group,outsider]);
    const codexBindingId=randomUUID(),museBindingId=randomUUID();
    await client.query(`insert into public.vinculos_clientes_coop(id,agente,emissor,sujeito_externo)
      values ($1,'Codex','local','codex'),($2,'Muse/TxAI','tailnet','muse')`,[codexBindingId,museBindingId]);
    const digest=(key:string)=>createHash('sha256').update(key).digest('hex');
    const credentials=[['1'.repeat(64),'2'.repeat(64)],['3'.repeat(64),'4'.repeat(64)]];
    const slots=credentials.map(([codex,muse])=>({requestOperationId:randomUUID(),codexMandateId:randomUUID(),museMandateId:randomUUID(),
      codexContributionId:randomUUID(),codexDigest:digest(codex),museDigest:digest(muse)}));
    const window={slots,ownerId:owner,projectId:group,groupId:group,codexBindingId,museBindingId,
      startsAt:new Date(Date.now()-1000).toISOString(),expiresAt:new Date(Date.now()+120_000).toISOString()};
    for (const [key,value] of Object.entries({NODE_ENV:'development', DIGITAP_AGENT_COOP_PILOT:'enabled',
      DIGITAP_CODEX_GROUP_PILOT:'enabled', DIGITAP_PRIVATE_COMMUNITY:'enabled', DIGITAP_BETA_PROJECT_DISCUSSION:'enabled',
      DIGITAP_BETA_PERIMETER:'closed', DIGITAP_ACCESS_MODE:'invite-only',DIGITAP_COOP_ADMISSION_WINDOW:JSON.stringify(window)})){
      vi.stubEnv(key,value);
    }
    const transaction:Transaction=async work=>{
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
    const conversation=(id:string)=>createProjectDiscussion({groupId:group,transaction,
      actor:async()=>({id,email_confirmed_at:'synthetic'})});
    const ownerConversation=conversation(owner);
    const outsiderConversation=conversation(outsider);
    expect((await ownerConversation.read(group)).canRequestAgents).toBe(true);
    expect((await outsiderConversation.read(group)).canRequestAgents).toBe(false);
    const input={operationId:randomUUID(),kind:'comentario',text:'Ajudem a formular uma instrução simples.',requestAgents:true};
    await expect(outsiderConversation.send(group,input)).rejects.toMatchObject({status:422});
    const ordinary=await ownerConversation.send(group,{operationId:randomUUID(),kind:input.kind,text:'Mensagem sem solicitação.'});
    expect(ordinary.agentsRequested).toBeUndefined();
    const operate=createCodexGroupOperation(transaction,{cooperation:true,requireClientBinding:true});
    for (const [index,[codex,muse]] of credentials.entries()){
      const codexBearer='Bearer '+codex,museBearer='Bearer '+muse;
      await expect(operate(codexBearer,{action:'read'})).rejects.toMatchObject({status:404});
      const command={...input,operationId:slots[index].requestOperationId};
      const result=await ownerConversation.send(group,command);
      expect(result).toMatchObject({repeated:false,agentsRequested:true});
      expect(await ownerConversation.send(group,command)).toMatchObject({repeated:true,entry:{id:result.entry.id}});
      expect(await operate(codexBearer,{action:'read'})).toMatchObject({request:{id:result.entry.id}});
      await expect(operate(museBearer,{action:'read'})).rejects.toMatchObject({status:404});
      const reply=await operate(codexBearer,{action:'contribute',request:{id:result.entry.id,version:1},
        text:'Uma frase simples para orientar o envio.',commit:'f'.repeat(40)});
      expect(reply).toMatchObject({entryId:slots[index].codexContributionId});
      expect(await operate(museBearer,{action:'read'})).toMatchObject({
        agent:'Muse/TxAI',groupId:group,request:{id:slots[index].codexContributionId},
      });
    }
    await expect(ownerConversation.send(group,input)).rejects.toMatchObject({status:422});
    const {rows:[record]}=await client.query('select count(*)::int as admissions from public.mandatos_codex_grupo where agente=$1',['Codex']);
    expect(record.admissions).toBe(2);
    await expect(ownerConversation.recover(group,input.operationId)).rejects.toMatchObject({status:404});
  } finally {
    vi.unstubAllEnvs();
    await client.end();
  }
}, 15_000);
