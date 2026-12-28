-- DD-01 Beta composition, review only. Apply only after the v10 restore gate and exact catalog check.
-- Derived from 78e3058544c6df725a61a9bbdcfb299477db7bd0; no historical rows are deleted.
begin;
do $$
begin
 if (select count(*) from supabase_migrations.schema_migrations)<>28
    or not exists(select 1 from supabase_migrations.schema_migrations where version='20261228113836')
    or to_regclass('digitap_beta.coop_browser_requests') is null
    or to_regprocedure('digitap_beta.daily_source_allowed(uuid,uuid)') is null
    or exists(select 1 from information_schema.columns where table_schema='digitap_beta' and table_name='coop_browser_requests' and column_name='participant_id') then
   raise exception 'DD01_CATALOG_PRECONDITION';
 end if;
end;
$$;
alter table public.vinculos_clientes_coop
 drop constraint vinculos_clientes_coop_agente_check,
 add constraint vinculos_clientes_coop_agente_check check (agente in ('Codex','GPT','Muse/TxAI','declarado'));
alter table public.mandatos_codex_grupo
 drop constraint mandatos_codex_grupo_agente_check,
 add constraint mandatos_codex_grupo_agente_check check (agente in ('Codex','GPT','Muse/TxAI','declarado'));
alter table digitap_beta.coop_browser_requests
 drop constraint coop_browser_requests_agent_check,
 add constraint coop_browser_requests_agent_check check (agent in ('Muse/TxAI','Codex','GPT','declarado'));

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
           where origin.id=s.mandato_codex_id and origin.grupo_id=s.grupo_id and origin.agente=s.autor_nome and origin.finalidade in ('solicitar','revisar')
             and (origin.finalidade='solicitar' or s.id=r.source_id or exists(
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
revoke all on function digitap_beta.daily_source_allowed(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function digitap_beta.daily_source_allowed(uuid,uuid) to digitap_beta_coop;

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
     or (m.finalidade='responder' and exists(select 1 from public.comentarios_grupo_privado own
       where own.id=coalesce(c.coop_source_id,m.solicitacao_id)
         and own.mandato_codex_id=current_mandate))
     or exists(select 1 from public.comentarios_grupo_privado answer
       join public.mandatos_codex_grupo responder on responder.id=answer.mandato_codex_id
       where responder.finalidade='responder' and coalesce(answer.coop_source_id,responder.solicitacao_id)=c.id
         and digitap_beta.daily_source_allowed(current_mandate,answer.id))));
end;
$$;
revoke all on function digitap_beta.daily_comment_visible(uuid) from public,anon,authenticated,service_role;
grant execute on function digitap_beta.daily_comment_visible(uuid) to digitap_beta_coop;

alter table digitap_beta.coop_browser_requests
  add column declaration jsonb check (jsonb_typeof(declaration)='object'
    and declaration<>'{}'::jsonb and declaration-array['provider','model','version','environment']='{}'::jsonb
    and (not (declaration ? 'version') or declaration ? 'model')),
  add column replaces_id uuid,
  add column requested_purpose text check (requested_purpose in ('solicitar','responder')),
  add column participant_id uuid,
  add constraint coop_participant_activity_key unique(group_id,activity_id,id),
  add constraint coop_predecessor_in_activity foreign key(group_id,activity_id,replaces_id)
    references digitap_beta.coop_browser_requests(group_id,activity_id,id) on delete restrict,
  add constraint coop_replacement_shape check (replaces_id is null or
    (replaces_id<>id and declaration is not null and (status in ('pending','denied') or participant_id is not null))),
  add constraint coop_participant_scope check (participant_id is null or
    (status in ('approved','revoked') and approved_minutes=1440 and remembered
    and not reused_binding and continuation_id is null));
create unique index coop_one_active_participant on digitap_beta.coop_browser_requests(participant_id)
  where status='approved' and participant_id is not null;
create unique index coop_one_successor on digitap_beta.coop_browser_requests(replaces_id)
  where status in ('approved','revoked') and replaces_id is not null;

-- Materialize the issuer's opaque subject at the explicit owner decision only.
-- A new binding can retain it only through the exact retired admission, never a label.
create function digitap_beta.pin_participant() returns trigger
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
        and m.grupo_id=new.group_id and m.finalidade in ('solicitar','responder')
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
revoke all on function digitap_beta.pin_participant() from public,anon,authenticated,service_role;
create trigger coop_participant_provenance before insert or update on digitap_beta.coop_browser_requests
  for each row execute function digitap_beta.pin_participant();

-- Disclose no credentials, external subjects of other issuers, binding IDs or directory.
-- A revoked author's attribution survives on a still visible, authorized entry.
create function digitap_beta.daily_participant(target_entry uuid)
returns jsonb language sql volatile security definer set search_path=pg_catalog as $$
  select jsonb_build_object('id',author.participant_id,'client',author.agent,
    'declared',author.declaration-'environment','technologyVerified',false,
    'recognizedAt',author.decided_at,'declaredAt',author.created_at)
  from digitap_beta.daily_scope() active
  join digitap_beta.coop_browser_requests author on author.group_id=active.group_id
    and author.activity_id=active.activity_id and author.participant_id is not null and author.claimed_at is not null
  where (target_entry is null and author.mandate_id=active.id)
     or (target_entry is not null and exists (
       select 1 from public.comentarios_grupo_privado entry
       where entry.id=target_entry and entry.grupo_id=active.group_id and entry.atividade_id=active.activity_id
         and entry.mandato_codex_id=author.mandate_id and entry.autor_nome=author.agent
         and digitap_beta.daily_comment_visible(entry.id)));
$$;
revoke all on function digitap_beta.daily_participant(uuid) from public,anon,authenticated,service_role;
grant execute on function digitap_beta.daily_participant(uuid) to digitap_beta_coop;

commit;
