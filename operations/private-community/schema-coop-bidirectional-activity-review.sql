-- REVIEW ONLY. Explicit activity-purpose extension after schema-coop-dd01-beta-review.sql.
-- No grant from labels, legacy mandates, or client-side declarations. Do not apply hosted without approval.
begin;
alter table public.mandatos_codex_grupo drop constraint mandatos_codex_grupo_finalidade_check;
alter table public.mandatos_codex_grupo add constraint mandatos_codex_grupo_finalidade_check
  check (finalidade in ('responder','revisar','solicitar','cooperar'));
alter table digitap_beta.coop_browser_requests drop constraint coop_browser_requests_requested_purpose_check;
alter table digitap_beta.coop_browser_requests add constraint coop_browser_requests_requested_purpose_check
  check (requested_purpose in ('solicitar','responder','cooperar'));
create or replace function digitap_beta.daily_source_allowed(target_mandate uuid,target_source uuid)
returns boolean language sql volatile security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.coop_current_scope() active
   join public.mandatos_codex_grupo m on m.id=active.mandate_id and m.id=target_mandate
   join digitap_beta.coop_browser_requests r on r.mandate_id=m.id
   join public.grupos_privados g on g.id=m.grupo_id
   join public.comentarios_grupo_privado s on s.id=target_source and s.grupo_id=m.grupo_id
   where session_user='digitap_beta_coop' and r.status='approved' and r.claimed_at is not null
     and r.approved_minutes=1440 and r.remembered and r.binding_id=m.vinculo_cliente
     and r.group_id=m.grupo_id and r.activity_id=s.atividade_id and r.agent=m.agente
     and m.solicitacao_id=coalesce(r.continuation_id,r.source_id)
     and s.tipo='comentario'
     -- A human source referenced by an admission is consent, not executable work.
     -- Do not exclude an agent contribution selected for legacy response approval.
     and not (s.mandato_codex_id is null and exists(
       select 1 from digitap_beta.coop_browser_requests consent
       where consent.source_id=s.id and consent.group_id=s.grupo_id
         and consent.activity_id=s.atividade_id))
     and (s.id=case when m.finalidade='revisar' then r.continuation_id else r.source_id end
       or s.criado_em>=r.decided_at)
     and ((m.finalidade in ('solicitar','revisar')
       and ((s.autor_sujeito_id=g.titular_id and s.mandato_codex_id is null)
         or (s.mandato_codex_id=m.id and s.coop_source_id is null)
         or (s.mandato_codex_id is not null and exists(
           select 1 from public.mandatos_codex_grupo responder
           join public.comentarios_grupo_privado own on own.id=coalesce(s.coop_source_id,responder.solicitacao_id)
           where responder.id=s.mandato_codex_id and responder.finalidade='responder' and responder.agente=s.autor_nome
             and (m.finalidade='solicitar' or responder.agente='Codex')
             and responder.grupo_id=m.grupo_id and own.mandato_codex_id=m.id))))
       or (m.finalidade='cooperar' and r.requested_purpose='cooperar'
         and s.mandato_codex_id is not null and (
           -- Own work remains recoverable; a new request never becomes consent.
           s.mandato_codex_id=m.id
           or (s.coop_source_id is not null and exists (
             select 1 from public.comentarios_grupo_privado own
             join public.mandatos_codex_grupo answer on answer.id=s.mandato_codex_id
             where own.id=s.coop_source_id and own.mandato_codex_id=m.id
               and answer.grupo_id=m.grupo_id and answer.agente=s.autor_nome
               and answer.finalidade in ('responder','cooperar')))
           or (s.coop_source_id is null and exists (
             select 1 from public.mandatos_codex_grupo origin
             join digitap_beta.coop_browser_requests origin_grant on origin_grant.mandate_id=origin.id
             where origin.id=s.mandato_codex_id and origin.grupo_id=m.grupo_id
               and origin.agente=s.autor_nome and origin.id<>m.id
               and origin.finalidade in ('solicitar','cooperar')
               and origin.revogado_em is null and origin.expira_em>clock_timestamp()
               and origin_grant.status='approved' and origin_grant.claimed_at is not null
               and origin_grant.activity_id=r.activity_id and origin_grant.group_id=r.group_id
               and origin_grant.approved_minutes=1440
               and origin_grant.requested_purpose=origin.finalidade))))
       or (m.finalidade='responder'
         and s.autor_sujeito_id=g.titular_id and s.mandato_codex_id is null
         and exists(select 1 from public.comentarios_grupo_privado consent
           where consent.id=r.source_id and consent.grupo_id=r.group_id
             and consent.atividade_id=r.activity_id and consent.tipo='comentario'
             and consent.autor_sujeito_id=g.titular_id and consent.mandato_codex_id is null))
       or (m.finalidade='responder' and s.mandato_codex_id is not null
         -- Peer reviews are results on an existing source, never new assignments.
         -- Preserve only a historical item the owner selected explicitly.
         and (s.id=r.source_id or s.coop_source_id is null)
         and exists(select 1 from public.mandatos_codex_grupo origin
           where origin.id=s.mandato_codex_id and origin.grupo_id=s.grupo_id and origin.agente=s.autor_nome and origin.finalidade in ('solicitar','revisar','cooperar')
             and (origin.finalidade in ('solicitar','cooperar') or s.id=r.source_id or exists(
               select 1 from digitap_beta.coop_browser_requests daily
               where daily.mandate_id=origin.id and daily.approved_minutes=1440 and daily.claimed_at is not null))
             and ((m.agente='Codex' and origin.agente in ('GPT','Muse/TxAI'))
               or exists(select 1 from public.comentarios_grupo_privado consent
                 where consent.id=r.source_id and consent.pedido_id=r.id
                   and consent.grupo_id=r.group_id and consent.atividade_id=r.activity_id
                   and consent.autor_sujeito_id=g.titular_id and consent.mandato_codex_id is null))))
       or (m.finalidade='revisar' and s.id=r.continuation_id and m.agente in ('GPT','Muse/TxAI') and s.autor_nome='Codex'
         and exists(select 1 from public.mandatos_codex_grupo origin
           join public.comentarios_grupo_privado request on request.grupo_id=origin.grupo_id
             and request.id=coalesce(s.coop_source_id,origin.solicitacao_id)
           where origin.id=s.mandato_codex_id and origin.grupo_id=s.grupo_id and origin.agente='Codex'
             and request.autor_nome=m.agente and request.atividade_id=r.activity_id))));
