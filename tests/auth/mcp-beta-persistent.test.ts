import {expect,it,vi} from 'vitest';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Pool} from 'pg';
import {createBetaGrantAuthority} from '../../src/lib/memory/mcp-beta-grants.server';
import {POST} from '../../src/app/api/mcp/g3/route';

vi.mock('server-only',()=>({}));
const audience='https://qualification.example/api/mcp/g3';

it('keeps the G3 route closed unless the exact Beta qualification deployment is enabled',async()=>{
 const host='digitap-qualification.vercel.app';
 const origin=`https://${host}`;
 const request=()=>new Request(origin+'/api/mcp/g3',{method:'POST',headers:{host}});
 try{
  vi.stubEnv('NODE_ENV','production');vi.stubEnv('VERCEL','1');vi.stubEnv('VERCEL_URL',host);
  vi.stubEnv('APP_ORIGIN','https://digitap-beta-fechado-20261116.vercel.app');
  vi.stubEnv('G3_QUALIFICATION_ORIGIN','');
  expect((await POST(request())).status).toBe(404);
  vi.stubEnv('G3_QUALIFICATION_ORIGIN','https://digitap-beta-fechado-20261116.vercel.app');
  expect((await POST(request())).status).toBe(404);
  vi.stubEnv('G3_QUALIFICATION_ORIGIN',origin);
  expect((await POST(request())).status).toBe(401);
  vi.stubEnv('APP_ORIGIN','https://digitap.com.br');
  expect((await POST(request())).status).toBe(404);
 }finally{vi.unstubAllEnvs();}
});

it('rejects credentials outside the dedicated G3 format before consulting PostgreSQL',async()=>{
 const transaction=vi.fn();
 const authority=createBetaGrantAuthority(audience,transaction);
 for(const token of ['w1_'+randomBytes(32).toString('base64url'),'sb_secret_fixture','header.payload.signature'])
  expect(await authority.verifyClient(token)).toBeNull();
 expect(transaction).not.toHaveBeenCalled();
});

const socket=process.env.DIGITAP_G3_TEST_SOCKET;
it.skipIf(!socket)('persists exact per-client G3 grants across new connections and enforces expiry, revocation and ACLs',async()=>{
 const connect=()=>new Pool({host:socket,port:59173,database:'g3_persistence_fixture',max:1});
 let pool=connect();
 try{
  await pool.query(await readFile(new URL('../../operations/dog-e02/g3-beta-read-grants.sql',import.meta.url),'utf8'));
  const holder=randomUUID(),account=randomUUID(),presence=randomUUID(),memory=randomUUID();
  await pool.query('insert into auth.users values ($1)',[holder]);
  await pool.query('insert into public.contas_acesso values ($1,$2)',[account,holder]);
  await pool.query('insert into public.registros_memoria values ($1,1,$2)',[memory,presence]);
  const clients=await Promise.all(['gpt','work','muse'].map(async name=>{
   const id=randomUUID(),client=randomUUID(),token='g3_'+randomBytes(32).toString('base64url');
   const digest=createHash('sha256').update(token).digest('hex');
   await pool.query(`insert into public.concessoes_leitura_memoria
    (id, titular_id, conta_id, sujeito_id, cliente_id, audiencia, memoria_id, versao, finalidade, credencial_sha256, expira_em)
    values ($1,$2,$3,$4,$5,$6,$7,1,$8,$9,clock_timestamp()+interval '5 minutes')`,[id,holder,account,presence,client,audience,memory,name,digest]);
   return {id,client,token};
  }));
  const authority=(resource=audience)=>createBetaGrantAuthority(resource,async operation=>operation(pool));
  const initial=await authority().verifyClient(clients[0].token);
  expect(initial).toMatchObject({holderUserId:holder,accountId:account,subjectId:presence,clientId:clients[0].client,grantId:clients[0].id,audience});
  if(!initial)throw Error('missing persistent principal');
  await pool.end();pool=connect();
  expect(await authority().verifyClient(clients[0].token)).toEqual(initial);
  expect(await authority().loadGrant(initial)).toMatchObject({selections:[{id:memory,version:1}],purpose:'gpt'});
  expect(await authority().loadGrant({...initial,clientId:clients[1].client})).toBeNull();
  expect(await authority('https://qualification.example/w1-resource').verifyClient(clients[0].token)).toBeNull();
  await expect(pool.query('update public.concessoes_leitura_memoria set versao=2 where id=$1',[clients[0].id])).rejects.toMatchObject({code:'23514'});
  await pool.query('update public.concessoes_leitura_memoria set revogada_em=clock_timestamp() where id=$1',[clients[0].id]);
  await expect(pool.query('update public.concessoes_leitura_memoria set revogada_em=null where id=$1',[clients[0].id])).rejects.toMatchObject({code:'23514'});
  expect(await authority().verifyClient(clients[0].token)).toBeNull();
  expect(await authority().loadGrant(initial)).toBeNull();
  expect(await authority().verifyClient(clients[1].token)).toMatchObject({clientId:clients[1].client});
  expect(await authority().verifyClient(clients[2].token)).toMatchObject({clientId:clients[2].client});
  const expired='g3_'+randomBytes(32).toString('base64url');
  await pool.query(`insert into public.concessoes_leitura_memoria
    (titular_id, conta_id, sujeito_id, cliente_id, audiencia, memoria_id, versao, finalidade, credencial_sha256, expira_em)
    values ($1,$2,$3,$4,$5,$6,1,'expired',$7,clock_timestamp()-interval '1 minute')`,
  [holder,account,presence,randomUUID(),audience,memory,createHash('sha256').update(expired).digest('hex')]);
  expect(await authority().verifyClient(expired)).toBeNull();
  const acl=await pool.query(`select role, has_table_privilege(role,'public.concessoes_leitura_memoria','SELECT, INSERT, UPDATE, DELETE') as allowed
     from unnest(array['anon','authenticated','service_role']) as roles(role)`);
  expect(acl.rows).toHaveLength(3);
  expect(acl.rows.every(row=>!row.allowed)).toBe(true);
 }finally{await pool.end();}
});
