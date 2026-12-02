// Prepared data repair. No remote execution in this module; caller must enforce explicit approval.
export function identityRepairSql(p){
 const uuid=x=>{if(typeof x!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x))throw Error('Identificador inválido');return "'"+x+"'";};
 const list=(xs,n)=>{if(!Array.isArray(xs)||xs.length!==n||new Set(xs).size!==n)throw Error('Escopo inválido');return 'array['+xs.map(uuid).join(',')+']::uuid[]';};
 if(typeof p.linkHash!=='string'||! /^[0-9a-f]{32}$/.test(p.linkHash)||!Number.isSafeInteger(p.linkCount)||p.linkCount<1||p.linkCount>40)throw Error('Snapshot de vínculos obrigatório');
 const allowed=list(p.allowedSubjectIds,p.allowedSubjectIds?.length);if(p.allowedSubjectIds.length<1||p.allowedSubjectIds.length>20||!p.allowedSubjectIds.includes(p.subjectId))throw Error('Presenças delimitadas obrigatórias');
 const organization=p.organizationId===null?'null::uuid':uuid(p.organizationId);
 const real=uuid(p.realAuthId),synthetic=uuid(p.syntheticAuthId),account=uuid(p.accountId),subject=uuid(p.subjectId),records=list(p.recordIds,31),projects=list(p.projectIds,3),caps=list(p.capabilityIds,2),needs=list(p.needIds,3);if(real===synthetic)throw Error('Identidades devem ser independentes');
 return `do $repair$
 declare new_subject uuid;new_account uuid;lock_id uuid;
 begin
 for lock_id in select unnest(array[${real},${synthetic}]::uuid[]) order by 1 loop
  perform pg_advisory_xact_lock(hashtextextended(lock_id::text,0));
 end loop;
 perform 1 from auth.users where id=any(array[${real},${synthetic}]::uuid[]) order by id for update;
 perform 1 from public.contas_acesso where id=${account} and auth_user_id=${real} and papel='editor' and situacao='ativa' and organizacao_id is not distinct from ${organization} for update;
 if not found then raise exception 'Conta original mudou'; end if;
 if not exists(select 1 from auth.users where id=${synthetic} and email ~ '^digitap-lia-demo-[a-f0-9-]+@example.invalid$' and last_sign_in_at is null) or exists(select 1 from auth.sessions where user_id=${synthetic}) then raise exception 'Destino Auth deve ser sintético novo e sem sessão'; end if;
 perform 1 from public.vinculos_publicadores where conta_id=${account} order by id,versao for update;
 if (select count(*) from public.vinculos_publicadores where conta_id=${account})<>${p.linkCount}
  or (select md5(coalesce(string_agg(to_jsonb(v)::text,'|' order by v.id,v.versao),'')) from public.vinculos_publicadores v where conta_id=${account})<>'${p.linkHash}'
  or exists(select 1 from public.vinculos_publicadores where conta_id=${account} and not(sujeito_id=any(${allowed})))
  or exists(select 1 from public.atestacoes_representacao where atestante_conta_id=${account}) then raise exception 'Vínculos fora do snapshot autorizado'; end if;
 if exists(select 1 from public.interesses_necessidade where owner_auth_user_id=${real} or criado_por_conta_id=${account} or sujeito_id=any(${allowed})) then raise exception 'Interesses legados exigem plano próprio antes da separação'; end if;
 if exists(select 1 from public.contas_acesso where auth_user_id=${synthetic}) then raise exception 'Destino deve ser identidade sintética nova sem conta'; end if;
 if not exists(select 1 from public.pessoas_fisicas p join public.sujeitos_publicadores s on s.id=p.sujeito_id where p.conta_id=${account} and s.id=${subject} and s.nome_publico='Lia Monteiro') then raise exception 'Persona original mudou'; end if;
 perform 1 from public.sujeitos_publicadores where id=${subject} for update;
 perform 1 from public.projetos where id=any(${projects}) order by id for update;
 perform 1 from public.capacidades where id=any(${caps}) order by id for update;
 perform 1 from public.necessidades_projeto where id=any(${needs}) order by id for update;
 perform 1 from public.registros_memoria where id=any(${records}) order by id,versao for update;
 if (select count(*) from public.registros_memoria where id=any(${records}) and sujeito_id=${subject})<>62
  or exists(select 1 from public.registros_memoria where id=any(${records}) and (sujeito_id<>${subject} or versao not in (1,2)))
  or exists(select 1 from public.registros_memoria where id=any(${records}) and versao=2 and publica)
 then raise exception 'Tentativa deve estar retirada com duas versões exatas'; end if;
 if (select count(*) from public.projetos where id=any(${projects}) and sujeito_id=${subject})<>3
  or exists(select 1 from public.atividades where projeto_id=any(${projects}))
  or exists(select 1 from public.vinculos_colaboracao where projeto_id=any(${projects})) then raise exception 'Projeto tem uso não previsto'; end if;
 if (select count(*) from public.capacidades where id=any(${caps}) and sujeito_id=${subject} and visibilidade='privada' and versao=3)<>2 then raise exception 'Capacidades mudaram'; end if;
 if (select count(*) from public.necessidades_projeto where id=any(${needs}) and projeto_id=any(${projects}) and visibilidade='privada' and versao=3)<>3 then raise exception 'Necessidades mudaram'; end if;
 if exists(select 1 from public.interesses_necessidade where necessidade_id=any(${needs})) then raise exception 'Há manifestação posterior'; end if;
 -- Exact IDs only. RESTRICT FKs reject unexpected dependencies; no CASCADE, DDL or ledger edits.
 delete from public.contextos_memoria where registro_id=any(${records});
 delete from public.registros_memoria where id=any(${records});
 delete from public.capacidades where id=any(${caps});
 delete from public.necessidades_projeto where id=any(${needs});
 delete from public.projetos where id=any(${projects});
 -- Keep all prior persona/account IDs and records. Never give editorial power to the synthetic login.
 update public.contas_acesso set auth_user_id=${synthetic},papel='publicador' where id=${account};
 new_subject:=public.criar_pf_com_sujeito(${real},'Marcos');
 select c.id into strict new_account from public.contas_acesso c join public.pessoas_fisicas p on p.conta_id=c.id where c.auth_user_id=${real} and p.sujeito_id=new_subject;
 update public.contas_acesso set papel='editor' where id=new_account;
 if new_subject=${subject} or new_account=${account} then raise exception 'Separação ausente'; end if;
 -- ideias_privadas.owner_id is auth.users.id: deliberately untouched, including all three notes.
 end $repair$;`;
}

