-- Rehearsal fragment. Invoked ONLY in the restored, offline cluster before its cleanup.
-- No hosted URL, ledger edits, business mutations or surviving test objects.
begin;
set local lock_timeout='2s';
set local statement_timeout='15s';
do $preflight$
begin
  if inet_server_addr() is not null or current_database()<>'postgres'
     or current_setting('listen_addresses')<>''
     or current_user<>'postgres'
     or (select count(*) from supabase_migrations.schema_migrations)<>29
     or (select max(version) from supabase_migrations.schema_migrations)<>'20261228233904'
     or (select count(*) from public.comentarios_grupo_privado)<130
     or to_regclass('digitap_beta.ale_execution_observations') is not null
     or to_regclass('digitap_beta.ale_local_response') is not null
     or to_regclass('digitap_beta.logo_request_attachment') is not null
     or to_regclass('public.operacoes_engenharia') is not null
     or to_regprocedure('digitap_beta.logo_daily_operation(uuid,uuid,text,uuid,text,text,text)') is not null
     or to_regprocedure('digitap_beta.stamp_ale_observation()') is not null
     or to_regclass('digitap_beta.coop_daily_reads') is null
     or to_regprocedure('digitap_beta.daily_scope()') is null
     or to_regprocedure('digitap_beta.daily_participant(uuid)') is null
     or to_regprocedure('digitap_beta.daily_source_allowed(uuid,uuid)') is null
     or not exists(select 1 from pg_attribute where attrelid='digitap_beta.coop_browser_requests'::regclass
        and attname='participant_id' and atttypid='uuid'::regtype and not attisdropped)
     or not exists(select 1 from pg_roles where rolname='digitap_beta_coop' and not rolsuper and not rolbypassrls)
  then raise exception 'DD01_RESTORE_SCOPE_MISMATCH'; end if;
end $preflight$;

-- 20270101013000_ale_local_response.sql sha256=034729eae7341643920a8591b237908aff092820da4f0f5a3508396e43121ee7
create table digitap_beta.ale_local_response (
  id uuid primary key default gen_random_uuid(),
  mandate_id uuid not null references public.mandatos_codex_grupo(id),
  source_id uuid not null unique references public.comentarios_grupo_privado(id),
  owner_id uuid not null,
  participant_id uuid not null,
  activity_id uuid not null,
  group_id uuid not null,
  source_sha text not null check (source_sha ~ '^[0-9a-f]{64}$'),
  base_commit text not null check (base_commit ~ '^[0-9a-f]{40}$'),
  executor text not null check (executor='llama-uds'),
  approved_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  attempt_id uuid unique,
  reserved_at timestamptz,
  check (expires_at > approved_at and expires_at <= approved_at + interval '24 hours'),
  check ((attempt_id is null) = (reserved_at is null))
);
alter table digitap_beta.ale_local_response enable row level security;
revoke all on digitap_beta.ale_local_response from public, anon, authenticated, digitap_beta_coop;
grant select, insert, update(revoked_at) on digitap_beta.ale_local_response to service_role;
grant select, update(attempt_id,reserved_at) on digitap_beta.ale_local_response to digitap_beta_coop;
create policy ale_read on digitap_beta.ale_local_response for select to digitap_beta_coop
using (exists (select 1 from digitap_beta.daily_scope() s
 where s.id=mandate_id and s.activity_id=ale_local_response.activity_id
 and s.group_id=ale_local_response.group_id and s.agent='declarado' and s.purpose='responder'
 and s.expires_at>clock_timestamp() and digitap_beta.daily_source_allowed(s.id,source_id)));
create policy ale_reserve on digitap_beta.ale_local_response for update to digitap_beta_coop
using (attempt_id is null and revoked_at is null and expires_at>clock_timestamp()
 and mandate_id in (select s.id from digitap_beta.daily_scope() s))
with check (attempt_id is not null and reserved_at is not null and revoked_at is null
 and expires_at>clock_timestamp() and mandate_id in (select s.id from digitap_beta.daily_scope() s));

-- 20270102120000_ale_response_executor_identifier.sql sha256=ac0f3b76a5e74dc5b126bffb57d831f89df89d6ede716a22a9a0d05123213006
alter table digitap_beta.ale_local_response
  drop constraint ale_local_response_executor_check,
  add constraint ale_local_response_executor_check check (executor in ('llama-uds','png') or executor ~ '^response:[a-z0-9][a-z0-9-]{0,47}$');

