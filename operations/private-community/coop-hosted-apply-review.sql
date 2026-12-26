-- REVIEW ONLY: one transaction for the existing cooperative schema and dedicated runtime.
-- Requires a current backup, exact catalog preflight, independent review and founder authorization.
begin;

-- BEGIN SOURCE: schema-review.sql
-- Draft for an isolated PostgreSQL fixture. Requires separate admission on Beta.
create table public.comunidades_privadas (
 id uuid primary key default gen_random_uuid(),
 titular_id uuid not null unique references public.sujeitos_publicadores(id),
 nome text not null check (char_length(btrim(nome)) between 3 and 120),
 unique(id,titular_id)
);

alter table public.projetos add constraint projetos_id_titular_unico unique(id,sujeito_id);

create table public.grupos_privados (
 id uuid primary key default gen_random_uuid(),
 comunidade_id uuid not null,
 titular_id uuid not null,
 projeto_id uuid not null unique,
 nome text not null check (char_length(btrim(nome)) between 3 and 120),
 foreign key (comunidade_id,titular_id) references public.comunidades_privadas(id,titular_id),
 foreign key (projeto_id,titular_id) references public.projetos(id,sujeito_id),
 unique(id,projeto_id)
);

alter table public.vinculos_colaboracao add column grupo_privado_id uuid;
alter table public.vinculos_colaboracao add constraint colaboracao_grupo_mesmo_projeto
 foreign key (grupo_privado_id,projeto_id) references public.grupos_privados(id,projeto_id);

create function public.colaboracao_limpar_grupo_inativo() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if new.status <> 'ativo' then new.grupo_privado_id := null; end if;
 return new;
end;
$$;
create trigger colaboracao_limpar_grupo_inativo before update of status on public.vinculos_colaboracao
for each row execute function public.colaboracao_limpar_grupo_inativo();
alter table public.vinculos_colaboracao add constraint colaboracao_grupo_exige_atividade
 check (grupo_privado_id is null or status='ativo');

alter table public.comunidades_privadas enable row level security;
alter table public.grupos_privados enable row level security;
revoke all on public.comunidades_privadas, public.grupos_privados from anon, authenticated;
grant select,insert on public.comunidades_privadas, public.grupos_privados to service_role;

-- Same contract as the project thread, in a relation the old reader never queries.
create table public.comentarios_grupo_privado (
 id uuid primary key default gen_random_uuid(),
 ordem bigint generated always as identity unique,
 grupo_id uuid not null references public.grupos_privados(id),
 autor_conta_id uuid not null references public.contas_acesso(id),
 autor_sujeito_id uuid not null references public.sujeitos_publicadores(id),
 autor_nome text not null,
 pedido_id uuid not null,
 tipo text not null check (tipo in ('comentario','decisao')),
 texto text not null check (char_length(btrim(texto)) between 1 and 4000),
 atividade_id uuid references public.atividades(id),
 criado_em timestamptz not null default clock_timestamp(),
 unique (grupo_id,autor_conta_id,pedido_id),
 unique (grupo_id,id)
);
create index comentarios_grupo_privado_fio on public.comentarios_grupo_privado(grupo_id,ordem desc);
alter table public.comentarios_grupo_privado enable row level security;
revoke all on public.comentarios_grupo_privado from public, anon, authenticated, service_role;
grant select,insert on public.comentarios_grupo_privado to postgres;
grant usage on sequence public.comentarios_grupo_privado_ordem_seq to postgres;

-- Immutable provenance stays private across application versions, including rollback.
create table public.memorias_grupo_privado (
 memoria_id uuid primary key,
 versao_inicial integer not null default 1 check (versao_inicial=1),
 grupo_id uuid not null,
 registro_id uuid not null,
 foreign key (memoria_id,versao_inicial) references public.registros_memoria(id,versao),
 foreign key (grupo_id,registro_id) references public.comentarios_grupo_privado(grupo_id,id)
);
alter table public.memorias_grupo_privado enable row level security;
revoke all on public.memorias_grupo_privado from public, anon, authenticated, service_role;
grant select,insert on public.memorias_grupo_privado to postgres;

