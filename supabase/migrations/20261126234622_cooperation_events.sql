-- Restricted history for versioned cooperation. Existing domain data is unchanged.
create table public.cooperation_events (
  activity_id uuid not null references public.atividades(id) on delete restrict,
  need_id uuid not null references public.necessidades_projeto(id) on delete restrict,
  requester_id uuid not null references public.sujeitos_publicadores(id) on delete restrict,
  provider_id uuid not null references public.sujeitos_publicadores(id) on delete restrict,
  subject_id uuid not null references public.sujeitos_publicadores(id) on delete restrict,
  account_id uuid not null references public.contas_acesso(id) on delete restrict,
  sequence integer not null check (sequence > 0),
  request_id uuid not null,
  kind text not null check (kind in ('proposta','aceite','recusa','desistencia','realizacao','recebimento','pagamento','avaliacao','contestacao')),
  version integer not null check (version > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  created_at timestamptz not null default clock_timestamp(),
  primary key (activity_id, provider_id, sequence),
  unique (activity_id, provider_id, request_id),
  check (requester_id <> provider_id and subject_id in (requester_id, provider_id))
);
create unique index cooperation_one_acceptance
  on public.cooperation_events(activity_id,provider_id,version,subject_id) where kind='aceite';
create unique index cooperation_one_proposal
  on public.cooperation_events(activity_id,provider_id,version) where kind='proposta';
alter table public.cooperation_events enable row level security;
alter table public.cooperation_events force row level security;
revoke all on public.cooperation_events from public, anon, authenticated, service_role;
grant select, insert on public.cooperation_events to service_role;
