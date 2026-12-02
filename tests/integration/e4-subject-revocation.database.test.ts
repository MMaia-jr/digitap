import {afterAll,beforeAll,beforeEach,expect,it,vi} from 'vitest';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Client} from 'pg';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
vi.mock('server-only',()=>({}));
const actor=vi.hoisted(()=>({id:'',interpret:vi.fn()}));
vi.mock('../../src/lib/supabase/server',()=>({userClient:async()=>({})}));
vi.mock('../../src/lib/supabase/admin.server',()=>({adminClient:()=>({})}));
vi.mock('../../src/lib/auth/gateway.server',()=>({createGateway:()=>({currentUser:async()=>({id:actor.id,email_confirmed_at:'synthetic'}),account:async()=>null})}));
vi.mock('../../src/lib/proposals/interpret.server',()=>({interpretProposal:actor.interpret}));
import {e4Service} from '../../src/lib/capabilities/service.server';
import {closeDatabasePool} from '../../src/lib/database.server';
import {POST} from '../../src/app/api/propostas/interpretar/route';
let db:Client,admin:SupabaseClient,sid='',account='',link='';
const observed:Record<string,unknown>[]=[];
const fixtures:{auth:string;sid:string;account:string}[]=[];
const marker='G5 SYNTHETIC PRIVATE CAPABILITY '+randomUUID();
function barrier(){let reached!:()=>void,release!:()=>void;const point=new Promise<void>(r=>{reached=r;}),resume=new Promise<void>(r=>{release=r;});return{point,release,async pause(){reached();await resume;}};}
beforeAll(async()=>{
 if(process.env.A_PRACA_ALLOW_FIXTURE_CLEANUP!=='1')throw Error('Explicit local fixture scope required');
 const cfg=JSON.parse(execFileSync('./node_modules/.bin/supabase',['status','--workdir',process.cwd(),'--output','json'],{encoding:'utf8',stdio:['ignore','pipe','pipe']}));
 if(cfg.API_URL!=='http://127.0.0.1:56151'||new URL(cfg.DB_URL).hostname!=='127.0.0.1'||new URL(cfg.DB_URL).port!=='56152'||new URL(cfg.DB_URL).pathname!=='/postgres')throw Error('Local-only guard failed');
 process.env.SUPABASE_DB_URL=cfg.DB_URL;
 db=new Client(cfg.DB_URL);await db.connect();admin=createClient(cfg.API_URL,cfg.SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
});
beforeEach(async()=>{
 const user=await admin.auth.admin.createUser({email:'g5-own-revocation-'+randomUUID()+'@example.invalid',password:randomUUID()+'aA1!',email_confirm:true});if(user.error)throw Error('Native local fixture failed');actor.id=user.data.user.id;
 const p=await admin.rpc('criar_pf_com_sujeito',{p_auth_user_id:actor.id,p_nome_publico:'G5 local subject revocation (synthetic)'});if(p.error)throw Error('Local onboarding failed');sid=p.data;
 account=(await db.query('select id from public.contas_acesso where auth_user_id=$1',[actor.id])).rows[0].id;
 fixtures.push({auth:actor.id,sid,account});
 link=(await db.query('select id from public.vinculos_publicadores where conta_id=$1 and sujeito_id=$2 and atual',[account,sid])).rows[0].id;
 await e4Service.createCapability({subjectId:sid,description:marker,category:'cultura',conditions:'Synthetic private record, no real participant'});
});
afterAll(async()=>{
 for(const f of fixtures){await db.query('begin');try{await db.query('delete from public.capacidades where sujeito_id=$1',[f.sid]);await db.query('delete from public.vinculos_publicadores where sujeito_id=$1 and conta_id=$2',[f.sid,f.account]);await db.query('delete from public.pessoas_fisicas where sujeito_id=$1',[f.sid]);await db.query('delete from public.sujeitos_publicadores where id=$1',[f.sid]);await db.query('delete from public.contas_acesso where id=$1 and auth_user_id=$2',[f.account,f.auth]);await db.query('commit');}catch(e){await db.query('rollback');throw e;}
  if((await admin.auth.admin.deleteUser(f.auth)).error)throw Error('Native local fixture cleanup failed');
  expect((await db.query('select count(*)::int n from auth.users where id=$1',[f.auth])).rows[0].n).toBe(0);
 }
 if(process.env.DIGITAP_G5_RESULTS){
  if(process.env.DIGITAP_G5_RESULTS!=='operations/garagem30-g5-fix/subject-revocation-green.json')throw Error('Result path outside approved evidence scope');
  writeFileSync(process.env.DIGITAP_G5_RESULTS,JSON.stringify({environment:'LOCAL56151/56152, independent SQL connections',serviceSha256:createHash('sha256').update(readFileSync('src/lib/capabilities/service.server.ts')).digest('hex'),interpretation:'SIMULATED only; no provider executed',cases:observed,ownFixturesCleaned:true,separateIdentityForEachCase:true,revokedLinksReactivated:false,remoteWrites:false},null,2)+'\n');
 }
 await closeDatabasePool();await db?.end();vi.unstubAllEnvs();
});
it.each(['after-context','during-inference','after-recheck','active'] as const)('G5 subject authority: %s without collaboration',async phase=>{
 const stop=barrier(),real=e4Service.context.bind(e4Service),recheck=e4Service.contextCollaborationsStillActive.bind(e4Service);let projectedMarker=false,rechecks=0;
 actor.interpret.mockReset();vi.stubEnv('APP_ORIGIN','http://127.0.0.1:3215');vi.stubEnv('AI_BETA_AUTH_USER_ID',actor.id);
 const spy=vi.spyOn(e4Service,'context').mockImplementation(async subject=>{const context=await real(subject);expect(context.projects).toEqual([]);expect(context.capabilities.some(c=>c.description===marker)).toBe(true);if(phase==='after-context')await stop.pause();return context;});
 // Characterize the existing non-atomic read/send window; do not assert zero exposure.
 const recheckSpy=vi.spyOn(e4Service,'contextCollaborationsStillActive').mockImplementation(async context=>{const allowed=await recheck(context);rechecks++;if(phase==='after-recheck'&&rechecks===1){expect(allowed).toBe(true);await stop.pause();}return allowed;});
 actor.interpret.mockImplementation(async(text,projection)=>{expect(text).toBe('Preparar uma oficina.');projectedMarker=projection.capabilities.some((c:{description:string})=>c.description===marker);if(phase==='during-inference')await stop.pause();return{estado:'revisao_humana_pendente',verificacao:'nao_verificada',dados:{sujeitos:[],projetos:[],atividades:[],capacidades:[],relacoes:[],fontes:[],informacoes_nao_verificadas:[]}};});
 let pending:Promise<Response>|undefined;
 try{pending=POST(new Request('http://127.0.0.1:3215/api/propostas/interpretar',{method:'POST',headers:{origin:'http://127.0.0.1:3215',host:'127.0.0.1:3215','content-type':'application/json'},body:JSON.stringify({texto:'Preparar uma oficina.',contexto:{subjectId:sid,consentimento:true}})}));
  if(phase==='active'){const response=await pending;observed.push({phase,contextProjects:0,status:response.status,expectedStatus:200,interpreterCalls:actor.interpret.mock.calls.length,privateMarkerReachedSimulatedInterpreter:projectedMarker});expect(response.status).toBe(200);expect(actor.interpret).toHaveBeenCalledOnce();expect(projectedMarker).toBe(true);return;}
  await Promise.race([stop.point,pending.then(r=>{throw Error('Response before controlled barrier '+r.status);})]);
  const revoked=await db.query("update public.vinculos_publicadores set situacao='revogado',revogada_em=clock_timestamp(),atualizada_em=clock_timestamp() where id=$1 and conta_id=$2 and sujeito_id=$3 and atual returning id",[link,account,sid]);expect(revoked.rowCount).toBe(1);
  stop.release();const response=await pending;observed.push({phase,contextProjects:0,revocationCommittedBeforeRelease:true,status:response.status,expectedStatus:403,interpreterCalls:actor.interpret.mock.calls.length,privateMarkerReachedSimulatedInterpreter:projectedMarker,readSendWindowCharacterization:phase==='after-recheck'});
  expect(response.status).toBe(403);if(phase==='after-context')expect(actor.interpret).not.toHaveBeenCalled();else expect(actor.interpret).toHaveBeenCalledOnce();
 }finally{stop.release();await pending;spy.mockRestore();recheckSpy.mockRestore();}
});
