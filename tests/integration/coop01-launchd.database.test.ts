import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname,join } from 'node:path';
import { createHash } from 'node:crypto';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

vi.mock('server-only', () => ({}));

const socket = process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixtureSQL = (file: string) => readFileSync(new URL('../../operations/private-community/' + file, import.meta.url), 'utf8');

it.runIf(Boolean(socket)&&process.env.DIGITAP_COOP_NATIVE_PROBE==='1')('aciona o Codex pelo launchd após solicitação persistida e retoma um recibo perdido', async () => {
  if (!socket || !/^\/private\/var\/folders\/[\w/]+\/T\/digitap-codex\.[a-zA-Z0-9]+\/socket$/.test(socket)) {
    throw new Error('Use exclusivamente o socket descartável do ensaio Codex.');
  }
  const evidenceDir=join(dirname(socket),'executor');
  mkdirSync(evidenceDir,{mode:0o700});
  const client = new Client({ host: socket, port: 5432, user: 'postgres', database: 'digitap_codex_fixture' });
  await client.connect();
  const domain='gui/'+process.getuid!();
  const label='org.digitap.coop01.fixture.'+process.pid;
  let bootstrapped=false;
  let server:ReturnType<typeof createServer>|undefined;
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
    const token = 'a'.repeat(64);
    const digest = createHash('sha256').update(token).digest('hex');
    await client.query(`
      insert into public.sujeitos_publicadores values ('${owner}');
      insert into public.contas_acesso values ('${owner}');
      insert into public.projetos values ('${group}','${owner}');
      insert into public.comunidades_privadas(id,titular_id,nome) values ('${owner}','${owner}','DigItap');
      insert into public.grupos_privados(id,comunidade_id,titular_id,projeto_id,nome) values
        ('${group}','${owner}','${owner}','${group}','Desenvolvimento');
    `);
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
    let contributions=0;
    let reads=0;
    server=createServer(async (incoming,outgoing)=>{
      try{
        let body='';
        for await(const chunk of incoming)body+=chunk;
        const input=JSON.parse(body);
        if(input.action==='read')reads++;
        const output=await operate(incoming.headers.authorization??null,input);
        if(input.action==='contribute'&&++contributions===1){
          outgoing.destroy();
          return;
        }
        outgoing.setHeader('Content-Type','application/json');
        outgoing.end(JSON.stringify(output));
      }catch(error){
        outgoing.writeHead((error as {status?:number}).status??500).end();
      }
    });
    await new Promise<void>(resolve=>server!.listen(0,'127.0.0.1',resolve));
    const address=server.address();
    if(!address||typeof address==='string')throw Error('FIXTURE_ADDRESS');
    const runner=fileURLToPath(new URL('../../operations/private-community/run-local-codex.mjs',import.meta.url));
    const plist=join(evidenceDir,'job.plist');
    const node=process.execPath;
    writeFileSync(plist,`<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict><key>Label</key><string>${label}</string>
<key>ProgramArguments</key><array><string>${node}</string><string>${runner}</string><string>${evidenceDir}</string></array>
<key>StartInterval</key><integer>4</integer><key>RunAtLoad</key><false/>
<key>StandardOutPath</key><string>${evidenceDir}/job.log</string>
<key>StandardErrorPath</key><string>${evidenceDir}/job-errors.log</string></dict></plist>`,{mode:0o600});
    execFileSync('/bin/launchctl',['bootstrap',domain,plist]);
    bootstrapped=true;
    const challenge='CONTEXTO-'+crypto.randomUUID().slice(0,8);
    const {rows:[request]}=await client.query<{id:string}>(`
      insert into public.comentarios_grupo_privado(grupo_id,autor_conta_id,autor_sujeito_id,autor_nome,pedido_id,tipo,texto)
      values ($1,$2,$2,'Titular',gen_random_uuid(),'comentario',$3) returning id`,
      [group,owner,'Responda somente com o identificador sintético '+challenge]);
    const {rows:[mandate]}=await client.query<{id:string}>(`
      insert into public.mandatos_codex_grupo(grupo_id,solicitacao_id,credencial_sha256,expira_em)
      values ($1,$2,$3,clock_timestamp()+interval '5 minutes') returning id`,[group,request.id,digest]);
    writeFileSync(join(evidenceDir,'fixture.json'),JSON.stringify({scope:'synthetic-loopback-only',
      endpoint:'http://127.0.0.1:'+address.port+'/api/beta/codex',mandateId:mandate.id,token,commit:'c'.repeat(40)}),{mode:0o600});
    const receipt=join(evidenceDir,'receipt.json');
    for(let count=0;count<54&&!existsSync(receipt);count++)await new Promise(resolve=>setTimeout(resolve,1000));
    if(!existsSync(receipt))throw Error('LAUNCHD_RECEIPT_UNAVAILABLE '+readFileSync(join(evidenceDir,'job-errors.log'),'utf8').slice(-400));
    const recovered=JSON.parse(readFileSync(receipt,'utf8'));
    const claim=JSON.parse(readFileSync(join(evidenceDir,'claimed.json'),'utf8'));
    expect(claim.launchedBy).toBe(1);
    expect(recovered.repeated).toBe(true);
    expect(contributions).toBe(2);
    expect(reads).toBe(2);
    const {rows}=await client.query(`
      select id,autor_nome as author,texto as answer,autor_conta_id is null as independent
      from public.comentarios_grupo_privado where mandato_codex_id=$1`,[mandate.id]);
    expect(rows).toEqual([{id:recovered.entryId,author:'Codex',answer:challenge,independent:true}]);
    await client.query('update public.mandatos_codex_grupo set revogado_em=clock_timestamp() where id=$1',[mandate.id]);
    await expect(operate('Bearer '+token,{action:'read'})).rejects.toMatchObject({status:404});
  } finally {
    if(bootstrapped)execFileSync('/bin/launchctl',['bootout',domain+'/'+label]);
    if(server)await new Promise<void>(resolve=>server!.close(()=>resolve()));
    await client.end();
  }
}, 65000);
