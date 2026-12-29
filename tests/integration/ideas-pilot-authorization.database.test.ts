import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Sql } from '../../src/lib/database.server';
import { queryPersonState } from '../../src/lib/auth/person-access.server';
import { createIdeasService } from '../../src/lib/ideas/service.server';
import { createActivityService } from '../../src/lib/activities/service.server';
import { POST as confirmActivity } from '../../src/app/api/atividades/[id]/confirmacoes/route';

vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({
  withTransaction: (operation: (db: Sql) => Promise<unknown>) => transaction(writer, async sql => {
    const result=await operation(sql);
    if(afterConfirmation)await afterConfirmation();
    return result;
  }),
}));
vi.mock('../../src/lib/supabase/server', () => ({
  userClient: async () => ({ auth: { getUser: async () => ({ data: { user: verified(actor) } }) } }),
}));

let actor: string;
let afterConfirmation: (()=>Promise<void>) | undefined;
const verified = (id: string) => ({ id, email_confirmed_at: 'synthetic' });

const endpoint = process.env.DIGITAP_IDEAS_PILOT_TEST_SQL;
function localEndpoint() {
  const parsed = new URL(endpoint!);
    if (parsed.protocol !== 'postgresql:' || parsed.hostname !== '127.0.0.1' ||
        Number(parsed.port) < 1024 || !/^\/digitap_ideas_pilot_[a-f0-9]{8}$/.test(parsed.pathname) ||
        parsed.search || parsed.hash) throw new Error('Destino descartável fora do escopo.');
  return parsed;
}
const fixture = {
  estado: 'revisao_humana_pendente' as const,
  verificacao: 'nao_verificada' as const,
  dados: { sujeitos: [], projetos: [], atividades: [], capacidades: [], relacoes: [], fontes: [], informacoes_nao_verificadas: [] },
};