-- 20270102120100_ale_execution_observations.sql sha256=e6489f437e16dcd7c8afb951a427343120d9e2b1562336d411161e6c21d59399
create table digitap_beta.ale_execution_observations (
  mandate_id uuid not null,
  participant_id uuid not null,
  group_id uuid not null,
  activity_id uuid not null,
  source_id uuid not null,
  attempt_id uuid not null,
  sequence integer not null check(sequence between 1 and 64),
  phase text not null check(phase in ('RECEIVED','PREPARATION_REQUESTED','PREPARED','BLOCKED','FINISHED')),
  reported_at timestamptz not null default clock_timestamp(),
  retired_attempts uuid[] not null default '{}',
  primary key(mandate_id,source_id)
);
alter table digitap_beta.ale_execution_observations enable row level security;
alter table digitap_beta.ale_execution_observations force row level security;
revoke all on digitap_beta.ale_execution_observations from public,anon,authenticated,service_role;
grant select(mandate_id,participant_id,group_id,activity_id,source_id,attempt_id,sequence,phase,reported_at) on digitap_beta.ale_execution_observations to digitap_beta_coop;
grant insert(mandate_id,participant_id,group_id,activity_id,source_id,attempt_id,sequence,phase)
  on digitap_beta.ale_execution_observations to digitap_beta_coop;
grant update(attempt_id,sequence,phase) on digitap_beta.ale_execution_observations to digitap_beta_coop;
-- Server clock owns freshness; direct writes cannot supply reported_at.
create function digitap_beta.stamp_ale_observation() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  -- INSERT validation runs AFTER the conflict decision. An upsert also fires
  -- BEFORE INSERT for updates, including sequence > 1.
  if tg_op='INSERT' then
    if new.sequence<>1 or new.phase<>'RECEIVED' then
      raise exception 'OBSERVATION_INITIAL' using errcode='23514';
    end if;
    return new;
  end if;
  if new.attempt_id=old.attempt_id then
    if new.sequence=old.sequence and new.phase=old.phase then return null; end if;
    if new.sequence<=old.sequence or old.phase in ('FINISHED','BLOCKED')
       or new.phase='RECEIVED'
       or (new.phase='PREPARATION_REQUESTED' and old.phase='PREPARED') then
      return null;
    end if;
  else
    if new.sequence<>1 or new.phase<>'RECEIVED' or new.attempt_id=any(old.retired_attempts)
       or cardinality(old.retired_attempts)>=63
       or (old.phase not in ('FINISHED','BLOCKED') and old.reported_at>clock_timestamp()-interval '180 seconds') then
      return null;
    end if;
    new.retired_attempts := array_append(old.retired_attempts,old.attempt_id);
  end if;
  new.reported_at := clock_timestamp();
  return new;
end $$;
revoke all on function digitap_beta.stamp_ale_observation() from public,anon,authenticated,service_role;
grant execute on function digitap_beta.stamp_ale_observation() to digitap_beta_coop;
create trigger stamp_ale_observation before update
  on digitap_beta.ale_execution_observations for each row
  execute function digitap_beta.stamp_ale_observation();
create trigger initial_ale_observation after insert
  on digitap_beta.ale_execution_observations for each row
  execute function digitap_beta.stamp_ale_observation();
create policy observation_visible on digitap_beta.ale_execution_observations
  for select to digitap_beta_coop using (exists (
    select 1 from digitap_beta.daily_scope() s
    join public.mandatos_codex_grupo reporter on reporter.grupo_id=s.group_id
      and reporter.revogado_em is null
      and reporter.expira_em>clock_timestamp()
    where reporter.id=ale_execution_observations.mandate_id and s.group_id=ale_execution_observations.group_id and s.activity_id=ale_execution_observations.activity_id
      and digitap_beta.daily_source_allowed(s.id,ale_execution_observations.source_id)
  ));
-- Explicitly qualify outer row references in the ownership predicates.
create policy observation_own_insert on digitap_beta.ale_execution_observations
  for insert to digitap_beta_coop with check (exists (
    select 1 from digitap_beta.daily_scope() s
    where s.id=ale_execution_observations.mandate_id
    and s.group_id=ale_execution_observations.group_id
    and s.activity_id=ale_execution_observations.activity_id
    and s.purpose in ('responder','cooperar')
    and (digitap_beta.daily_participant(null)->>'id')::uuid=ale_execution_observations.participant_id
    and digitap_beta.daily_source_allowed(s.id,ale_execution_observations.source_id)
    and exists(select 1 from digitap_beta.coop_daily_reads r
      where r.mandate_id=s.id and r.source_id=ale_execution_observations.source_id)
  ));
