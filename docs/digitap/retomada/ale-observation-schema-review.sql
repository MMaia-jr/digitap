-- REVIEW ONLY. Not a migration. Requires disposable PostgreSQL/RLS proof
-- with current daily_scope()/daily_source_allowed() before deployment.
begin;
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
commit;
