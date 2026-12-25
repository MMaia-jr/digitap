import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { createServer } from 'node:http';
import { dirname,join } from 'node:path';
import { createCooperationMcp } from '../../src/lib/discussions/coop-mcp.server';
import { runLocalCodex } from '../../operations/private-community/run-local-codex.mjs';
import { createHash } from 'node:crypto';
import { Client } from 'pg';
import { expect, it, vi } from 'vitest';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

vi.mock('server-only', () => ({}));

const socket = process.env.DIGITAP_CODEX_FIXTURE_SOCKET;
const fixtureSQL = (file: string) => readFileSync(new URL('../../operations/private-community/' + file, import.meta.url), 'utf8');

async function withNativeCodex(dir:string, endpoint:string, token:string, work:(rpc:(method:string, params:object)=>Promise<Record<string,unknown>>)=>Promise<void>) {
  const home=join(dir,'codex-home'); mkdirSync(home,{mode:0o700});
  const config='mcp_servers={digitap={url='+JSON.stringify(endpoint)+',bearer_token_env_var="COOP_FIXTURE_BEARER",startup_timeout_sec=8,tool_timeout_sec=8}}';
  const child=spawn('/usr/local/bin/codex',['app-server','--listen','stdio://','-c',config],
    {cwd:dir,env:{NODE_ENV:'test',PATH:'/usr/local/bin:/usr/bin:/bin',HOME:home,CODEX_HOME:home,COOP_FIXTURE_BEARER:token},stdio:['pipe','pipe','ignore']});
  const lines=createInterface({input:child.stdout});
  let next=0;
  function rpc(method:string,params:object):Promise<Record<string,unknown>> {
    const id=++next;
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{lines.off('line',read);reject(Error('NATIVE_MCP_TIMEOUT '+method));},10000);
      function read(line:string) {
        const message=JSON.parse(line);
        if(message.id!==id)return;
        clearTimeout(timer);lines.off('line',read);
        if(message.error)reject(Error('NATIVE_MCP_RPC '+method+' '+message.error.code));
        else resolve(message.result);
      }
      lines.on('line',read);
      child.stdin.write(JSON.stringify({id,method,params})+'\n');
    });
  }
  try {
    await rpc('initialize',{clientInfo:{name:'digitap-coop-fixture',version:'1'},capabilities:{experimentalApi:true}});
    child.stdin.write(JSON.stringify({method:'initialized',params:{}})+'\n');
    await work(rpc);
  } finally {
    const exited=new Promise<void>(resolve=>child.once('close',()=>resolve()));
    lines.close();child.stdin.end();
    if(child.exitCode===null){child.kill();await exited;}
  }
}