create function public.manter_memoria_de_grupo_privada() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if new.publica and exists(select 1 from public.memorias_grupo_privado where memoria_id=new.id) then
  raise exception 'Memória derivada de grupo privado não pode ser publicada.' using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function public.manter_memoria_de_grupo_privada() from public;
create trigger manter_memoria_de_grupo_privada before insert or update of publica on public.registros_memoria
for each row execute function public.manter_memoria_de_grupo_privada();
-- END SOURCE: schema-review.sql

-- BEGIN SOURCE: schema-codex-review.sql
-- Draft for a disposable PostgreSQL database. Beta requires specific authorization.

create table public.mandatos_codex_grupo (
 id uuid primary key default gen_random_uuid(),
 grupo_id uuid not null,
 solicitacao_id uuid not null,
 credencial_sha256 text not null unique check (credencial_sha256 ~ '^[0-9a-f]{64}$'),
 criado_em timestamptz not null default clock_timestamp(),
 expira_em timestamptz not null,
 revogado_em timestamptz,
 lido_em timestamptz,
 foreign key (grupo_id,solicitacao_id) references public.comentarios_grupo_privado(grupo_id,id),
 unique (grupo_id,id),
 check (expira_em > criado_em and expira_em <= criado_em + interval '24 hours')
);

alter table public.mandatos_codex_grupo enable row level security;
revoke all on public.mandatos_codex_grupo from public, anon, authenticated, service_role;

create function public.proteger_mandato_codex_grupo() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if tg_op='DELETE' then
  raise exception 'Revogue o mandato para preservar a proveniência.' using errcode='23514';
 end if;
 if (new.id,new.grupo_id,new.solicitacao_id,new.credencial_sha256,new.criado_em,new.expira_em)
    is distinct from (old.id,old.grupo_id,old.solicitacao_id,old.credencial_sha256,old.criado_em,old.expira_em)
  or (old.revogado_em is not null and new.revogado_em is distinct from old.revogado_em)
  or (old.lido_em is not null and new.lido_em is distinct from old.lido_em) then
  raise exception 'Escopo e histórico do mandato são imutáveis.' using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function public.proteger_mandato_codex_grupo() from public, anon, authenticated, service_role;
create trigger proteger_mandato_codex_grupo before update or delete on public.mandatos_codex_grupo
for each row execute function public.proteger_mandato_codex_grupo();

-- Agent contributions use the existing private group thread and ordering.
-- The human path retains both of its original author foreign keys.
alter table public.comentarios_grupo_privado
 alter column autor_conta_id drop not null,
 alter column autor_sujeito_id drop not null,
 add column mandato_codex_id uuid unique,
 add column evidencia_commit text,
 add constraint comentario_mandato_codex_no_grupo
   foreign key (grupo_id,mandato_codex_id) references public.mandatos_codex_grupo(grupo_id,id),
 add constraint comentario_autoria_exclusiva check (
   (autor_conta_id is not null and autor_sujeito_id is not null and mandato_codex_id is null and evidencia_commit is null)
   or
   (autor_conta_id is null and autor_sujeito_id is null and mandato_codex_id is not null
    and evidencia_commit is not null and evidencia_commit ~ '^[0-9a-f]{40}$'
    and autor_nome='Codex' and tipo='comentario')
 );

-- END SOURCE: schema-codex-review.sql

-- BEGIN SOURCE: schema-coop-review.sql
-- Local qualification only. Apply after schema-codex-review.sql in the disposable fixture.

-- Provision only after the external connector proves control of the issuer/subject.
create table public.vinculos_clientes_coop (
 id uuid primary key default gen_random_uuid(),
 agente text not null check (agente in ('Codex','GPT','Muse/TxAI')),
 emissor text not null check (char_length(btrim(emissor)) between 1 and 255),
 sujeito_externo text not null check (char_length(btrim(sujeito_externo)) between 1 and 255),
 revogado_em timestamptz,
 unique (emissor,sujeito_externo),
 unique (id,agente)
);
alter table public.vinculos_clientes_coop enable row level security;
revoke all on public.vinculos_clientes_coop from public, anon, authenticated, service_role;

