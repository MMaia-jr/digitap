-- Additive extension for review in disposable PostgreSQL.
begin;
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
commit;
