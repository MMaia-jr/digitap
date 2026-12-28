-- REVIEW ONLY. Parent authorization for multiple task mandates in one activity.
-- Does not issue task mandates or change hosted state by itself.
begin;
create table digitap_beta.coop_daily_authorities (
  id uuid primary key default gen_random_uuid(),
  binding_id uuid not null references public.vinculos_clientes_coop(id) on delete restrict,
  group_id uuid not null references public.grupos_privados(id) on delete restrict,
  activity_id uuid not null references public.atividades(id) on delete restrict,
  agent text not null check (agent in ('GPT','Codex','Muse/TxAI')),
  purpose text not null check (purpose in ('solicitar','responder','revisar')),
  consent_request_id uuid not null references digitap_beta.coop_browser_requests(id) on delete restrict,
  approved_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  check (expires_at > approved_at and expires_at <= approved_at + interval '24 hours'),
  unique(id,binding_id,group_id,activity_id,agent,purpose)
);
create function digitap_beta.check_daily_parent() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
declare source_ok boolean;
begin
  if tg_op='UPDATE' then
    if (new.id,new.binding_id,new.group_id,new.activity_id,new.agent,new.purpose,
        new.consent_request_id,new.approved_at,new.expires_at)
       is distinct from
       (old.id,old.binding_id,old.group_id,old.activity_id,old.agent,old.purpose,
        old.consent_request_id,old.approved_at,old.expires_at)
       or (old.revoked_at is not null and new.revoked_at is distinct from old.revoked_at) then
      raise exception 'DAILY_PARENT_IMMUTABLE' using errcode='23514';
    end if;
    return new;
  end if;
  select exists(select 1 from digitap_beta.coop_browser_requests r
    join public.vinculos_clientes_coop v on v.id=r.binding_id and v.agente=r.agent
    join public.comentarios_grupo_privado c on c.id=r.source_id and c.grupo_id=r.group_id
    join public.grupos_privados g on g.id=r.group_id
    where r.id=new.consent_request_id and r.status='approved' and r.claimed_at is not null
      and r.remembered and r.approved_minutes=1440 and r.binding_id=new.binding_id
      and r.group_id=new.group_id and r.activity_id=new.activity_id and r.agent=new.agent
      and r.source_id=c.id and new.purpose=case when r.agent='Codex' then 'responder' when r.continuation_id is null then 'solicitar' else 'revisar' end
      and c.atividade_id=new.activity_id and c.tipo='comentario'
      and ((new.purpose='responder' and c.autor_nome in ('GPT','Muse/TxAI')
        and exists(select 1 from public.mandatos_codex_grupo origin
          where origin.id=c.mandato_codex_id and origin.grupo_id=c.grupo_id
            and origin.agente=c.autor_nome))
        or (new.purpose<>'responder' and c.mandato_codex_id is null
          and c.autor_sujeito_id=g.titular_id))
      and v.revogado_em is null
      and r.decided_at=new.approved_at and new.expires_at=r.decided_at+interval '24 hours')
    into source_ok;
  if not source_ok then raise exception 'DAILY_PARENT_CONSENT_DENIED' using errcode='42501'; end if;
  return new;
end;
$$;
create trigger coop_daily_parent_guard before insert or update on digitap_beta.coop_daily_authorities
 for each row execute function digitap_beta.check_daily_parent();
revoke all on function digitap_beta.check_daily_parent() from public,anon,authenticated,service_role;

create index coop_daily_authority_active on digitap_beta.coop_daily_authorities
  (binding_id,group_id,activity_id,agent,purpose,expires_at) where revoked_at is null;
alter table public.mandatos_codex_grupo
  add column autoridade_diaria_id uuid references digitap_beta.coop_daily_authorities(id) on delete restrict;
create index coop_child_by_daily_authority on public.mandatos_codex_grupo(autoridade_diaria_id)
  where autoridade_diaria_id is not null;

create function digitap_beta.check_daily_child_mandate() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare a digitap_beta.coop_daily_authorities%rowtype; task_activity uuid;
  source_agent text; source_owner uuid; source_mandate uuid; source_created timestamptz;
  consent_source uuid; consent_continuation uuid; consent_ok boolean;
begin
  if new.autoridade_diaria_id is null then return new; end if;
  select * into a from digitap_beta.coop_daily_authorities
   where id=new.autoridade_diaria_id for share;
  select c.atividade_id,c.autor_nome,c.autor_sujeito_id,c.mandato_codex_id,c.criado_em
    into task_activity,source_agent,source_owner,source_mandate,source_created
    from public.comentarios_grupo_privado c
   where c.grupo_id=new.grupo_id and c.id=new.solicitacao_id and c.tipo='comentario';
  select r.source_id,r.continuation_id,(r.status='approved' and r.claimed_at is not null)
    into consent_source,consent_continuation,consent_ok
    from digitap_beta.coop_browser_requests r where r.id=a.consent_request_id for share;
  if not found or a.id is null or a.revoked_at is not null or a.expires_at<=clock_timestamp()
     or a.group_id<>new.grupo_id or a.activity_id is distinct from task_activity
     or a.agent<>new.agente or a.purpose<>new.finalidade or a.binding_id is distinct from new.vinculo_cliente
     or new.expira_em>a.expires_at or consent_ok is not true
     or not (new.solicitacao_id=case when new.finalidade='revisar' then consent_continuation else consent_source end
       or source_created>=a.approved_at)
     or not exists(
       select 1 from public.grupos_privados g where g.id=new.grupo_id and (
         (new.finalidade='solicitar' and source_owner=g.titular_id and source_mandate is null)
         or (new.finalidade='responder' and source_agent in ('GPT','Muse/TxAI') and exists(
             select 1 from public.mandatos_codex_grupo origin where origin.id=source_mandate
               and origin.agente=source_agent and origin.grupo_id=new.grupo_id))
         or (new.finalidade='revisar' and source_agent='Codex' and source_mandate is not null
           and new.agente<>source_agent and exists(select 1 from public.mandatos_codex_grupo origin
             where origin.id=source_mandate and origin.agente='Codex' and origin.grupo_id=new.grupo_id))
       )) then
    raise exception 'DAILY_AUTHORITY_SCOPE_DENIED' using errcode='42501';
  end if;
  return new;