create policy observation_own_update on digitap_beta.ale_execution_observations
  for update to digitap_beta_coop using (exists (
    select 1 from digitap_beta.daily_scope() s
    where s.id=ale_execution_observations.mandate_id
      and s.group_id=ale_execution_observations.group_id
      and s.activity_id=ale_execution_observations.activity_id
      and s.purpose in ('responder','cooperar')
      and (digitap_beta.daily_participant(null)->>'id')::uuid=ale_execution_observations.participant_id
      and digitap_beta.daily_source_allowed(s.id,ale_execution_observations.source_id)
  )) with check (exists (
    select 1 from digitap_beta.daily_scope() s
    where s.id=ale_execution_observations.mandate_id
      and s.group_id=ale_execution_observations.group_id
      and s.activity_id=ale_execution_observations.activity_id
      and s.purpose in ('responder','cooperar')
      and (digitap_beta.daily_participant(null)->>'id')::uuid=ale_execution_observations.participant_id
      and digitap_beta.daily_source_allowed(s.id,ale_execution_observations.source_id)
      and exists(select 1 from digitap_beta.coop_daily_reads r
        where r.mandate_id=s.id and r.source_id=ale_execution_observations.source_id)
  ));
create index ale_execution_observation_source on digitap_beta.ale_execution_observations
  (group_id,activity_id,source_id,reported_at desc);

do $preflight$
declare
  coop constant text:='digitap_beta_coop';
  grants_table constant text:='digitap_beta.ale_local_response';
  observations constant text:='digitap_beta.ale_execution_observations';
  forbidden text;
begin
  if (select count(*) from pg_class where oid in (grants_table::regclass,observations::regclass)
      and relrowsecurity)<>2
     or not (select relforcerowsecurity from pg_class where oid=observations::regclass)
     or (select count(*) from pg_policy where polrelid=grants_table::regclass)<>2
     or (select count(*) from pg_policy where polrelid=observations::regclass)<>3
     or (select count(*) from pg_trigger where tgrelid=observations::regclass and not tgisinternal and tgenabled='O')<>2
     or not has_column_privilege(coop,grants_table,'attempt_id','UPDATE')
     or not has_column_privilege(coop,grants_table,'reserved_at','UPDATE')
     or has_column_privilege(coop,grants_table,'executor','UPDATE')
     or has_column_privilege(coop,grants_table,'revoked_at','UPDATE')
     or has_any_column_privilege(coop,grants_table,'INSERT')
     or has_table_privilege(coop,grants_table,'DELETE')
     or not has_column_privilege(coop,observations,'phase','UPDATE')
     or has_column_privilege(coop,observations,'participant_id','UPDATE')
     or has_column_privilege(coop,observations,'reported_at','UPDATE')
     or has_column_privilege(coop,observations,'reported_at','INSERT')
     or has_column_privilege(coop,observations,'retired_attempts','SELECT')
     or has_table_privilege(coop,observations,'DELETE')
     or not has_function_privilege(coop,'digitap_beta.daily_scope()','EXECUTE')
     or not has_function_privilege(coop,'digitap_beta.daily_participant(uuid)','EXECUTE')
     or not has_function_privilege(coop,'digitap_beta.daily_source_allowed(uuid,uuid)','EXECUTE')
     or not has_function_privilege(coop,'digitap_beta.stamp_ale_observation()','EXECUTE')
     or exists(select 1 from pg_proc where oid='digitap_beta.stamp_ale_observation()'::regprocedure and prosecdef)
  then raise exception 'DD01_ROLE_OR_POLICY_MISMATCH'; end if;
  foreach forbidden in array array['anon','authenticated','service_role'] loop
    if has_any_column_privilege(forbidden,observations,'SELECT,INSERT,UPDATE')
       or has_table_privilege(forbidden,observations,'DELETE,TRUNCATE')
       or has_function_privilege(forbidden,'digitap_beta.stamp_ale_observation()','EXECUTE')
    then raise exception 'DD01_OBSERVATION_ACL_MISMATCH'; end if;
  end loop;
end $preflight$;
set local session authorization digitap_beta_coop;
do $preflight$
begin
  if exists(select 1 from digitap_beta.daily_scope())
     or exists(select 1 from digitap_beta.ale_local_response)
     or exists(select 1 from digitap_beta.ale_execution_observations)
  then raise exception 'DD01_NO_SESSION_EXPOSURE'; end if;
end $preflight$;
rollback;
do $preflight$
begin
  if to_regclass('digitap_beta.ale_local_response') is not null
     or to_regclass('digitap_beta.ale_execution_observations') is not null
     or to_regprocedure('digitap_beta.stamp_ale_observation()') is not null
     or (select count(*) from supabase_migrations.schema_migrations)<>29
  then raise exception 'DD01_DDL_ROLLBACK_INCOMPLETE'; end if;
end $preflight$;
select 'DD01_OFFLINE_CATALOG_REHEARSAL_OK';