create function public.proteger_vinculo_cliente_coop() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if tg_op='DELETE' then
  raise exception 'Revogue o vínculo para preservar a autoria.' using errcode='23514';
 end if;
 if (new.id,new.agente,new.emissor,new.sujeito_externo)
    is distinct from (old.id,old.agente,old.emissor,old.sujeito_externo)
    or (old.revogado_em is not null and new.revogado_em is distinct from old.revogado_em) then
  raise exception 'Vínculo de cliente imutável.' using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function public.proteger_vinculo_cliente_coop() from public, anon, authenticated, service_role;
create trigger proteger_vinculo_cliente_coop before update or delete on public.vinculos_clientes_coop
for each row execute function public.proteger_vinculo_cliente_coop();

alter table public.mandatos_codex_grupo
 add column agente text not null default 'Codex' check (agente in ('Codex','GPT','Muse/TxAI')),
 add column finalidade text not null default 'responder' check (finalidade in ('responder','revisar','solicitar')),
 add column vinculo_cliente uuid,
 add constraint mandato_coop_vinculo_individual check (
   vinculo_cliente is not null or (agente='Codex' and finalidade='responder')
 ),
 add constraint mandato_coop_vinculo_do_agente foreign key (vinculo_cliente,agente)
   references public.vinculos_clientes_coop(id,agente),
 add constraint mandato_coop_autor_unico unique (grupo_id,id,agente);

create or replace function public.proteger_mandato_codex_grupo() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if tg_op='DELETE' then
  raise exception 'Revogue o mandato para preservar a proveniência.' using errcode='23514';
 end if;
 if (new.id,new.grupo_id,new.solicitacao_id,new.credencial_sha256,new.criado_em,new.expira_em,
     new.agente,new.finalidade,new.vinculo_cliente)
    is distinct from (old.id,old.grupo_id,old.solicitacao_id,old.credencial_sha256,old.criado_em,old.expira_em,
                      old.agente,old.finalidade,old.vinculo_cliente)
  or (old.revogado_em is not null and new.revogado_em is distinct from old.revogado_em)
  or (old.lido_em is not null and new.lido_em is distinct from old.lido_em) then
  raise exception 'Escopo e histórico do mandato são imutáveis.' using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function public.proteger_mandato_codex_grupo() from public, anon, authenticated, service_role;

alter table public.comentarios_grupo_privado
 drop constraint comentario_autoria_exclusiva,
 add constraint comentario_coop_autor_do_mandato foreign key (grupo_id,mandato_codex_id,autor_nome)
   references public.mandatos_codex_grupo(grupo_id,id,agente),
 add constraint comentario_autoria_exclusiva check (
   (autor_conta_id is not null and autor_sujeito_id is not null and mandato_codex_id is null and evidencia_commit is null)
   or
   (autor_conta_id is null and autor_sujeito_id is null and mandato_codex_id is not null
    and evidencia_commit is not null and evidencia_commit ~ '^[0-9a-f]{40}$'
    and tipo='comentario')
 );

-- A linked group message must remain in the same project. Agent entries inherit
-- the exact activity of their mandate's source, including a null source link.
create function public.validar_atividade_do_grupo() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if new.mandato_codex_id is not null and not exists (
  select 1 from public.mandatos_codex_grupo m
  join public.comentarios_grupo_privado fonte
   on fonte.id=m.solicitacao_id and fonte.grupo_id=m.grupo_id
  where m.id=new.mandato_codex_id and m.grupo_id=new.grupo_id
   and fonte.atividade_id is not distinct from new.atividade_id
 ) then
  raise exception 'A contribuição deve preservar a atividade da solicitação.'
   using errcode='23514';
 end if;
 if new.atividade_id is not null and not exists (
  select 1 from public.grupos_privados g
  join public.atividades a on a.id=new.atividade_id and a.projeto_id=g.projeto_id
  where g.id=new.grupo_id and (
   new.mandato_codex_id is not null or
   (a.criada_por_conta_id=new.autor_conta_id
    and a.criado_por_sujeito_id=new.autor_sujeito_id)
  )
 ) then
  raise exception 'A atividade não pertence a este grupo e titular.'
   using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function public.validar_atividade_do_grupo() from public, anon, authenticated, service_role;