end;
$$;
create function digitap_beta.prevent_daily_child_rebind() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if new.autoridade_diaria_id is distinct from old.autoridade_diaria_id and not (
   old.autoridade_diaria_id is null and new.autoridade_diaria_id is not null
   and exists(select 1 from digitap_beta.coop_daily_authorities a
     join digitap_beta.coop_browser_requests r on r.id=a.consent_request_id
     where a.id=new.autoridade_diaria_id and r.mandate_id=old.id
       and r.claimed_at is not null
       and r.binding_id=old.vinculo_cliente and r.group_id=old.grupo_id
       and r.agent=old.agente)
 ) then
   raise exception 'DAILY_CHILD_IMMUTABLE' using errcode='23514';
 end if;
 return new;
end;
$$;
create trigger coop_daily_child_immutable before update on public.mandatos_codex_grupo
 for each row execute function digitap_beta.prevent_daily_child_rebind();
revoke all on function digitap_beta.prevent_daily_child_rebind() from public,anon,authenticated,service_role;
create trigger coop_daily_child_scope before insert or update of autoridade_diaria_id on public.mandatos_codex_grupo
 for each row execute function digitap_beta.check_daily_child_mandate();
revoke all on function digitap_beta.check_daily_child_mandate() from public,anon,authenticated,service_role;

-- The restricted agent role can ask only whether its exact child still has
-- active parent authority. The lock serializes every operation with revocation.
create function digitap_beta.daily_authority_active(
  parent_id uuid, binding uuid, grp uuid, activity uuid, agent_name text, purpose_name text)
returns boolean language sql security definer set search_path=pg_catalog as $$
  select exists(select 1 from digitap_beta.coop_daily_authorities a
    join digitap_beta.coop_browser_requests r on r.id=a.consent_request_id
    join public.vinculos_clientes_coop v on v.id=a.binding_id
    where a.id=parent_id and a.binding_id=binding and a.group_id=grp
      and a.activity_id=activity and a.agent=agent_name and a.purpose=purpose_name
      and a.revoked_at is null and a.expires_at>clock_timestamp()
      and r.status='approved' and r.claimed_at is not null and r.binding_id=a.binding_id
      and r.decided_at=a.approved_at and r.approved_minutes=1440 and r.remembered
      and v.revogado_em is null
    for share of a,r,v)
$$;
revoke all on function digitap_beta.daily_authority_active(uuid,uuid,uuid,uuid,text,text)
  from public,anon,authenticated,service_role;
grant execute on function digitap_beta.daily_authority_active(uuid,uuid,uuid,uuid,text,text)
  to digitap_beta_coop;
grant usage on schema digitap_beta to digitap_beta_coop;

-- Keep the existing RLS scope predicate exact, including for direct SQL by
-- the restricted role. Revocation of a parent therefore closes its children.
create or replace function public.coop_current_scope()
returns table(mandate_id uuid,group_id uuid,agent text,binding_id uuid,expires_at timestamptz,issuer text,subject text,memory_only boolean)
language sql volatile security definer set search_path=pg_catalog as $$
 select m.id,m.grupo_id,m.agente,m.vinculo_cliente,m.expira_em,v.emissor,v.sujeito_externo,m.somente_memoria
 from public.mandatos_codex_grupo m
 join public.vinculos_clientes_coop v on v.id=m.vinculo_cliente and v.agente=m.agente
 join public.comentarios_grupo_privado c on c.id=m.solicitacao_id and c.grupo_id=m.grupo_id
 where session_user='digitap_beta_coop'
   and m.credencial_sha256=nullif(current_setting('digitap.coop.digest',true),'')
   and m.revogado_em is null and m.expira_em>clock_timestamp()
   and (v.revogado_em is null or
        (m.reemissao_muse and m.agente='Muse/TxAI' and m.criado_em>v.revogado_em))
   and (m.autoridade_diaria_id is null or digitap_beta.daily_authority_active(
     m.autoridade_diaria_id,m.vinculo_cliente,m.grupo_id,c.atividade_id,m.agente,m.finalidade))
 limit 1;
$$;

alter table digitap_beta.coop_daily_authorities enable row level security;
revoke all on digitap_beta.coop_daily_authorities from public,anon,authenticated,service_role;
commit;