/** Immediate post-COMMIT recovery, before any use/publication of the newly created PF. */
export function identityRepairInverseSql(p,snapshot){
 const u=x=>{if(typeof x!=='string'||! /^[0-9a-f-]{36}$/.test(x))throw Error('UUID inválido');return "'"+x+"'";};
 for(const key of ['newSubjectHash','newAccountHash','newLinksHash'])if(typeof p[key]!=='string'||! /^[0-9a-f]{32}$/.test(p[key]))throw Error('Snapshot pós-reparo obrigatório');
 const real=u(p.realAuthId),synthetic=u(p.syntheticAuthId),old=u(p.accountId),next=u(p.newAccountId),person=u(p.newSubjectId);
 const tables=['projetos','capacidades','necessidades_projeto','registros_memoria','contextos_memoria'];
 for(const table of tables)if(!Array.isArray(snapshot[table]))throw Error('Snapshot incompleto');
 if(snapshot.projetos.length!==3||snapshot.capacidades.length!==2||snapshot.necessidades_projeto.length!==3||snapshot.registros_memoria.length!==62)throw Error('Snapshot fora do escopo');
 const sql=`do $inverse$
 begin
 if not exists(select 1 from public.contas_acesso where id=${old} and auth_user_id=${synthetic} and papel='publicador')
  or not exists(select 1 from public.contas_acesso where id=${next} and auth_user_id=${real} and papel='editor')
  or not exists(select 1 from public.pessoas_fisicas where conta_id=${next} and sujeito_id=${person}) then raise exception 'Estado pós-reparo mudou'; end if;
 perform 1 from public.contas_acesso where id=any(array[${old},${next}]::uuid[]) order by id for update;
 perform 1 from public.sujeitos_publicadores where id=${person} for update;
 perform 1 from public.vinculos_publicadores where conta_id=${next} order by id,versao for update;
 if (select md5(to_jsonb(s)::text) from public.sujeitos_publicadores s where id=${person})<>'${p.newSubjectHash}'
  or (select md5(to_jsonb(c)::text) from public.contas_acesso c where id=${next})<>'${p.newAccountHash}'
  or (select count(*) from public.vinculos_publicadores where conta_id=${next})<>1
  or (select md5(coalesce(string_agg(to_jsonb(v)::text,'|' order by v.id,v.versao),'')) from public.vinculos_publicadores v where conta_id=${next})<>'${p.newLinksHash}'
 then raise exception 'Nova presença ou autoridade alterada por ação posterior'; end if;
 if exists(select 1 from public.projetos where sujeito_id=${person}) or exists(select 1 from public.registros_memoria where sujeito_id=${person})
  or exists(select 1 from public.capacidades where sujeito_id=${person}) then raise exception 'Nova presença já usada, inverso imediato não permitido'; end if;
 delete from public.vinculos_publicadores where conta_id=${next} and sujeito_id=${person};
 delete from public.pessoas_fisicas where conta_id=${next} and sujeito_id=${person};
 delete from public.sujeitos_publicadores where id=${person} and criado_por_conta_id=${next};
 delete from public.contas_acesso where id=${next} and auth_user_id=${real};
 update public.contas_acesso set auth_user_id=${real},papel='editor' where id=${old};
 end $inverse$;`;
 // JSON is data: quote every single quote and enforce standard_conforming_strings at execution.
 // Never interpolate document text into a DO block or execute instructions contained in it.
 return sql+'\n'+tables.map(table=>{
  const data=JSON.stringify(snapshot[table]).replaceAll("'","''");
  return `insert into public.${table} select * from jsonb_populate_recordset(null::public.${table},'${data}'::jsonb);`;
 }).join('\n');
}
