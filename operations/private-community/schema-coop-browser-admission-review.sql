-- REVIEW ONLY. Apply to the isolated Beta after catalog check, backup, review and authorization.
-- The current closed Beta has no digitap_beta schema. Fail if that changes, so
-- the exact rollback below never drops a pre-existing namespace.
begin;
create schema digitap_beta authorization postgres;
revoke all on schema digitap_beta from public, anon, authenticated, service_role;
create table digitap_beta.coop_browser_requests (
 id uuid primary key default gen_random_uuid(),
 session_digest text not null unique check (session_digest ~ '^[0-9a-f]{64}$'),
 agent text not null check (agent in ('Muse/TxAI','Codex','GPT','declarado')),
 group_id uuid not null references public.grupos_privados(id) on delete restrict,
 activity_id uuid not null references public.atividades(id) on delete restrict,
 status text not null default 'pending' check (status in ('pending','approved','denied','revoked')),
 created_at timestamptz not null default clock_timestamp(),
 claim_deadline timestamptz not null default (clock_timestamp() + interval '10 minutes'),
 source_id uuid,
 binding_id uuid references public.vinculos_clientes_coop(id) on delete restrict,
 reused_binding boolean not null default false,
 mandate_id uuid unique references public.mandatos_codex_grupo(id) on delete restrict,
 decided_by uuid references auth.users(id) on delete restrict,
 decided_at timestamptz,
 claimed_at timestamptz,
 approved_minutes integer check (approved_minutes between 1 and 60),
 unique(group_id,source_id,agent),
 foreign key (group_id,source_id) references public.comentarios_grupo_privado(grupo_id,id),
 check (claim_deadline > created_at and claim_deadline <= created_at + interval '10 minutes 5 seconds'),
 check ((status in ('approved','revoked')) = (source_id is not null and binding_id is not null
   and mandate_id is not null and approved_minutes is not null)),
 check ((status <> 'pending') = (decided_by is not null and decided_at is not null))
);
create index coop_browser_requests_pending on digitap_beta.coop_browser_requests(created_at)
 where status='pending';
alter table digitap_beta.coop_browser_requests enable row level security;
revoke all on digitap_beta.coop_browser_requests from public, anon, authenticated, service_role;
-- The existing human runtime uses the schema owner. The isolated agent runtime
-- receives no privilege on this table; owner authorization is enforced in code.
commit;
