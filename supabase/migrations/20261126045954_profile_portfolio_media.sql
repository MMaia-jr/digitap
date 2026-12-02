-- Metadados somente. Os bytes normalizados vivem no bucket privado de portfólios.
create table public.midias_portfolio (
  id uuid primary key,
  sujeito_id uuid not null references public.sujeitos_publicadores(id) on delete restrict,
  tipo text not null check (tipo in ('retrato','capa','galeria','video')),
  descricao text not null check (char_length(btrim(descricao)) between 1 and 1600),
  publica boolean not null default false,
  removendo boolean not null default false,
  pronta boolean not null default false,
  criada_em timestamptz not null default now(),
  check (not publica or pronta)
);
create index midias_portfolio_sujeito on public.midias_portfolio(sujeito_id, criada_em, id);
create unique index midias_portfolio_destaque on public.midias_portfolio(sujeito_id, tipo)
  where tipo in ('retrato','capa');
alter table public.midias_portfolio enable row level security;
alter table public.midias_portfolio force row level security;
revoke all on public.midias_portfolio from public, anon, authenticated;
grant select,insert,update,delete on public.midias_portfolio to service_role;
