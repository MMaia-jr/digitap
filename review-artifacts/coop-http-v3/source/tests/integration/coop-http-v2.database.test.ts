import { readFileSync } from 'node:fs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { admitCooperation } from '../../src/lib/discussions/coop-admission.server';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';
import type { Sql } from '../../src/lib/database.server';

vi.mock('server-only', () => ({}));

const socket = process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixtureSQL = (file: string) => readFileSync(new URL('../../operations/private-community/' + file, import.meta.url), 'utf8');
const digest = (value: string) => createHash('sha256').update(value).digest('hex');

it.runIf(Boolean(socket))('qualifica somente autorização, slot concorrente, unicidade e expiração de escrita HTTP v2', async () => {
  if (!socket || !/^\/private\/(?:var\/folders\/[\w/]+\/T|tmp)\/digitap-codex\.[a-f0-9]{12}\/socket$/.test(socket)) {
    throw new Error('Use exclusivamente o socket PostgreSQL descartável local já qualificado.');
  }
  const client = new Client({ host: socket, port: 5432, user: 'postgres', database: 'digitap_codex_fixture' });
  await client.connect();
  const other = new Client({ host: socket, port: 5432, user: 'postgres', database: 'digitap_codex_fixture' });
  await other.connect();
  const transaction = async <T>(db: Client, work: (sql: Sql) => Promise<T>) => {
    await db.query('begin');
    try {
      const result = await work(db as unknown as Sql);
      await db.query('commit');
      return result;
    } catch (error) {
      await db.query('rollback');
      throw error;
    }
  };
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

    const owner=randomUUID(), project=randomUUID(), group=randomUUID(), codexBinding=randomUUID(), museBinding=randomUUID();
    const operation1=randomUUID(), operation2=randomUUID(), request1=randomUUID(), request2=randomUUID();
    const museMandate1=randomUUID(), museMandate2=randomUUID(), codexMandate1=randomUUID(), codexMandate2=randomUUID();
    const contribution1=randomUUID(), contribution2=randomUUID();
    const codexToken1=randomBytes(32).toString('hex'), codexToken2=randomBytes(32).toString('hex');
    const museToken1=randomBytes(32).toString('hex'), museToken2=randomBytes(32).toString('hex');
    await client.query('insert into public.sujeitos_publicadores values ($1)',[owner]);
    await client.query('insert into public.contas_acesso values ($1,$1)',[owner]);
    await client.query('insert into public.projetos values ($2,$1)',[owner,project]);
    await client.query("insert into public.comunidades_privadas(id,titular_id,nome) values ($1,$1,'DigItap teste')",[owner]);
    await client.query("insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome) values ($3,$1,$1,$2,'Desenvolvimento')",[owner,project,group]);
    await client.query(`insert into public.vinculos_clientes_coop(id,agente,emissor,sujeito_externo) values
      ($1,'Codex','fixture','codex-v2'),($2,'Muse/TxAI','fixture','muse-v2')`,[codexBinding,museBinding]);
    await client.query(`insert into public.comentarios_grupo_privado(grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
      values ($1,$2,$2,'Titular',$3,'comentario','Solicitação de cooperação 1'),
             ($1,$2,$2,'Titular',$4,'comentario','Solicitação de cooperação 2')`,
      [group,owner,operation1,operation2]);
    const {rows:humanRequests}=await client.query<{id:string;pedido_id:string}>(
      `select id,pedido_id from public.comentarios_grupo_privado where grupo_id=$1 and pedido_id=any($2::uuid[])`,
      [group,[operation1,operation2]]);
    const sourceByOperation=new Map(humanRequests.map(row=>[row.pedido_id,row.id]));
    const human1={id:sourceByOperation.get(operation1)!},human2={id:sourceByOperation.get(operation2)!};
    const startsAt=new Date(Date.now()-1000).toISOString();
    const expiresAt=new Date(Date.now()+60_000).toISOString();
    const window={ownerId:owner,projectId:project,groupId:group,codexBindingId:codexBinding,museBindingId:museBinding,
      startsAt,expiresAt,museFirst:true,slots:[
        {requestOperationId:operation1,codexMandateId:codexMandate1,codexDigest:digest(codexToken1),codexContributionId:contribution1,
          museMandateId:museMandate1,museDigest:digest(museToken1),museContributionId:randomUUID()},
        {requestOperationId:operation2,codexMandateId:codexMandate2,codexDigest:digest(codexToken2),codexContributionId:contribution2,
          museMandateId:museMandate2,museDigest:digest(museToken2),museContributionId:randomUUID()},
      ]};

    await transaction(client,sql=>admitCooperation(sql,window,sourceByOperation.get(operation1)!,operation1,[]));
    await transaction(client,sql=>admitCooperation(sql,window,sourceByOperation.get(operation1)!,operation1,[]));
    expect((await client.query('select count(*)::int n from public.mandatos_codex_grupo where id=$1',[museMandate1])).rows[0].n).toBe(1);

    const concurrent=await Promise.all([client,other].map(db=>transaction(db,sql=>
      admitCooperation(sql,window,sourceByOperation.get(operation2)!,operation2,[]))));
    expect(concurrent).toHaveLength(2);
    expect((await client.query('select count(*)::int n from public.mandatos_codex_grupo where id=$1',[museMandate2])).rows[0].n).toBe(1);
    await expect(transaction(client,sql=>admitCooperation(sql,window,sourceByOperation.get(operation1)!,operation2,[])))
      .rejects.toMatchObject({status:409});

    const {rows:[duplicateDigest]}=await client.query(`
      select m.id from public.mandatos_codex_grupo m where m.credencial_sha256=$1`,[digest(museToken1)]);
    expect(duplicateDigest.id).toBe(museMandate1);
    await expect(client.query(`insert into public.mandatos_codex_grupo
      (id,grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
      values ($1,$2,$3,$4,clock_timestamp()+interval '1 minute','Muse/TxAI','solicitar',$5)`,
      [randomUUID(),group,human2.id,digest(museToken1),museBinding])).rejects.toMatchObject({code:'23505'});
    const {rows:[codexMandate]}=await client.query<{id:string}>(`
      insert into public.mandatos_codex_grupo
        (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
      values ($1,$2,$3,clock_timestamp()+interval '1 minute','Codex','responder',$4) returning id`,
      [group,human1.id,digest(codexToken1),codexBinding]);
    await client.query(`insert into public.comentarios_grupo_privado
      (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit)
      values ($1,$2,'Codex',$2,'comentario','Resposta única',$3)`,[group,codexMandate.id,'a'.repeat(40)]);
    await expect(client.query(`insert into public.comentarios_grupo_privado
      (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit)
      values ($1,$2,'Codex',$2,'comentario','Duplicata',$3)`,[group,codexMandate.id,'b'.repeat(40)])).rejects.toMatchObject({code:'23505'});

    const historicMuseMandate=randomUUID();
    await client.query(`insert into public.mandatos_codex_grupo
      (id,grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
      values ($1,$2,$3,$4,clock_timestamp()+interval '1 hour','Muse/TxAI','solicitar',$5)`,
      [historicMuseMandate,group,human1.id,digest(randomBytes(32).toString('hex')),museBinding]);
    await client.query('update public.mandatos_codex_grupo set revogado_em=clock_timestamp() where id=$1',[historicMuseMandate]);
    await client.query('update public.vinculos_clientes_coop set revogado_em=clock_timestamp() where id=$1',[museBinding]);
    const operation3=randomUUID(), museMandate3=randomUUID(), codexMandate3=randomUUID(), codexContribution3=randomUUID();
    const museToken3=randomBytes(32).toString('hex');
    const {rows:[human3]}=await client.query<{id:string}>(`
      insert into public.comentarios_grupo_privado
        (grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
      values ($1,$2,$2,'Titular',$3,'comentario','Readmissão Muse explicitamente solicitada') returning id`,
      [group,owner,operation3]);
    const regrantWindow={...window,expiresAt:new Date(Date.now()+45_000).toISOString(),slots:[
      {requestOperationId:operation3,codexMandateId:codexMandate3,codexDigest:digest(randomBytes(32).toString('hex')),
        codexContributionId:codexContribution3,museMandateId:museMandate3,museDigest:digest(museToken3),museContributionId:randomUUID()},
      {requestOperationId:randomUUID(),codexMandateId:randomUUID(),codexDigest:digest(randomBytes(32).toString('hex')),
        codexContributionId:randomUUID(),museMandateId:randomUUID(),museDigest:digest(randomBytes(32).toString('hex')),museContributionId:randomUUID()},
    ]};
    await expect(transaction(client,sql=>admitCooperation(sql,regrantWindow,human3.id,operation3,[])))
      .rejects.toMatchObject({status:422});
    const review={codexMandateId:codexMandate3,groupId:group,requestOperationId:operation3,
      codexContributionId:codexContribution3,museBindingId:museBinding,museMandateId:museMandate3,
      credentialDigest:digest(museToken3),expiresAt:new Date(Date.now()+12_000).toISOString(),museRegrant:true as const};
    await transaction(client,sql=>admitCooperation(sql,regrantWindow,human3.id,operation3,[review]));
    const {rows:[regrant]}=await client.query<{expira_em:Date;reemissao_muse:boolean}>(
      'select expira_em, reemissao_muse from public.mandatos_codex_grupo where id=$1',[museMandate3]);
    expect(regrant.reemissao_muse).toBe(true);
    expect(regrant.expira_em.getTime()).toBeLessThanOrEqual(Date.parse(review.expiresAt));

    const expOwner=randomUUID(), expProject=randomUUID(), expGroup=randomUUID(), expBinding=randomUUID();
    const expOperation=randomUUID(), expSource=randomUUID(), expMandate=randomUUID(), expContribution=randomUUID();
    const expToken=randomBytes(32).toString('hex');
    await client.query('insert into public.sujeitos_publicadores values ($1)',[expOwner]);
    await client.query('insert into public.contas_acesso values ($1,$1)',[expOwner]);
    await client.query('insert into public.projetos values ($2,$1)',[expOwner,expProject]);
    await client.query("insert into public.comunidades_privadas(id,titular_id,nome) values ($1,$1,'Expiração focal')",[expOwner]);
    await client.query("insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome) values ($3,$1,$1,$2,'Expiração')",[expOwner,expProject,expGroup]);
    await client.query("insert into public.vinculos_clientes_coop(id,agente,emissor,sujeito_externo) values ($1,'Muse/TxAI','fixture','muse-exp')",[expBinding]);
    await client.query(`insert into public.comentarios_grupo_privado(id,grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
      values ($1,$2,$3,$3,'Titular',$4,'comentario','Expiração entre validação e INSERT')`,[expSource,expGroup,expOwner,expOperation]);
    await client.query(`insert into public.mandatos_codex_grupo(id,grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,lido_em)
      values ($1,$2,$3,$4,clock_timestamp()+interval '900 milliseconds','Muse/TxAI','solicitar',$5,clock_timestamp())`,
      [expMandate,expGroup,expSource,digest(expToken),expBinding]);
    const expWindow={ownerId:expOwner,projectId:expProject,groupId:expGroup,codexBindingId:codexBinding,museBindingId:expBinding,
      startsAt:new Date(Date.now()-1000).toISOString(),expiresAt:new Date(Date.now()+10_000).toISOString(),museFirst:true,
      slots:[{requestOperationId:expOperation,codexMandateId:randomUUID(),codexDigest:digest(randomBytes(32).toString('hex')),
        codexContributionId:expContribution,museMandateId:expMandate,museDigest:digest(expToken),museContributionId:randomUUID()},
      {requestOperationId:randomUUID(),codexMandateId:randomUUID(),codexDigest:digest(randomBytes(32).toString('hex')),
        codexContributionId:randomUUID(),museMandateId:randomUUID(),museDigest:digest(randomBytes(32).toString('hex')),museContributionId:randomUUID()}]};
    vi.stubEnv('NODE_ENV','development');
    for(const [name,value] of Object.entries({DIGITAP_AGENT_COOP_PILOT:'enabled',DIGITAP_CODEX_GROUP_PILOT:'enabled',
      DIGITAP_PRIVATE_COMMUNITY:'enabled',DIGITAP_BETA_PROJECT_DISCUSSION:'enabled',DIGITAP_BETA_PERIMETER:'closed',
      DIGITAP_ACCESS_MODE:'invite-only',DIGITAP_COOP_ADMISSION_WINDOW:JSON.stringify(expWindow)})) vi.stubEnv(name,value);
    const expiring=createCodexGroupOperation(async work=>transaction(client,async sql=>work({query:async(text:string,values?:any[])=>{
      const result=await sql.query(text,values);
      if(text.includes('where mandato_codex_id=$1')) await delay(1200);
      return result;
    }} as unknown as Sql)),{cooperation:true,requireClientBinding:true});
    await expect(expiring('Bearer '+expToken,{action:'contribute',request:{id:expSource,version:1},
      text:'Deve parar ao expirar antes da escrita.',commit:'c'.repeat(40)})).rejects.toMatchObject({status:404});
    expect((await client.query('select count(*)::int n from public.comentarios_grupo_privado where mandato_codex_id=$1',[expMandate])).rows[0].n).toBe(0);
  } finally {
    await other.end();
    await client.end();
  }
});
