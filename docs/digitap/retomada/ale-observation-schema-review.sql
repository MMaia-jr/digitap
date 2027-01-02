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
  primary key(mandate_id,source_id)
);
alter table digitap_beta.ale_execution_observations enable row level security;
alter table digitap_beta.ale_execution_observations force row level security;
revoke all on digitap_beta.ale_execution_observations from public,anon,authenticated;
grant select on digitap_beta.ale_execution_observations to digitap_beta_coop;
grant insert(mandate_id,participant_id,group_id,activity_id,source_id,attempt_id,sequence,phase)
  on digitap_beta.ale_execution_observations to digitap_beta_coop;
grant update(attempt_id,sequence,phase) on digitap_beta.ale_execution_observations to digitap_beta_coop;
-- Server clock owns freshness; direct writes cannot supply reported_at.
create function digitap_beta.stamp_ale_observation() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  new.reported_at := clock_timestamp();
  return new;
end $$;
revoke all on function digitap_beta.stamp_ale_observation() from public,anon,authenticated;
grant execute on function digitap_beta.stamp_ale_observation() to digitap_beta_coop;
create trigger stamp_ale_observation before insert or update
  on digitap_beta.ale_execution_observations for each row
  execute function digitap_beta.stamp_ale_observation();
create policy observation_visible on digitap_beta.ale_execution_observations
  for select to digitap_beta_coop using (exists (
    select 1 from digitap_beta.daily_scope() s
    where s.group_id=ale_execution_observations.group_id and s.activity_id=ale_execution_observations.activity_id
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
