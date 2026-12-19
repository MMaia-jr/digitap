import {randomUUID} from 'node:crypto';
import {Client} from 'pg';
import {afterAll,beforeAll,expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import {createProjectDiscussion} from '../../src/lib/discussions/service.server';
import {createActivityService} from '../../src/lib/activities/service.server';
import {createMemoryImporter} from '../../src/lib/memory/import.server';
import {createMemoryService} from '../../src/lib/memory/service.server';
import type {Transaction} from '../../src/lib/database.server';

const dsn=process.env.DIGITAP_IDEAS_PILOT_TEST_SQL;
const clients:Client[]=[];
let primary:Client;
let second:Client;
let observer:Client;
async function connect(){
 const url=new URL(dsn??'');
 if(url.protocol!=='postgresql:'||url.hostname!=='127.0.0.1'||Number(url.port)<1024||
    !/^\/digitap_ideas_pilot_[a-f0-9]{8}$/.test(url.pathname)||url.search||url.hash)throw new Error('Somente PostgreSQL descartável em loopback.');
 const client=new Client({connectionString:url.toString(),connectionTimeoutMillis:2400});
 clients.push(client);await client.connect();
 const {rows:[role]}=await client.query('select rolbypassrls and not rolsuper as bypass from pg_roles where rolname=current_user');
 expect(role.bypass).toBe(true);
 return client;
}
function tx(client:Client):Transaction{
 return async fn=>{
  await client.query('begin');
  try{
   await client.query("set local statement_timeout='4s'");
   const result=await fn(client);
   await client.query('commit');
   return result;
  }catch(error){await client.query('rollback');throw error;}
 };
}
async function person(name:string){
 const id=randomUUID();
 await observer.query('insert into auth.users(id,email) values($1,$2)',[id,id+'@example.invalid']);
 const {rows:[row]}=await observer.query('select public.criar_pf_com_sujeito($1,$2) as id',[id,name]);
 return {id,subject:row.id as string};
}
const authenticated=(id:string)=>async()=>({id,email_confirmed_at:'synthetic'});
const discussion=(client:Client,id:string)=>createProjectDiscussion({actor:authenticated(id),transaction:tx(client)});
async function project(owner:string){
 const {rows:[row]}=await observer.query("insert into public.projetos(sujeito_id,titulo,descricao,ano) values ($1,'Projeto sintético','',2026) returning id",[owner]);
 return row.id as string;
}
async function grant(subject:string,projectId:string,state:'pendente'|'ativo'='ativo'){
 await observer.query("insert into public.vinculos_colaboracao (sujeito_id,projeto_id,papel,status,origem) values ($1,$2,'colaborador',$3,'convite')",[subject,projectId,state]);
}
beforeAll(async()=>{if(dsn)[primary,second,observer]=await Promise.all([connect(),connect(),connect()]);});
afterAll(async()=>{await Promise.allSettled(clients.map(client=>client.end()));});

it.skipIf(!dsn)('reutiliza a presença e recupera conversa, decisão, atividade, evidência e memória em sessão nova',async()=>{
 const a=await person('Pessoa A'),b=await person('Pessoa B'),c=await person('Pessoa C');
 const projectId=await project(a.subject);
 await grant(b.subject,projectId);
 await grant(c.subject,projectId,'pendente');
 const asA=discussion(primary,a.id),asB=discussion(second,b.id),asC=discussion(observer,c.id);
 const input={operationId:randomUUID(),kind:'comentario',text:'Precisamos registrar o resultado da experiência.'};
 const first=await asB.send(projectId,input);
 expect(first.entry).toMatchObject({autor:'Pessoa B',texto:input.text});
 const loggedAgain=await connect();
 expect((await discussion(loggedAgain,b.id).send(projectId,input))).toMatchObject({repeated:true,entry:{id:first.entry.id}});
 await expect(asC.read(projectId)).rejects.toMatchObject({status:404});

 let clock = new Date('2026-12-18T14:00:00Z');
 const activityService=createActivityService({verifyUser:authenticated(a.id),transaction:tx(primary),subjectId:a.subject,now:()=>clock});
 const activity=await activityService.create({pedido_id:randomUUID(),titulo:'Realização sintética',descricao:'Registrar o resultado da experiência.',
  inicio_previsto:'2026-12-18T12:00:00-03:00',orientacao_acesso:'Somente piloto',referencia_oficial:null,projeto_id:projectId});
 const decision=await asA.send(projectId,{operationId:randomUUID(),kind:'decisao',text:'Manter a evidência restrita e registrar o resultado.',activityId:activity.id});
 clock = new Date('2026-12-18T18:00:00Z');
 await activityService.createRecord(activity.id,{pedido_id:randomUUID(),versao_esperada:1,data_realizacao:'2026-12-18',
  descricao_factual:'O piloto sintetizou a evidência e a decisão.',origem_informacao:'Ensaio sintético'});
 const proof=await activityService.addEvidence(activity.id,{pedido_id:randomUUID(),tipo_fonte:'Recibo de ensaio',
  url_publica:'https://example.test/recibo-do-piloto',afirmacao_sustentada:'A atividade sintética foi registrada.',consultada_em:'2026-12-18T16:00:00Z'});
 const nativeRecord=await activityService.getRecord(activity.id);
 expect(nativeRecord.evidencias).toEqual([expect.objectContaining({id:proof.id,aprovada_publicacao:false})]);

 const sourceKey='conversa:'+decision.entry.id;
 const memoryRequest={agent:{id:'titular-piloto',name:'Titular do piloto'},operationId:'decisao-'+decision.entry.id,
  subjectId:a.subject,purpose:'ativacao_documental_privada',records:[{sourceKey,classification:'documentada',content:{
   kind:'decisao_historica',title:'Registro privado da decisão',text:decision.entry.texto,
   qualification:'Síntese consentida em fixture',start:'2026-12-18',end:null,precision:'dia',
   sources:[{title:'Decisão '+decision.entry.id,author:'Pessoa A',nature:'Fio do projeto',date:'2026-12-18',
    url:null,license:null,pages:null},{title:'Recibo '+proof.id,author:'Pessoa A',nature:'Evidência privada',date:'2026-12-18',
    url:null,license:null,pages:null}],limits:'Fixture sintética',public:false,projectIds:[projectId],
  }}]};
 const importer=(client:Client)=>createMemoryImporter({actor:authenticated(a.id),transaction:tx(client)});
 const saved=await importer(primary).import(memoryRequest);
 const id=saved.results[0].record.id;
 await expect(importer(loggedAgain).import(memoryRequest)).resolves.toMatchObject({results:[{status:'repeated',record:{id,version:1}}]});
 const recovery=createMemoryService({actor:authenticated(a.id),transaction:tx(loggedAgain)});
 await expect(recovery.history(id)).resolves.toMatchObject([{id,version:1,public:false}]);
 const participant=await asB.read(projectId);
 expect(participant.entries.map(item=>item.id)).toEqual([first.entry.id,decision.entry.id]);
 await expect(createMemoryService({actor:authenticated(b.id),transaction:tx(second)}).history(id)).rejects.toMatchObject({status:404});
});

it.skipIf(!dsn)('nega revogação antes de retornar o recibo e preserva acesso do titular',async()=>{
 const a=await person('Pessoa titular'),b=await person('Pessoa participante');
 const projectId=await project(a.subject);
 await grant(b.subject,projectId);
 const command={operationId:randomUUID(),kind:'comentario',text:'Mensagem isolada'};
 const first=await discussion(second,b.id).send(projectId,command);
 await observer.query("update public.vinculos_colaboracao set status='recusado' where projeto_id=$1 and sujeito_id=$2",[projectId,b.subject]);
 await expect(discussion(second,b.id).send(projectId,command)).rejects.toMatchObject({status:404});
 await expect(discussion(second,b.id).read(projectId)).rejects.toMatchObject({status:404});
 expect((await discussion(primary,a.id).read(projectId)).entries).toMatchObject([{id:first.entry.id}]);
 const {rows:[acl]}=await observer.query(`select relrowsecurity,
   has_table_privilege('authenticated','public.comentarios_projeto','SELECT') as data_api
   from pg_class where oid='public.comentarios_projeto'::regclass`);
 expect(acl).toEqual({relrowsecurity:true,data_api:false});
});
