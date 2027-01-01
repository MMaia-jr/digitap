-- One owner decision per immutable source. Never recycle an uncertain attempt.
begin;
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
commit;
