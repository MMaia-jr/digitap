-- Prepared for review only: requires explicit authorization and scratch SQL
-- verification before any application. Application purge remains in place.
-- No new retention policy: erase only the copied idea text on source deletion.
begin;

create function public.erase_idea_origin_snapshot()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  event record;
  metadata jsonb;
begin
  for event in
    select e.id, e.justificativa_restrita
    from public.eventos_editoriais e
    join public.contas_acesso c on e.executada_por_conta_id = c.id
    where c.auth_user_id = old.owner_id
      and e.objeto_tipo = 'atividade'
      and e.acao = 'atividade_criada_de_ideia'
    for update of e
  loop
    begin
      metadata := event.justificativa_restrita::jsonb;
    exception when data_exception then
      continue;
    end;
    if jsonb_typeof(metadata) = 'object'
      and metadata->>'tipo' = 'conversao-ideia.v1'
      and lower(metadata->>'idea_id') = old.id::text
      and metadata ? 'origin_snapshot'
    then
      update public.eventos_editoriais
      set justificativa_restrita = (metadata - 'origin_snapshot')::text
      where id = event.id;
    end if;
  end loop;
  return old;
end;
$$;

revoke all on function public.erase_idea_origin_snapshot() from public, anon, authenticated;

create trigger erase_idea_origin_snapshot_after_delete
after delete on public.ideias_privadas
for each row execute function public.erase_idea_origin_snapshot();

commit;
