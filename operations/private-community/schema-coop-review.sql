-- Local qualification only. Apply after schema-codex-review.sql in the disposable fixture.
begin;

-- Provision only after the external connector proves control of the issuer/subject.
create table public.vinculos_clientes_coop (
 id uuid primary key default gen_random_uuid(),
 agente text not null check (agente in ('Codex','GPT','Muse/TxAI','declarado')),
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
 add column agente text not null default 'Codex' check (agente in ('Codex','GPT','Muse/TxAI','declarado')),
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

commit;
