import { readFileSync } from 'node:fs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { parseMemory } from '../../src/lib/memory/domain';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

vi.mock('server-only', () => ({}));

const socket = process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixtureSQL = (file: string) => readFileSync(new URL('../../operations/private-community/' + file, import.meta.url), 'utf8');

it.runIf(Boolean(socket))('recupera dois pares de memórias privadas com credenciais separadas e revogáveis', async () => {
  if (!socket || !/^\/private\/var\/folders\/[\w/]+\/T\/digitap-codex\.[a-zA-Z0-9]+\/socket$/.test(socket)) {
    throw new Error('Use exclusivamente o socket descartável do ensaio Codex.');
  }
  const client = new Client({ host: socket, port: 5432, user: 'postgres', database: 'digitap_codex_fixture' });
  await client.connect();
  const revoker = new Client({ host: socket, port: 5432, user: 'postgres', database: 'digitap_codex_fixture' });
  await revoker.connect();
  const {rows:[revokerBackend]}=await revoker.query<{pid:number}>('select pg_backend_pid() as pid');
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
    await client.query(fixtureSQL('schema-coop-memory-review.sql'));
    const owner = '11111111-1111-4111-8111-111111111111';
    const group = '22222222-2222-4222-8222-222222222222';
    const secondGroup = '33333333-3333-4333-8333-333333333333';
    const digest = (token: string) => createHash('sha256').update(token).digest('hex');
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
      values ($1,$2,$3,clock_timestamp() + interval '1 hour') returning id`, [group, request.id, digest('a'.repeat(64))]);
    const { rows: [response] } = await client.query<{ id: string }>(`
      insert into public.comentarios_grupo_privado
      (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit)
      values ($1,$2,'Codex',$2,'comentario','Resposta selecionada',$3) returning id`, [group,mandate.id,'c'.repeat(40)]);
    await client.query(`
      alter table public.sujeitos_publicadores add column nome_publico text not null default 'Titular sintético';
      alter table public.projetos add column titulo text not null default 'DigItap';
      alter table public.registros_memoria add column sujeito_id uuid, add column titulo text, add column texto text,
       add column natureza text, add column qualificacao text, add column inicio text, add column fim text,
       add column precisao text, add column fontes jsonb, add column limites text, add column conteudo_sha256 text,
       add column registrada_em timestamptz default clock_timestamp();
      create table public.contextos_memoria(registro_id uuid, versao int, sujeito_id uuid, projeto_id uuid);
    `);
    const {rows:[codex,muse]}=await client.query<{id:string}>(`
      insert into public.vinculos_clientes_coop(agente,emissor,sujeito_externo)
      values ('Codex','local','codex'),('Muse/TxAI','tailnet','muse') returning id`);
    const createGrant=async (agent:string,binding:string,source:string,token:string,memory=false,reissued=false)=>{
      const {rows:[grant]}=await client.query<{id:string}>(`
        insert into public.mandatos_codex_grupo
         (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente,somente_memoria,reemissao_muse)
        values ($1,$2,$3,clock_timestamp()+interval '15 minutes',$4,'revisar',$5,$6,$7)
        returning id`,[group,source,digest(token),agent,binding,memory,reissued]);
      return grant.id;
    };
    const saveContribution=async (mandateId:string,author:string)=>{
      const {rows:[reply]}=await client.query<{id:string}>(`
        insert into public.comentarios_grupo_privado(grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit)
        values ($1,$2,$3,$2,'comentario','Contribuição que permanece na conversa.',$4) returning id`,
        [group,mandateId,author,'4'.repeat(40)]);
      return reply.id;
    };
    const saveMemory=async (source:string,author:string)=>{
      const memoryId=randomUUID();
      const data=parseMemory({title:'Registro cooperativo',text:'Síntese privada de aprendizagem.',
        kind:'memoria',qualification:'Síntese revisada',start:null,end:null,precision:'Data do ensaio',
        sources:[{title:'Registro original',author,nature:'Conversa privada do grupo',date:null,
          url:'https://beta-homolog.digitap.com.br/dashboard/projetos/'+group+'/conversa?grupo='+group+'&registro='+source+'#registro-'+source,
          license:null,pages:null}],limits:'',public:false,projectIds:[group]});
      await client.query(`insert into public.registros_memoria(id,versao,publica,sujeito_id,titulo,texto,natureza,
        qualificacao,precisao,fontes,limites,conteudo_sha256)
        values($1,1,false,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [memoryId,owner,data.title,data.text,data.kind,data.qualification,data.precision,JSON.stringify(data.sources),
          data.limits,digest(JSON.stringify(data))]);
      await client.query('insert into public.contextos_memoria values ($1,1,$2,$3)',[memoryId,owner,group]);
      await client.query('insert into public.memorias_grupo_privado(memoria_id,grupo_id,registro_id) values ($1,$2,$3)',
        [memoryId,group,source]);
      return memoryId;
    };
    const pairs=[];
    const memoryIds:string[]=[];
    for (const index of [0,1]){
      let codexSource=response.id;
      if(index===1){
        const {rows:[m]}=await client.query<{id:string}>(`
          insert into public.mandatos_codex_grupo(grupo_id,solicitacao_id,credencial_sha256,expira_em)
          values($1,$2,$3,clock_timestamp()+interval '1 hour') returning id`,[group,request.id,digest('f'.repeat(64))]);
        codexSource=await saveContribution(m.id,'Codex');
      }
      const review=await saveContribution(await createGrant('Muse/TxAI',muse.id,codexSource,String(index).repeat(64)),'Muse/TxAI');
      pairs.push({codex:codexSource,muse:review});
      memoryIds.push(await saveMemory(codexSource,'Codex'),await saveMemory(review,'Muse/TxAI'));
    }
    const foreignPairs=[];
    for (const index of [0,1]){
      const {rows:[foreignRequest]}=await client.query<{id:string}>(`
        insert into public.comentarios_grupo_privado
          (grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
        values ($1,$2,$2,'Titular',$3,'comentario','Solicitação isolada em outro grupo') returning id`,
        [secondGroup,owner,randomUUID()]);
      const {rows:[foreignCodexMandate]}=await client.query<{id:string}>(`
        insert into public.mandatos_codex_grupo(grupo_id,solicitacao_id,credencial_sha256,expira_em)
        values ($1,$2,$3,clock_timestamp()+interval '1 hour') returning id`,
        [secondGroup,foreignRequest.id,digest(randomBytes(32).toString('hex'))]);
      const {rows:[foreignCodex]}=await client.query<{id:string}>(`
        insert into public.comentarios_grupo_privado
          (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit)
        values ($1,$2,'Codex',$2,'comentario','Resposta de outro grupo',$3) returning id`,
        [secondGroup,foreignCodexMandate.id,'5'.repeat(40)]);
      const {rows:[foreignMuseMandate]}=await client.query<{id:string}>(`
        insert into public.mandatos_codex_grupo
          (grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
        values ($1,$2,$3,clock_timestamp()+interval '1 hour','Muse/TxAI','revisar',$4) returning id`,
        [secondGroup,foreignCodex.id,digest(randomBytes(32).toString('hex')),muse.id]);
      const {rows:[foreignMuse]}=await client.query<{id:string}>(`
        insert into public.comentarios_grupo_privado
          (grupo_id,mandato_codex_id,autor_nome,pedido_id,tipo,texto,evidencia_commit)
        values ($1,$2,'Muse/TxAI',$2,'comentario','Revisão de outro grupo',$3) returning id`,
        [secondGroup,foreignMuseMandate.id,'6'.repeat(40)]);
      foreignPairs.push({codex:foreignCodex.id,muse:foreignMuse.id});
    }
    const {rows:[historicalMuseMandate]}=await client.query<{id:string}>(`
      select mandato_codex_id as id from public.comentarios_grupo_privado where id=$1`,[pairs[0].muse]);
    await client.query('update public.mandatos_codex_grupo set revogado_em=clock_timestamp() where id=$1',
      [historicalMuseMandate.id]);
    await client.query('update public.vinculos_clientes_coop set revogado_em=clock_timestamp() where id=$1',[muse.id]);
    const codexToken='2'.repeat(64),museToken='3'.repeat(64);
    const codexMemory=await createGrant('Codex',codex.id,pairs[0].muse,codexToken,true);
    const museMemory=await createGrant('Muse/TxAI',muse.id,pairs[0].codex,museToken,true,true);
    const transaction:Parameters<typeof createCodexGroupOperation>[0]=async run=>{
      await client.query('begin');
      try{
        const result=await run(client);
        await client.query('commit');
        return result;
      }catch(error){
        await client.query('rollback');
        throw error;
      }
    };
    const opt={cooperation:true,requireClientBinding:true,allowMuseRegrant:true};
    const normal=createCodexGroupOperation(transaction,opt);
    const read=createCodexGroupOperation(transaction,{...opt,memoryScope:{groupId:group,projectId:group,pairs}});
    await expect(normal('Bearer '+codexToken,{action:'read'})).rejects.toMatchObject({status:404});
    await expect(saveContribution(codexMemory,'Codex')).rejects.toMatchObject({code:'23514'});
    for(const [token,agent] of [[codexToken,'Codex'],[museToken,'Muse/TxAI']]){
      await expect(read('Bearer '+token,{action:'read'})).rejects.toMatchObject({status:404});
      const recovered=await read('Bearer '+token,{action:'recover-memory'});
      expect(recovered).toMatchObject({agent,records:pairs.map((pair,index)=>({
        request:{id:request.id},entries:[
          {id:memoryIds[index*2],source:{id:pair.codex,author:'Codex',replyTo:request.id}},
          {id:memoryIds[index*2+1],source:{id:pair.muse,author:'Muse/TxAI',replyTo:pair.codex}},
        ],
      }))});
    }
    const crossGroupRead=createCodexGroupOperation(transaction,{...opt,
      memoryScope:{groupId:group,projectId:group,pairs:foreignPairs}});
    await expect(crossGroupRead('Bearer '+codexToken,{action:'recover-memory'})).rejects.toMatchObject({status:404});
    const crossProjectRead=createCodexGroupOperation(transaction,{...opt,
      memoryScope:{groupId:group,projectId:secondGroup,pairs}});
    await expect(crossProjectRead('Bearer '+codexToken,{action:'recover-memory'})).rejects.toMatchObject({status:404});
    await client.query('update public.mandatos_codex_grupo set revogado_em=clock_timestamp() where id=$1',[museMemory]);
    await expect(read('Bearer '+museToken,{action:'recover-memory'})).rejects.toMatchObject({status:404});
    expect(await read('Bearer '+codexToken,{action:'recover-memory'})).toMatchObject({agent:'Codex'});

    let reached!:()=>void, release!:()=>void;
    const lockedOperationReached = new Promise<void>(resolve=>{reached=resolve;});
    const allowCommit = new Promise<void>(resolve=>{release=resolve;});
    const holdingTransaction:Parameters<typeof createCodexGroupOperation>[0]=async run=>{
      await client.query('begin');
      try {
        const result=await run(client);
        reached();
        await allowCommit;
        await client.query('commit');
        return result;
      }catch(error){
        await client.query('rollback');
        throw error;
      }
    };
    const lockProbe=createCodexGroupOperation(holdingTransaction,{...opt,
      memoryScope:{groupId:group,projectId:group,pairs}});
    const protectedRead=lockProbe('Bearer '+codexToken,{action:'recover-memory'});
    await lockedOperationReached;
    const revoke=revoker.query('update public.vinculos_clientes_coop set revogado_em=clock_timestamp() where id=$1',[codex.id]);
    let observedLock=false;
    for(let attempt=0;attempt<40;attempt++){
      const {rows:[activity]}=await client.query<{wait_event_type:string|null}>(
        'select wait_event_type from pg_stat_activity where pid=$1',[revokerBackend.pid]);
      if(activity?.wait_event_type==='Lock'){observedLock=true;break;}
      await delay(5);
    }
    expect(observedLock).toBe(true);
    release();
    await protectedRead;
    await revoke;
    expect((await revoker.query('select revogado_em is not null as revoked from public.vinculos_clientes_coop where id=$1',[codex.id])).rows[0].revoked).toBe(true);
  }finally{
    await revoker.end();
    await client.end();
  }
},15_000);