create trigger validar_atividade_do_grupo
 before insert or update of atividade_id,grupo_id,mandato_codex_id,autor_conta_id,autor_sujeito_id
 on public.comentarios_grupo_privado
 for each row execute function public.validar_atividade_do_grupo();

-- END SOURCE: schema-coop-review.sql

-- BEGIN SOURCE: schema-muse-regrant-review.sql
-- Additive extension for review in disposable PostgreSQL. Requires separate remote authorization.

-- The identity row remains immutable. A new mandate is the new authorization.
alter table public.mandatos_codex_grupo
 add column reemissao_muse boolean not null default false,
 add constraint reemissao_muse_revisao_individual check (
   not reemissao_muse or (agente='Muse/TxAI' and finalidade in ('revisar','solicitar') and vinculo_cliente is not null)
 );

create unique index mandato_muse_reemissao_unica_por_fonte
 on public.mandatos_codex_grupo(vinculo_cliente,grupo_id,solicitacao_id)
 where reemissao_muse;

create function public.proteger_reemissao_muse() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if tg_op='UPDATE' then
  if new.reemissao_muse is distinct from old.reemissao_muse then
   raise exception 'A reemissão de um mandato é imutável.' using errcode='23514';
  end if;
  return new;
 end if;
 if new.agente <> 'Muse/TxAI' then return new; end if;
 if not new.reemissao_muse then
  if not exists (
   select 1 from public.vinculos_clientes_coop v
   where v.id=new.vinculo_cliente and v.agente='Muse/TxAI' and v.revogado_em is null
   for share of v
  ) then
   raise exception 'Concessão Muse exige vínculo ativo.' using errcode='23514';
  end if;
  return new;
 end if;
 -- Caller-supplied criado_em cannot move the regrant before/after revocation.
 new.criado_em := clock_timestamp();
 if new.finalidade='solicitar' then
  if not exists (
   select 1 from public.vinculos_clientes_coop v
   join public.comentarios_grupo_privado c on c.id=new.solicitacao_id and c.grupo_id=new.grupo_id
   join public.grupos_privados g on g.id=c.grupo_id and g.titular_id=c.autor_sujeito_id
   where v.id=new.vinculo_cliente and v.agente='Muse/TxAI'
    and v.revogado_em is not null and new.criado_em>v.revogado_em
    and c.autor_conta_id is not null and c.tipo='comentario' and c.criado_em>v.revogado_em
    and new.expira_em>clock_timestamp() and new.expira_em<=new.criado_em+interval '1 hour'
    and exists (
     select 1 from public.mandatos_codex_grupo prior
     where prior.vinculo_cliente=v.id and prior.agente='Muse/TxAI'
       and prior.revogado_em is not null and prior.criado_em<new.criado_em
    )
   for share of v
  ) then
   raise exception 'A nova solicitação exige titular e concessão Muse histórica revogada.' using errcode='23514';
  end if;
  return new;
 end if;
 if not exists (
  select 1 from public.vinculos_clientes_coop v
  join public.comentarios_grupo_privado c on c.id=new.solicitacao_id and c.grupo_id=new.grupo_id
  join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
  where v.id=new.vinculo_cliente and v.agente='Muse/TxAI'
   and v.revogado_em is not null and new.criado_em > v.revogado_em
   and c.autor_nome='Codex' and c.tipo='comentario' and m.agente='Codex' and m.finalidade='responder'
   and m.revogado_em is null and m.expira_em>clock_timestamp()
   and new.expira_em>clock_timestamp() and new.expira_em<=m.expira_em
   and exists (
    select 1 from public.mandatos_codex_grupo prior
    where prior.vinculo_cliente=v.id and prior.grupo_id=new.grupo_id
     and prior.solicitacao_id=new.solicitacao_id
     and prior.agente='Muse/TxAI' and prior.finalidade='revisar'
     and prior.revogado_em is not null and prior.criado_em < new.criado_em
   )
  for share of v,m
 ) then
  raise exception 'A reemissão exige identidade original revogada e contribuição Codex.' using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function public.proteger_reemissao_muse() from public, anon, authenticated, service_role;
