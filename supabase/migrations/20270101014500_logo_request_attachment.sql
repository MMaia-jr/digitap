begin;
create table digitap_beta.logo_request_attachment (
  source_id uuid primary key references public.comentarios_grupo_privado(id) on delete cascade,
  activity_id uuid not null references public.atividades(id),
  owner_id uuid not null,
  png bytea not null check (octet_length(png) between 46 and 786432),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  base_commit text not null check (base_commit ~ '^[0-9a-f]{40}$'),
  build_evidence jsonb,
  commit_object bytea check (octet_length(commit_object) between 1 and 4096),
  review text check (review in ('approved','rejected')),
  reviewed_commit text check (reviewed_commit ~ '^[a-f0-9]{40}$'),
  reviewed_at timestamptz,
  check ((review is null) = (reviewed_commit is null)
     and (review is null) = (reviewed_at is null))
);
alter table digitap_beta.logo_request_attachment enable row level security;
revoke all on digitap_beta.logo_request_attachment from public, anon, authenticated, digitap_beta_coop;
grant select, insert, update(review,reviewed_commit,reviewed_at) on digitap_beta.logo_request_attachment to service_role;
alter table digitap_beta.ale_local_response
  drop constraint ale_local_response_executor_check,
  add constraint ale_local_response_executor_check check (executor in ('llama-uds','png'));
commit;
