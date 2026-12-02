-- PROPOSAL ONLY. No database has received this migration.
-- One private record per explicitly confirmed interpretation; no network calls.
begin;

create table public.interpretation_operations (
  id uuid primary key default gen_random_uuid(),
  owner_auth_user_id uuid not null references auth.users(id) on delete restrict,
  subject_id uuid references public.sujeitos_publicadores(id) on delete restrict,
  purpose text not null check (purpose = 'interpretar_proposta'),
  recipient text not null check (recipient = 'vercel-ai-gateway'),
  model text not null check (model = 'moonshotai/kimi-k2.6'),
  -- Single provider initially: no widening to another provider after failure.
  allowed_providers text[] not null check (allowed_providers = array['moonshotai']::text[]),
  zero_data_retention boolean not null check (zero_data_retention),
  disallow_prompt_training boolean not null check (disallow_prompt_training),
  contract_version text not null check (contract_version = 'g5-operation-2026-11-28'),
  -- Private, immutable, server-prepared request, including the participant text.
  authorized_payload jsonb not null check (jsonb_typeof(authorized_payload) = 'object' and octet_length(authorized_payload::text) <= 262144),
  -- Record IDs, versions/digests and holder-authority dependencies stay internal.
  source_snapshot jsonb not null check (jsonb_typeof(source_snapshot) = 'object' and octet_length(source_snapshot::text) <= 262144),
  payload_sha256 text not null check (payload_sha256 ~ '^[0-9a-f]{64}$'),
  status text not null default 'prepared' check (status in ('prepared','admitted','completed','disclosure_admitted','cancelled','failed','uncertain')),
  prepared_at timestamptz not null default clock_timestamp(),
  confirmation_expires_at timestamptz not null,
  admitted_at timestamptz,
  cancel_requested_at timestamptz,
  disclosure_admitted_at timestamptz,
  generation_id text check (generation_id ~ '^[A-Za-z0-9_-]{1,160}$'),
  check (generation_id is null or admitted_at is not null),
  check (confirmation_expires_at > prepared_at and confirmation_expires_at <= prepared_at + interval '10 minutes'),
  check (admitted_at is null or admitted_at >= prepared_at),
  check (disclosure_admitted_at is null or (admitted_at is not null and disclosure_admitted_at >= admitted_at)),
  check ((status in ('prepared','cancelled') and admitted_at is null) or (status in ('admitted','completed','disclosure_admitted','failed','uncertain') and admitted_at is not null)),
  check ((status = 'disclosure_admitted') = (disclosure_admitted_at is not null))
);

create index interpretation_operations_owner on public.interpretation_operations(owner_auth_user_id,prepared_at desc);
create index interpretation_operations_pending on public.interpretation_operations(status,prepared_at)
  where status in ('admitted','completed','uncertain');

-- Enforces immutable preparation and monotonic, one-use admission. The service
-- MUST authorize and consume in the SAME transaction as E4 authority locking.
-- This trigger is neither an E4 grant nor proof of transmission/receipt.
create function public.guard_interpretation_operation() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'prepared' or new.admitted_at is not null
       or new.disclosure_admitted_at is not null or new.cancel_requested_at is not null
       or new.generation_id is not null then
      raise exception 'Operation must start prepared' using errcode = '23514';
    end if;
    return new;
  end if;

  if (new.id,new.owner_auth_user_id,new.subject_id,new.purpose,new.recipient,new.model,
      new.allowed_providers,new.zero_data_retention,new.disallow_prompt_training,new.contract_version,
      new.authorized_payload,new.source_snapshot,new.payload_sha256,new.prepared_at,new.confirmation_expires_at)
    is distinct from
     (old.id,old.owner_auth_user_id,old.subject_id,old.purpose,old.recipient,old.model,
      old.allowed_providers,old.zero_data_retention,old.disallow_prompt_training,old.contract_version,
      old.authorized_payload,old.source_snapshot,old.payload_sha256,old.prepared_at,old.confirmation_expires_at) then
    raise exception 'Immutable operation preparation' using errcode = '23514';
  end if;

  if old.cancel_requested_at is not null and new.cancel_requested_at is distinct from old.cancel_requested_at then
    raise exception 'Cancellation cannot be removed or rewritten' using errcode = '23514';
  elsif old.cancel_requested_at is null and new.cancel_requested_at is not null then
    new.cancel_requested_at := clock_timestamp();
  end if;

  if old.generation_id is not null and new.generation_id is distinct from old.generation_id then
    raise exception 'Generation cannot be reassigned' using errcode = '23514';
  end if;
  if old.admitted_at is not null and new.admitted_at is distinct from old.admitted_at then
    raise exception 'Admission cannot be reassigned' using errcode = '23514';
  end if;
  if old.disclosure_admitted_at is not null and new.disclosure_admitted_at is distinct from old.disclosure_admitted_at then
    raise exception 'Disclosure cannot be reassigned' using errcode = '23514';
  end if;

  if new.status is distinct from old.status then
    if old.status = 'prepared' and new.status = 'admitted' then
      if clock_timestamp() >= old.confirmation_expires_at or new.cancel_requested_at is not null then
        raise exception 'Confirmation expired or cancelled' using errcode = '23514';
      end if;
      new.admitted_at := clock_timestamp();
    elsif old.status = 'prepared' and new.status = 'cancelled' then
      new.cancel_requested_at := coalesce(new.cancel_requested_at,clock_timestamp());
    elsif old.status = 'admitted' and new.status in ('completed','failed','uncertain') then
      null;
    elsif old.status = 'completed' and new.status = 'disclosure_admitted' then
      if new.cancel_requested_at is not null then
        raise exception 'Disclosure cancelled' using errcode = '23514';
      end if;
      new.disclosure_admitted_at := clock_timestamp();
    else
      raise exception 'Invalid operation transition' using errcode = '23514';
    end if;
  end if;
  -- Only a first admission/disclosure transition may originate these timestamps.
  if new.admitted_at is distinct from old.admitted_at and not (old.status='prepared' and new.status='admitted') then
    raise exception 'Admission transition required' using errcode = '23514';
  end if;
  if new.disclosure_admitted_at is distinct from old.disclosure_admitted_at and not (old.status='completed' and new.status='disclosure_admitted') then
    raise exception 'Disclosure transition required' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger interpretation_operation_guard before insert or update on public.interpretation_operations
for each row execute function public.guard_interpretation_operation();

alter table public.interpretation_operations enable row level security;
alter table public.interpretation_operations force row level security;
revoke all on public.interpretation_operations from public,anon,authenticated,service_role;
grant select,insert on public.interpretation_operations to service_role;
grant update(status,cancel_requested_at,generation_id) on public.interpretation_operations to service_role;
revoke all on function public.guard_interpretation_operation() from public,anon,authenticated,service_role;

-- Backend-only, following existing private-domain contracts. No direct browser
-- access or PUBLIC policy. service_role/administrative DB roles may BYPASSRLS;
-- FORCE RLS does not establish account isolation for such roles. The service
-- must bind every read/write to its verified actor and revalidate E4 authority.
commit;