$$;
create or replace function digitap_beta.daily_comment_visible(target uuid)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog as $$
declare current_mandate uuid; daily boolean;
begin
 select s.mandate_id into current_mandate from public.coop_current_scope() s;
 if current_mandate is null then return false; end if;
 select exists(select 1 from digitap_beta.coop_browser_requests r
   where r.mandate_id=current_mandate and r.approved_minutes=1440) into daily;
 if not daily then return true; end if;
 return digitap_beta.daily_source_allowed(current_mandate,target) or exists(
   select 1 from public.comentarios_grupo_privado c
   join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
   where c.id=target and (m.id=current_mandate
     or (m.finalidade in ('responder','cooperar') and exists(select 1 from public.comentarios_grupo_privado own
       where own.id=coalesce(c.coop_source_id,m.solicitacao_id)
         and own.mandato_codex_id=current_mandate))
     or exists(select 1 from public.comentarios_grupo_privado answer
       join public.mandatos_codex_grupo responder on responder.id=answer.mandato_codex_id
       where responder.finalidade in ('responder','cooperar') and coalesce(answer.coop_source_id,responder.solicitacao_id)=c.id
         and digitap_beta.daily_source_allowed(current_mandate,answer.id))));
end;
$$;
create or replace function digitap_beta.pin_participant() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
declare participant uuid;
begin
  if tg_op='INSERT' then
    if exists(select 1 from jsonb_each(new.declaration) item
      where jsonb_typeof(item.value)<>'string' or (item.value #>> '{}') !~ '^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,63}$') then
      raise exception 'INVALID_TECHNOLOGY_LABEL' using errcode='23514';
    end if;
    if new.participant_id is not null or new.replaces_id is not null and new.status<>'pending' then
      raise exception 'PARTICIPANT_DECISION_REQUIRED' using errcode='23514';
    end if;
    return new;
  end if;
  if (new.declaration,new.replaces_id,new.participant_id,new.requested_purpose)
      is distinct from (old.declaration,old.replaces_id,old.participant_id,old.requested_purpose)
    or (old.participant_id is not null and
      (new.id,new.agent,new.group_id,new.activity_id,new.binding_id,new.mandate_id,new.source_id,
       new.session_digest,new.decided_at,new.decided_by)
      is distinct from
      (old.id,old.agent,old.group_id,old.activity_id,old.binding_id,old.mandate_id,old.source_id,
       old.session_digest,old.decided_at,old.decided_by)) then
    raise exception 'IMMUTABLE_PARTICIPANT_PROVENANCE' using errcode='23514';
  end if;
  if old.status='pending' and new.status='approved' and new.approved_minutes=1440 and not new.reused_binding then
    select v.sujeito_externo::uuid into participant
      from public.vinculos_clientes_coop v
      join public.mandatos_codex_grupo m on m.vinculo_cliente=v.id and m.agente=v.agente
      join public.comentarios_grupo_privado consent on consent.id=m.solicitacao_id and consent.grupo_id=m.grupo_id
      join public.grupos_privados g on g.id=consent.grupo_id
      where v.emissor='digitap-owner-attested-relation-v1' and v.revogado_em is null
        and v.id=new.binding_id and v.agente=new.agent and m.id=new.mandate_id
        and m.grupo_id=new.group_id and m.finalidade in ('solicitar','responder','cooperar')
        and (new.requested_purpose is null or new.requested_purpose=m.finalidade)
        and consent.id=new.source_id and consent.pedido_id=new.id and consent.atividade_id=new.activity_id
        and consent.autor_sujeito_id=g.titular_id and consent.mandato_codex_id is null;
    if new.replaces_id is not null then
      if participant is null then raise exception 'PARTICIPANT_CONSENT_REQUIRED' using errcode='23514'; end if;
      select prior.participant_id into participant
        from digitap_beta.coop_browser_requests prior
        join public.vinculos_clientes_coop v on v.id=prior.binding_id
        join public.mandatos_codex_grupo m on m.id=prior.mandate_id and m.vinculo_cliente=v.id
        where prior.id=new.replaces_id and prior.status='revoked' and prior.claimed_at is not null
          and prior.decided_by=new.decided_by and prior.binding_id<>new.binding_id
          and prior.group_id=new.group_id and prior.activity_id=new.activity_id
          and v.revogado_em is not null and m.revogado_em is not null
          and m.expira_em>clock_timestamp() and prior.decided_at+interval '24 hours'>clock_timestamp();
      if participant is null then raise exception 'PARTICIPANT_PREDECESSOR_INVALID' using errcode='23514'; end if;
    end if;
    new.participant_id:=participant;
  end if;
  if new.requested_purpose is not null and new.status='approved' and new.participant_id is null then
    raise exception 'PARTICIPANT_PURPOSE_MISMATCH' using errcode='23514';
  end if;
  return new;
end;
$$;
create or replace function digitap_beta.check_daily_result() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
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
