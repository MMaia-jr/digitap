-- Local candidate after activity admission. No new login, account or custody.
begin;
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