let observer: Client;
let writer: Client;
let administrator: Client;
const clients: Client[] = [];
async function transaction<T>(client: Client, operation: (connection: Sql) => Promise<T>) {
  await start(client);
  try {
    const result = await operation(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback');
    throw error;
  }
}

function service(client: Client) {
  return createIdeasService(operation => transaction(client, operation));
}

async function start(client: Client) {
  await client.query('begin');
  await client.query("set local statement_timeout = '4s'");
}

async function assertBlocked(waiting: Client, blocker: Client) {
  const waiter = pids.get(waiting), holder = pids.get(blocker);
  for (let attempt = 0; attempt < 90; attempt++) {
    const { rows: [state] } = await observer.query(
      'select $1::int=any(pg_blocking_pids($2::int)) as blocked', [holder, waiter],
    );
    if (state.blocked) return;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  throw new Error('PostgreSQL não observou a espera pela sessão esperada.');
}

const pids = new Map<Client, number>();

async function person() {
  const id = randomUUID();
  await observer.query('insert into auth.users(id,email) values($1,$2)', [id, id+'@example.invalid']);
  await observer.query("select public.criar_pf_com_sujeito($1,'Participante sintético da Beta')", [id]);
  return id;
}

function block(client: Client, id: string) {
  return client.query("update public.contas_acesso set situacao='bloqueada' where auth_user_id=$1", [id]);
}

async function seed(owner: string) {
  return service(writer).create(owner, {
    title: 'Ideia sintética inicial',
    originalText: 'Ensaio sintético de colaboração privada.',
    originalInterpretation: fixture,
    revisedInterpretation: fixture,
  });
}

function revision() {
  return { expectedVersion: 1, title: 'Edição sintética', revisedText: 'Ensaio revisto.', revisedInterpretation: null };
}

async function snapshot(owner: string, idea: string) {
  const { rows: [result] } = await observer.query(`select
    (select jsonb_agg(to_jsonb(i) order by i.id) from public.ideias_privadas i where owner_id=$1) as ideias,
    (select jsonb_agg(to_jsonb(d) order by d.versao_ideia,d.chave) from public.ideia_decisoes_revisoes d where ideia_id=$2) as decisoes,
    (select jsonb_agg(to_jsonb(e) order by e.id) from public.eventos_editoriais e join public.contas_acesso c on c.id=e.executada_por_conta_id where c.auth_user_id=$1) as eventos`, [owner, idea]);
  return result;
}

describe.skipIf(!endpoint)('autorização da Beta fechada em PostgreSQL descartável com BYPASSRLS', () => {
  beforeAll(async () => {
    const parsed = localEndpoint();
    for (let i = 0; i < 3; i++) {
      const client = new Client({ connectionString: endpoint, connectionTimeoutMillis: 2000 });
      clients.push(client);
      await client.connect();
      const { rows: [identity] } = await client.query(`select pg_backend_pid() as pid,
        current_database() as db, rolbypassrls and not rolsuper as bypass from pg_roles where rolname=current_user`);
      expect(identity).toMatchObject({ db: parsed.pathname.slice(1), bypass: true });
      pids.set(client, identity.pid);
    }
    [observer, writer, administrator] = clients;
  });
  beforeEach(() => vi.stubEnv('DIGITAP_BETA_PERIMETER', 'closed'));
  afterEach(async () => {
    vi.unstubAllEnvs();
    await Promise.allSettled(clients.map(client => client.query('rollback')));
  });
  afterAll(async () => { await Promise.allSettled(clients.map(client => client.end())); });

  it('nega todas as operações de A após a revogação, conserva o objeto e mantém B ativo', async () => {
    const owner = await person(), other = await person();
    const idea = await seed(owner), otherIdea = await seed(other);
    const ideas = service(writer);
    await expect(ideas.get(owner, otherIdea.id)).rejects.toMatchObject({ status: 404 });
    await expect(ideas.get(other, idea.id)).rejects.toMatchObject({ status: 404 });
    expect((await queryPersonState(writer, owner)).kind).toBe('ready');
    const before = await snapshot(owner, idea.id);
    await start(administrator);
    expect((await block(administrator, owner)).rowCount).toBe(1);
    await administrator.query('commit');

    const calls = [
      () => seed(owner), () => ideas.list(owner), () => ideas.get(owner, idea.id),
      () => ideas.recover(owner, idea.id), () => ideas.update(owner, idea.id, revision()),
      () => ideas.decisionHistory(owner, idea.id), () => ideas.delete(owner, idea.id),
      () => ideas.confirmDecisions(owner, idea.id, { expectedVersion: 1, decisions: [
        { chave: 'formato', estado: 'DEFINIDO', descricao: 'Presencial.' },
        { chave: 'horario', estado: 'PROVISÓRIO', descricao: 'Sábado.' },
        { chave: 'local', estado: 'PENDENTE', descricao: 'Escolher local.' },
        { chave: 'cobranca', estado: 'EXCLUÍDO', descricao: 'Sem ingresso.' },
      ] }),
    ];
    for (const call of calls) await expect(call()).rejects.toMatchObject({ status: 403 });
    expect(await snapshot(owner, idea.id)).toEqual(before);
    await expect(ideas.get(other, otherIdea.id)).resolves.toMatchObject({ id: otherIdea.id });
  });

  it('aguarda a revogação do vínculo iniciada primeiro e recusa a edição sem efeitos', async () => {
    const owner = await person(), idea = await seed(owner);
    const state = await snapshot(owner, idea.id);
    await start(administrator);
    const revoked = await administrator.query(`update public.vinculos_publicadores v
      set situacao='revogado', revogada_em=clock_timestamp()
      from public.contas_acesso c where c.auth_user_id=$1 and v.conta_id=c.id and v.atual`, [owner]);
    expect(revoked.rowCount).toBe(1);

    const denial = service(writer).update(owner, idea.id, revision());
    void denial.catch(() => {});
    await assertBlocked(writer, administrator);
    await administrator.query('commit');
    await expect(denial).rejects.toMatchObject({ status: 403 });
    expect(await snapshot(owner, idea.id)).toEqual(state);
  });

  it('serializa a revogação atrás de uma edição já autorizada e recusa novas operações', async () => {
    const owner = await person(), idea = await seed(owner);
    await start(writer);
    // The outer test transaction stays open so the observer can verify the actual lock.
    const editing = createIdeasService(async operation => operation(writer as Sql));
    await expect(editing.update(owner, idea.id, revision())).resolves.toMatchObject({ version: 2 });
    await start(administrator);
    const revocation = block(administrator, owner);
    void revocation.catch(() => {});
    await assertBlocked(administrator, writer);
    await writer.query('commit');
    expect((await revocation).rowCount).toBe(1);
    await administrator.query('commit');
    await expect(service(writer).get(owner, idea.id)).rejects.toMatchObject({ status: 403 });
    expect((await snapshot(owner, idea.id)).ideias[0]).toMatchObject({ title: 'Edição sintética', version: 2 });
  });
});

async function publishedActivity(connection: Client) {
  const organizer = randomUUID(), editor = randomUUID();
  await connection.query('insert into auth.users(id,email) values($1,$2),($3,$4)',
    [organizer,organizer+'@example.invalid',editor,editor+'@example.invalid']);
  const {rows:[organization]}=await connection.query(
    "select public.criar_organizacao_com_sujeito($1,'Organização sintética',null) as id",[organizer]);
  await connection.query("update public.organizacoes set estado_validacao='validada' where id=$1",[organization.id]);
  await connection.query("insert into public.contas_acesso(auth_user_id,papel) values($1,'editor')",[editor]);

  const asActivityActor = (id:string) => createActivityService({
    verifyUser:async()=>verified(id), transaction:operation=>transaction(connection,operation),
  });
  const ownerService=asActivityActor(organizer), editorService=asActivityActor(editor);
  const activity=await ownerService.create({
    titulo:'Atividade sintética publicada',descricao:'Confirmação sintética sem participantes reais.',
    inicio_previsto:new Date(Date.now()+172800000).toISOString(),orientacao_acesso:'Local sintético.',referencia_oficial:null,
  });
  await ownerService.submit(activity.id,{versao_esperada:1,autoriza_publicacao:true});
  const approval=randomUUID();
  await connection.query(`insert into public.autorizacoes_publicacao
    (id,objeto_tipo,objeto_id,escopo_autorizado,papel_autorizante,comprovante_restrito,autorizada_em)
    values($1,'atividade',$2,$3,'Responsável sintético','Comprovante sintético',now()-interval '1 minute')`,
  [approval,activity.id,['divulgacao','atividade:versao:1']]);
  await editorService.review(activity.id,{acao:'iniciar',estado_esperado:'enviada',versao_esperada:1,pedido_id:randomUUID()});
  await editorService.review(activity.id,{acao:'aprovar',estado_esperado:'em_revisao',versao_esperada:1,pedido_id:randomUUID(),autorizacao_id:approval});
  await editorService.publish(activity.id,{versao_esperada:1,pedido_id:randomUUID()});
  return {activity,approval,organizationId:organization.id,editor};
}

describe.skipIf(!endpoint)('API Beta de confirmações com atividade publicada e PostgreSQL real', () => {
  it('persiste confirmação de B, recusa A bloqueado e conserva autoria', async () => {
    // Reuse the same isolated environment and roles through the qualified fixture connection.
    const target = localEndpoint();
    const connection = new Client({ connectionString: target.toString(), connectionTimeoutMillis: 2000 });
    writer = connection;
    observer = connection;
    await connection.connect();
    try {
      const {rows:[identity]} = await connection.query(
        'select current_database() as db,rolbypassrls and not rolsuper as bypass from pg_roles where rolname=current_user',
      );
      expect(identity).toEqual({db:target.pathname.slice(1),bypass:true});
      const a = await person(), b = await person();
      const {activity}=await publishedActivity(connection);

      vi.stubEnv('APP_ORIGIN','http://127.0.0.1:3215');
      vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
      const call = () => confirmActivity(new Request('http://127.0.0.1:3215/api/atividades/'+activity.id+'/confirmacoes',{
        method:'POST',headers:{origin:'http://127.0.0.1:3215','Content-Type':'application/json'},
        body:JSON.stringify({tipo:'apoio'}),
      }),{params:Promise.resolve({id:activity.id})});
      await block(connection,a);
      actor=a;
      expect((await call()).status).toBe(403);
      actor=b;
      const result=await call();
      expect(result.status).toBe(200);
      expect(result.headers.get('cache-control')).toContain('no-store');
      const {rows}=await connection.query(`select c.auth_user_id, f.tipo
        from public.confirmacoes f join public.contas_acesso c on c.id=f.criada_por_conta_id
        where f.atividade_id=$1`,[activity.id]);
      expect(rows).toEqual([{auth_user_id:b,tipo:'apoio'}]);
    } finally {
      vi.unstubAllEnvs();
      await connection.end();
    }
  });
});

describe.skipIf(!endpoint)('concorrência da publicação e confirmação Beta', () => {
  const sessions:Client[]=[];
  async function connect() {
    const client=new Client({connectionString:localEndpoint().toString(),connectionTimeoutMillis:2000});
    sessions.push(client);
    await client.connect();
    const {rows:[row]}=await client.query(
      'select pg_backend_pid() as pid,rolbypassrls and not rolsuper as bypass from pg_roles where rolname=current_user');
    expect(row.bypass).toBe(true);
    pids.set(client,row.pid);
    return client;
  }
  function deferred() {
    let resolve!:()=>void;
    const promise=new Promise<void>(done=>{resolve=done;});
    return {promise,resolve};
  }
  function call(id:string) {
    const origin='http://127.0.0.1:3215';
    return confirmActivity(new Request(origin+'/api/atividades/'+id+'/confirmacoes',{
      method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({tipo:'apoio'}),
    }),{params:Promise.resolve({id})});
  }
  async function count(id:string) {
    const {rows:[row]}=await observer.query('select count(*)::int as total from public.confirmacoes where atividade_id=$1',[id]);
    return row.total;
  }
  async function withdraw(client:Client, fixture:Awaited<ReturnType<typeof publishedActivity>>) {
    const service=createActivityService({verifyUser:async()=>verified(fixture.editor),transaction:operation=>operation(client)});
    return service.withdraw(fixture.activity.id,{pedido_id:randomUUID(),motivo:'Retirada sintética de homologação.',versao_esperada:1});
  }
  async function revoke(client:Client, fixture:Awaited<ReturnType<typeof publishedActivity>>) {
    const service=createActivityService({verifyUser:async()=>verified(fixture.editor),transaction:operation=>operation(client)});
    return service.revokeAuthorization(fixture.activity.id,{
      pedido_id:randomUUID(),motivo:'Revogação sintética de homologação.',autorizacao_id:fixture.approval,
    });
  }
  beforeAll(async()=>{[observer,writer,administrator]=await Promise.all([connect(),connect(),connect()]);});
  beforeEach(async()=>{
    vi.stubEnv('DIGITAP_BETA_PERIMETER','closed');
    vi.stubEnv('APP_ORIGIN','http://127.0.0.1:3215');
    actor=await person();
  });
  afterEach(async()=>{
    afterConfirmation=undefined;
    vi.unstubAllEnvs();
    await Promise.allSettled(sessions.map(client=>client.query('rollback')));
  });
  afterAll(async()=>{await Promise.allSettled(sessions.map(client=>client.end()));});

  it.each(['retirada', 'autorização', 'organização'] as const)('%s iniciada antes da confirmação vence e não produz efeito',async change=>{
    const f=await publishedActivity(observer);
    await start(administrator);
    if(change==='retirada')await withdraw(administrator,f);
    else if(change==='autorização'){
      // Isolates the publication-authorization row from the activity lock.
      await administrator.query("update public.autorizacoes_publicacao set situacao='revogada',revogada_em=clock_timestamp() where id=$1",[f.approval]);
    }else{
      await administrator.query("update public.organizacoes set estado_validacao='suspensa' where id=$1",[f.organizationId]);
    }
    const response=call(f.activity.id);
    try{await assertBlocked(writer,administrator);}
    finally{await administrator.query('commit');}
    expect((await response).status).toBe(404);
    expect(await count(f.activity.id)).toBe(0);
  });

  it.each(['retirada', 'revogação editorial', 'linha de autorização', 'organização'] as const)('confirmação iniciada antes de %s vence, e novas confirmações são recusadas',async change=>{
    const f=await publishedActivity(observer);
    const inserted=deferred(),commit=deferred();
    afterConfirmation=async()=>{inserted.resolve();await commit.promise;};
    const response=call(f.activity.id);
    let changed:Promise<unknown>|undefined;
    try{
      await Promise.race([inserted.promise,response.then(r=>{throw new Error('Resposta antes da barreira: '+r.status);})]);
      await start(administrator);
      changed=change==='retirada'?withdraw(administrator,f):change==='revogação editorial'?revoke(administrator,f):
        change==='linha de autorização'?administrator.query("update public.autorizacoes_publicacao set situacao='revogada',revogada_em=clock_timestamp() where id=$1",[f.approval]):
        administrator.query("update public.organizacoes set estado_validacao='suspensa' where id=$1",[f.organizationId]);
      void changed.catch(()=>{});
      await assertBlocked(administrator,writer);
    }finally{commit.resolve();}
    expect((await response).status).toBe(200);
    await changed;
    await administrator.query('commit');
    afterConfirmation=undefined;
    actor=await person();
    expect((await call(f.activity.id)).status).toBe(404);
    expect(await count(f.activity.id)).toBe(1);
  });
});