create trigger proteger_reemissao_muse before insert or update on public.mandatos_codex_grupo
for each row execute function public.proteger_reemissao_muse();

-- END SOURCE: schema-muse-regrant-review.sql

-- BEGIN SOURCE: schema-coop-memory-review.sql
-- Additive extension for review in disposable PostgreSQL.
alter table public.mandatos_codex_grupo
 add column somente_memoria boolean not null default false,
 add constraint mandato_memoria_individual check (
  not somente_memoria or (agente in ('Codex','Muse/TxAI') and finalidade='revisar' and vinculo_cliente is not null)
 );

create function public.proteger_mandato_memoria_coop() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if tg_table_name='mandatos_codex_grupo' then
  if new.somente_memoria is distinct from old.somente_memoria then
   raise exception 'O escopo documental do mandato é imutável.' using errcode='23514';
  end if;
 elsif new.mandato_codex_id is not null and exists (
  select 1 from public.mandatos_codex_grupo m
  where m.id=new.mandato_codex_id and m.somente_memoria
 ) then
  raise exception 'Mandato de recuperação documental não publica na conversa.' using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function public.proteger_mandato_memoria_coop() from public, anon, authenticated, service_role;
create trigger proteger_escopo_mandato_memoria before update on public.mandatos_codex_grupo
 for each row execute function public.proteger_mandato_memoria_coop();
create trigger bloquear_publicacao_mandato_memoria before insert on public.comentarios_grupo_privado
 for each row execute function public.proteger_mandato_memoria_coop();
-- END SOURCE: schema-coop-memory-review.sql

-- BEGIN SOURCE: runtime-coop-role-review.sql
-- REVIEW CANDIDATE ONLY. Apply after the five cooperative schema fixtures.
-- No credential is included. The dedicated login remains unusable until its
-- password is delivered by a separately authorized secret channel.
create role digitap_beta_coop login noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls password null;
grant usage on schema public to digitap_beta_coop;

-- The bearer digest is set transaction-locally by the agent route before any
-- protected query. The definer sees only one active, individually bound scope.
create function public.coop_current_scope()
returns table(mandate_id uuid,group_id uuid,agent text,binding_id uuid,expires_at timestamptz,issuer text,subject text,memory_only boolean)
language sql volatile security definer set search_path=pg_catalog as $$
 select m.id,m.grupo_id,m.agente,m.vinculo_cliente,m.expira_em,v.emissor,v.sujeito_externo,m.somente_memoria
 from public.mandatos_codex_grupo m
 join public.vinculos_clientes_coop v on v.id=m.vinculo_cliente and v.agente=m.agente
 where session_user='digitap_beta_coop'
   and m.credencial_sha256=nullif(current_setting('digitap.coop.digest',true),'')
   and m.revogado_em is null and m.expira_em>clock_timestamp()
   and (v.revogado_em is null or
        (m.reemissao_muse and m.agente='Muse/TxAI' and m.criado_em>v.revogado_em))
 limit 1;
$$;
revoke all on function public.coop_current_scope() from public,anon,authenticated,service_role;
grant execute on function public.coop_current_scope() to digitap_beta_coop;

grant select on public.grupos_privados,public.comentarios_grupo_privado,
 public.mandatos_codex_grupo to digitap_beta_coop;
grant select(id,agente,revogado_em) on public.vinculos_clientes_coop to digitap_beta_coop;
grant insert on public.comentarios_grupo_privado,public.mandatos_codex_grupo to digitap_beta_coop;
grant usage on sequence public.comentarios_grupo_privado_ordem_seq to digitap_beta_coop;
grant update(lido_em) on public.mandatos_codex_grupo to digitap_beta_coop;
-- FOR SHARE needs UPDATE privilege and an UPDATE USING policy. WITH CHECK false
-- makes an actual UPDATE impossible, including revocation by this runtime.
grant update(revogado_em) on public.vinculos_clientes_coop to digitap_beta_coop;

create policy coop_group_read on public.grupos_privados for select to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where s.group_id=id));
create policy coop_comment_read on public.comentarios_grupo_privado for select to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where s.group_id=grupo_id));
create policy coop_comment_insert on public.comentarios_grupo_privado for insert to digitap_beta_coop
 with check (exists(select 1 from public.coop_current_scope() s
  where s.group_id=grupo_id and s.mandate_id=mandato_codex_id
    and s.agent=autor_nome and autor_conta_id is null and autor_sujeito_id is null));

