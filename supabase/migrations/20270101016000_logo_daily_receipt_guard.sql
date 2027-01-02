-- Qualify only after the existing daily and bidirectional activity schema.
begin;
alter table digitap_beta.ale_local_response
 add column result_commit text check (result_commit is null or (result_commit ~ '^[0-9a-f]{40}$' and attempt_id is not null));

create or replace function digitap_beta.check_daily_result() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 -- PNG receipt authority comes from the exact reservation. The operation
 -- records result_commit immediately before INSERT in this same transaction.
 -- The restricted caller role cannot update result_commit directly.
 if new.tipo='comentario' and new.autor_nome='declarado'
   and new.pedido_id=new.coop_source_id and exists (
     select 1 from digitap_beta.daily_scope() scope
     join digitap_beta.ale_local_response r on r.mandate_id=scope.id
       and r.group_id=scope.group_id and r.activity_id=scope.activity_id
     join digitap_beta.logo_request_attachment a on a.source_id=r.source_id
       and a.activity_id=r.activity_id and a.owner_id=r.owner_id
       and a.base_commit=r.base_commit and a.sha256=r.source_sha
     where scope.id=new.mandato_codex_id and scope.agent='declarado' and scope.purpose='responder'
       and r.group_id=new.grupo_id and r.activity_id=new.atividade_id
       and r.source_id=new.coop_source_id and r.executor='png' and r.attempt_id is not null
       and r.revoked_at is null and least(r.expires_at,scope.expires_at)>clock_timestamp()
       and r.result_commit=new.evidencia_commit) then return new; end if;
 if exists(select 1 from digitap_beta.coop_browser_requests r
   where r.mandate_id=new.mandato_codex_id and r.approved_minutes=1440) then
   if new.coop_source_id is null then
     if not exists(select 1 from digitap_beta.daily_scope() s
       where s.id=new.mandato_codex_id and s.purpose in ('solicitar','revisar','cooperar')
         and s.group_id=new.grupo_id and s.activity_id=new.atividade_id) then
       raise exception 'DAILY_REQUEST_SCOPE_DENIED' using errcode='42501';
     end if;
   elsif (exists(select 1 from digitap_beta.daily_scope() scope
       join public.comentarios_grupo_privado source on source.id=new.coop_source_id
       where scope.id=new.mandato_codex_id and scope.purpose='cooperar'
         and (source.mandato_codex_id=new.mandato_codex_id or source.coop_source_id is not null))
      or not digitap_beta.daily_source_allowed(new.mandato_codex_id,new.coop_source_id))
      or not exists(select 1 from digitap_beta.coop_daily_reads read
        where read.mandate_id=new.mandato_codex_id and read.source_id=new.coop_source_id)
      or new.pedido_id<>new.coop_source_id then
     raise exception 'DAILY_RESULT_SCOPE_DENIED' using errcode='42501';
   end if;
 elsif new.pedido_id is distinct from new.mandato_codex_id or new.coop_source_id is not null then
   raise exception 'LEGACY_RESULT_SCOPE_DENIED' using errcode='42501';
 end if;
 return new;
end;
$$;
commit;
