-- Apply only to the isolated Beta after explicit authorization and schema rehearsal.
begin;
create schema digitap_beta;
revoke all on schema digitap_beta from public, anon, authenticated, service_role;

create table digitap_beta.admissions (
  id uuid primary key,
  email text not null unique check (email = lower(btrim(email)) and length(email) between 3 and 254),
  auth_user_id uuid unique references auth.users(id) on delete restrict,
  created_by uuid not null references auth.users(id) on delete restrict,
  status text not null check (status in ('reserved','sending','provider_accepted','uncertain','active','revoked')),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  credential_confirmed_at timestamptz,
  check (status not in ('sending','provider_accepted','active') or auth_user_id is not null),
  check (status <> 'active' or credential_confirmed_at is not null)
);
alter table digitap_beta.admissions enable row level security;

create table digitap_beta.admission_events (
  id bigint generated always as identity primary key,
  admission_id uuid not null references digitap_beta.admissions(id) on delete restrict,
  actor_id uuid not null references auth.users(id) on delete restrict,
  status text not null check (status in ('reserved','sending','provider_accepted','uncertain','invite_accepted','active','revoked')),
  occurred_at timestamptz not null default clock_timestamp()
);
alter table digitap_beta.admission_events enable row level security;
revoke all on all tables in schema digitap_beta from public, anon, authenticated, service_role;
revoke all on all sequences in schema digitap_beta from public, anon, authenticated, service_role;
commit;