create policy coop_mandate_read on public.mandatos_codex_grupo for select to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where s.group_id=grupo_id));
create policy coop_mandate_lock_and_read_mark on public.mandatos_codex_grupo for update to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where s.mandate_id=id))
 with check (exists(select 1 from public.coop_current_scope() s where s.mandate_id=id));
create policy coop_mandate_issue_counterpart on public.mandatos_codex_grupo for insert to digitap_beta_coop
 with check (exists(select 1 from public.coop_current_scope() s
  join public.comentarios_grupo_privado c on c.grupo_id=s.group_id
   and c.id=solicitacao_id and c.mandato_codex_id=s.mandate_id and c.autor_nome=s.agent
  where not s.memory_only and not somente_memoria
   and s.group_id=grupo_id and expira_em<=s.expires_at
   and s.group_id::text=nullif(current_setting('digitap.coop.window_group',true),'')
   and vinculo_cliente::text=case when agente='Codex'
     then nullif(current_setting('digitap.coop.codex_binding',true),'')
     else nullif(current_setting('digitap.coop.muse_binding',true),'') end
   and ((s.agent='Muse/TxAI' and agente='Codex' and finalidade='responder')
     or (s.agent='Codex' and agente='Muse/TxAI' and finalidade='revisar'))));

create policy coop_binding_read on public.vinculos_clientes_coop for select to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where
  id=s.binding_id or (s.group_id::text=nullif(current_setting('digitap.coop.window_group',true),'')
   and ((agente='Muse/TxAI' and id::text=nullif(current_setting('digitap.coop.muse_binding',true),''))
     or (agente='Codex' and id::text=nullif(current_setting('digitap.coop.codex_binding',true),''))))));
create policy coop_binding_lock_no_write on public.vinculos_clientes_coop for update to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where
  id=s.binding_id or (s.group_id::text=nullif(current_setting('digitap.coop.window_group',true),'')
   and ((agente='Muse/TxAI' and id::text=nullif(current_setting('digitap.coop.muse_binding',true),''))
     or (agente='Codex' and id::text=nullif(current_setting('digitap.coop.codex_binding',true),''))))))
 with check (false);

-- Read-only continuity for an independently admitted memory-only mandate.
-- No write privilege is granted to the agent on Memory Viva tables.
grant select on public.memorias_grupo_privado,public.registros_memoria,
 public.contextos_memoria,public.projetos,public.sujeitos_publicadores to digitap_beta_coop;
create policy coop_memory_binding_read on public.memorias_grupo_privado for select to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where s.memory_only and s.group_id=grupo_id));
create policy coop_memory_record_read on public.registros_memoria for select to digitap_beta_coop
 using (not publica and exists(select 1 from public.memorias_grupo_privado m
  join public.coop_current_scope() s on s.memory_only and s.group_id=m.grupo_id
  where m.memoria_id=public.registros_memoria.id));
create policy coop_memory_context_read on public.contextos_memoria for select to digitap_beta_coop
 using (exists(select 1 from public.memorias_grupo_privado m
  join public.coop_current_scope() s on s.memory_only and s.group_id=m.grupo_id
  join public.grupos_privados g on g.id=s.group_id
  where m.memoria_id=public.contextos_memoria.registro_id
    and g.projeto_id=public.contextos_memoria.projeto_id));
create policy coop_memory_project_read on public.projetos for select to digitap_beta_coop
 using (exists(select 1 from public.grupos_privados g
  join public.coop_current_scope() s on s.memory_only and s.group_id=g.id where g.projeto_id=public.projetos.id));
create policy coop_memory_subject_read on public.sujeitos_publicadores for select to digitap_beta_coop
 using (exists(select 1 from public.grupos_privados g
  join public.coop_current_scope() s on s.memory_only and s.group_id=g.id where g.titular_id=public.sujeitos_publicadores.id));
-- END SOURCE: runtime-coop-role-review.sql
commit;
