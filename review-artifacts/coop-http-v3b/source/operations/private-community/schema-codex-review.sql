-- Draft for a disposable PostgreSQL database. Beta requires specific authorization.
begin;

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
    and autor_nome='Codex' and tipo='comentario' and atividade_id is null)
 );

commit;