it.runIf(Boolean(socket))('opera pelo Connect privado, com runner vinculado e revisão isolada', async () => {
  if (!socket || !/^\/private\/var\/folders\/[\w/]+\/T\/digitap-codex\.[a-zA-Z0-9]+\/socket$/.test(socket)) {
    throw new Error('Use exclusivamente o socket descartável do ensaio Codex.');
  }
  const client = new Client({ host: socket, port: 5432, user: 'postgres', database: 'digitap_codex_fixture' });
  await client.connect();
  let server: ReturnType<typeof createServer> | undefined;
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
    const {rows:[codex,gpt,muse]}=await client.query<{id:string}>(`
      insert into public.vinculos_clientes_coop(agente,emissor,sujeito_externo)
      values ('Codex','fixture-codex','local'),('GPT','fixture-gpt','local'),('Muse/TxAI','fixture-muse','local') returning id`);
    const {rows:[mandate]}=await client.query<{id:string}>(`
      insert into public.mandatos_codex_grupo(grupo_id,solicitacao_id,credencial_sha256,expira_em,vinculo_cliente)
      values ($1,$2,$3,clock_timestamp()+interval '1 hour',$4) returning id`,[group,request.id,digest,codex.id]);
    await client.query(`
      insert into public.mandatos_codex_grupo(grupo_id,solicitacao_id,credencial_sha256,expira_em)
      values ($1,$2,$3,clock_timestamp()+interval '1 hour')`,
      [group,request.id,createHash('sha256').update('d'.repeat(64)).digest('hex')]);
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
    }, { cooperation: true, requireClientBinding: true });
    server=createServer(async(incoming,outgoing)=>{
      try{
        const chunks=[];
        for await(const chunk of incoming)chunks.push(chunk);
        const result=await handler(new Request(origin+incoming.url,{method:'POST',
          headers:incoming.headers as Record<string,string>,body:Buffer.concat(chunks)}));
        outgoing.writeHead(result.status,Object.fromEntries(result.headers));
        outgoing.end(await result.text());
      }catch{outgoing.writeHead(500).end();}
    });
    await new Promise<void>(resolve=>server!.listen(0,'127.0.0.1',resolve));
    const address=server.address();
    if(!address||typeof address==='string')throw Error('FIXTURE_ADDRESS');
    const origin='http://127.0.0.1:'+address.port;
    const endpoint=origin+'/api/beta/codex';
    const handler=createCooperationMcp({origin,operate,authorize: credential=>operate(credential,null,'authorize')});
    const call=(token:string,name:string,args:object={})=>fetch(endpoint,{
      method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json',accept:'application/json, text/event-stream'},
      body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}}),
    });
    const decode=async(r:Response)=>{
      const text=await r.text();
      const body=r.headers.get('content-type')?.includes('text/event-stream')
        ? text.split('\n').find(s=>s.startsWith('data: '))?.slice(6):text;
      return JSON.parse(JSON.parse(body??'').result.content[0].text);
    };
    expect((await call('d'.repeat(64),'read_team_task')).status).toBe(401);
    const dir=join(dirname(socket),'private-runner');mkdirSync(dir,{mode:0o700});
    const config={scope:'private-connect-local',endpoint,approvedOrigin:origin,token:'a'.repeat(64),
      commit:'c'.repeat(40),mandateId:mandate.id,projectId:group,groupId:group,requestId:secondGroup};
    const path=join(dir,'connect.json');
    writeFileSync(path,JSON.stringify(config),{mode:0o600});
    const infer=vi.fn(async()=> 'Proposta sintética produzida no runner de prova.');
    await expect(runLocalCodex(dir,infer)).rejects.toThrow('PRIVATE_REQUEST_MISMATCH');
    expect(infer).not.toHaveBeenCalled();
    writeFileSync(path,JSON.stringify({...config,requestId:request.id}),{mode:0o600});
    const response=await runLocalCodex(dir,infer);
    expect(response).toMatchObject({repeated:false});
    expect(infer).toHaveBeenCalledExactlyOnceWith({id:request.id,text:'Melhorar o contexto.',version:1},dir,true);
    await withNativeCodex(dir,endpoint,'a'.repeat(64),async rpc=>{
      const session=await rpc('thread/start',{cwd:dir,ephemeral:true,approvalPolicy:'never',sandbox:'read-only'}) as {thread:{id:string}};
      const threadId=session.thread.id, serverName='digitap';
      const result=await rpc('mcpServerStatus/list',{threadId,serverName});
      expect(JSON.stringify(result)).toContain('contribute_to_team_task');
      const read=await rpc('mcpServer/tool/call',{threadId,server:serverName,tool:'read_team_task',arguments:{}});
      expect(JSON.stringify(read)).toContain(request.id);
      const retry=await rpc('mcpServer/tool/call',{threadId,server:serverName,tool:'contribute_to_team_task',arguments:{
        request:{id:request.id,version:1},text:'Proposta sintética produzida no runner de prova.',commit:'c'.repeat(40),
      }}) as {content:{text:string}[];isError?:boolean};
      expect(retry.isError).not.toBe(true);
      expect(JSON.parse(retry.content[0].text)).toEqual({entryId:response.entryId,repeated:true});
    });
    for(const [agent,link,token] of [['GPT',gpt.id,'b'],['Muse/TxAI',muse.id,'e']]){
      await client.query(`
        insert into public.mandatos_codex_grupo(grupo_id,solicitacao_id,credencial_sha256,expira_em,agente,finalidade,vinculo_cliente)
        values ($1,$2,$3,clock_timestamp()+interval '1 hour',$4,'revisar',$5)`,
        [group,response.entryId,createHash('sha256').update(token.repeat(64)).digest('hex'),agent,link]);
    }
    const gptToken='b'.repeat(64), museToken='e'.repeat(64);
    expect(await decode(await call(gptToken,'read_team_task'))).toMatchObject({agent:'GPT',request:{id:response.entryId}});
    const args={request:{id:response.entryId,version:1},text:'Revisão via MCP privado.',commit:'d'.repeat(40)};
    const review=await decode(await call(gptToken,'contribute_to_team_task',args));
    expect(await decode(await call(gptToken,'contribute_to_team_task',args))).toEqual({...review,repeated:true});
    await client.query('update public.vinculos_clientes_coop set revogado_em=clock_timestamp() where id=$1',[gpt.id]);
    expect((await call(gptToken,'read_team_task')).status).toBe(401);
    expect(await decode(await call(museToken,'read_team_task'))).toMatchObject({agent:'Muse/TxAI',request:{id:response.entryId}});
    const { rows: [stored] }=await client.query('select autor_nome from public.comentarios_grupo_privado where id=$1',[review.entryId]);
    expect(stored.autor_nome).toBe('GPT');
  } finally {
    if(server)await new Promise<void>(resolve=>server!.close(()=>resolve()));
    await client.end();
  }
}, 45_000);
