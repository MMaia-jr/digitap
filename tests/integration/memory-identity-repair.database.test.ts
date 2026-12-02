import {beforeAll,afterAll,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';import {Client} from 'pg';
// The reviewed operation is a JS data-repair module, not part of the shipped application.
import {identityRepairSql} from '../../operations/memoria-viva/identity-repair.mjs';
let db:Client;
beforeAll(async()=>{const l=JSON.parse(readFileSync('/private/tmp/digitap-memory-local-status.json','utf8')),url=new URL(l.DB_URL);if(url.hostname!=='127.0.0.1'||url.port!=='56152')throw Error('Somente local');db=new Client(l.DB_URL);await db.connect();});
afterAll(async()=>{await db?.end();});
it('separa pessoa real da persona, conserva notas e corpus; rollback restaura tudo',async()=>{
 const real=randomUUID(),synthetic=randomUUID();await db.query('begin');try{
 await db.query("insert into auth.users(id,email) values($1,$2),($3,$4)",[real,'real-'+real+'@example.invalid',synthetic,'digitap-lia-demo-'+synthetic+'@example.invalid']);
 const sid=(await db.query("select public.criar_pf_com_sujeito($1,'Lia Monteiro') id",[real])).rows[0].id;
 const aid=(await db.query('select id from public.contas_acesso where auth_user_id=$1',[real])).rows[0].id;await db.query("update public.contas_acesso set papel='editor' where id=$1",[aid]);
 const legacyProject=(await db.query("insert into public.projetos(sujeito_id,titulo,ano) values($1,'Acervo demonstrativo anterior',2026) returning id",[sid])).rows[0].id;
 const projectIds=[];for(let i=0;i<3;i++)projectIds.push((await db.query("insert into public.projetos(sujeito_id,titulo,ano) values($1,'Tentativa nova retirada',2026) returning id",[sid])).rows[0].id);
 const recordIds=[];for(let i=0;i<31;i++){const id=randomUUID();recordIds.push(id);for(const v of [1,2])await db.query(`insert into public.registros_memoria(id,versao,sujeito_id,conta_id,pedido_id,titulo,texto,natureza,qualificacao,precisao,fontes,publica,conteudo_sha256) values($1,$2,$3,$4,$5,'Tentativa a reverter','Registro sintético de tentativa retirada.','memoria','Exercício sintético','Data desconhecida','[{}]'::jsonb,$6,$7)`,[id,v,sid,aid,randomUUID(),v===1,'0'.repeat(64)]);}
 const capabilityIds=[];for(let i=0;i<2;i++)capabilityIds.push((await db.query("insert into public.capacidades(sujeito_id,criado_por_conta_id,descricao,categoria,versao) values($1,$2,'Nova capacidade retirada','tecnologia',3) returning id",[sid,aid])).rows[0].id);
 const needIds=[];for(let i=0;i<3;i++)needIds.push((await db.query("insert into public.necessidades_projeto(projeto_id,criado_por_conta_id,descricao,categorias,versao) values($1,$2,'Nova necessidade retirada',array['tecnologia'],3) returning id",[projectIds[i],aid])).rows[0].id);
 for(let i=0;i<3;i++)await db.query(`insert into public.ideias_privadas(owner_id,title,original_text,original_interpretation) values($1,'Nota sintética anterior','Texto privado que deve permanecer integral.','{"estado":"revisao_humana_pendente","verificacao":"nao_verificada","dados":{}}')`,[real]);
 const notes=async()=>(await db.query('select to_jsonb(i) row from public.ideias_privadas i where owner_id=$1 order by id',[real])).rows;
 const originalNotes=await notes();await db.query('savepoint before_repair');
 const links=(await db.query("select count(*)::int n,md5(coalesce(string_agg(to_jsonb(v)::text,'|' order by v.id,v.versao),'')) hash from public.vinculos_publicadores v where conta_id=$1",[aid])).rows[0];
 const plan={organizationId:null,allowedSubjectIds:[sid],linkCount:links.n,linkHash:links.hash,realAuthId:real,syntheticAuthId:synthetic,accountId:aid,subjectId:sid,projectIds,recordIds,capabilityIds,needIds};const sql=identityRepairSql(plan);await db.query(sql);
 expect(await notes()).toEqual(originalNotes);
 const old=(await db.query('select auth_user_id,papel from public.contas_acesso where id=$1',[aid])).rows[0];expect(old).toEqual({auth_user_id:synthetic,papel:'publicador'});
 const current=(await db.query('select c.id,c.papel,p.sujeito_id,s.nome_publico from public.contas_acesso c join public.pessoas_fisicas p on p.conta_id=c.id join public.sujeitos_publicadores s on s.id=p.sujeito_id where c.auth_user_id=$1',[real])).rows[0];expect(current.papel).toBe('editor');expect(current.nome_publico).toBe('Marcos');expect(current.sujeito_id).not.toBe(sid);
 expect((await db.query('select sujeito_id from public.projetos where id=$1',[legacyProject])).rows[0].sujeito_id).toBe(sid);
 expect((await db.query('select count(*)::int n from public.registros_memoria where id=any($1::uuid[])',[recordIds])).rows[0].n).toBe(0);
 await db.query('rollback to savepoint before_repair');expect(await notes()).toEqual(originalNotes);expect((await db.query('select auth_user_id,papel from public.contas_acesso where id=$1',[aid])).rows[0]).toEqual({auth_user_id:real,papel:'editor'});expect((await db.query('select count(*)::int n from public.registros_memoria where id=any($1::uuid[])',[recordIds])).rows[0].n).toBe(62);
 const foreign=(await db.query("insert into public.sujeitos_publicadores(tipo,nome_publico,estado,modo_publicacao,risco,origem,criado_por_conta_id) values('coletivo_informal','Coletivo fora do escopo','ativo','curadoria_previa','medio','cadastro',$1) returning id",[aid])).rows[0].id;
 await db.query("insert into public.vinculos_publicadores(sujeito_id,conta_id,papel_vinculo,escopos,situacao,origem,ativada_em) values($1,$2,'titular',array['editar','ler_privado'],'ativo','cadastro',clock_timestamp())",[foreign,aid]);
 await db.query('savepoint foreign_scope');await expect(db.query(sql)).rejects.toThrow('Vínculos fora do snapshot autorizado');await db.query('rollback to savepoint foreign_scope');
 const changed=(await db.query("select count(*)::int n,md5(coalesce(string_agg(to_jsonb(v)::text,'|' order by v.id,v.versao),'')) hash from public.vinculos_publicadores v where conta_id=$1",[aid])).rows[0];
 const changedSql=identityRepairSql({...plan,linkCount:changed.n,linkHash:changed.hash});
 await db.query('savepoint foreign_allowed');await expect(db.query(changedSql)).rejects.toThrow('Vínculos fora do snapshot autorizado');await db.query('rollback to savepoint foreign_allowed');
 expect((await db.query('select auth_user_id,papel from public.contas_acesso where id=$1',[aid])).rows[0]).toEqual({auth_user_id:real,papel:'editor'});expect(await notes()).toEqual(originalNotes);
 await db.query('rollback to savepoint before_repair');
 await db.query("insert into public.interesses_necessidade(necessidade_id,sujeito_id,criado_por_conta_id,owner_auth_user_id,request_id,request_hash) values($1,$2,$3,$4,$5,$6)",[needIds[0],sid,aid,real,randomUUID(),'0'.repeat(64)]);
 await db.query('savepoint legacy_interest');await expect(db.query(sql)).rejects.toThrow('Interesses legados exigem plano próprio');await db.query('rollback to savepoint legacy_interest');
 expect(await notes()).toEqual(originalNotes);
 }finally{await db.query('rollback');}
});
