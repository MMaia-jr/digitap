-- Perspectivas autorais de uma mesma atividade. Declaração institucional e anexos privados preservados.
create table public.registros_autorais (
 id uuid primary key default gen_random_uuid(),
 atividade_id uuid not null references public.atividades(id) on delete restrict,
 sujeito_id uuid not null references public.sujeitos_publicadores(id) on delete restrict,
 criado_por_conta_id uuid not null references public.contas_acesso(id) on delete restrict,
 texto text not null check (char_length(btrim(texto)) between 20 and 5000),
 publica boolean not null default false,
 versao integer not null default 1 check (versao > 0 and versao < 2147483647),
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now(),
 unique(atividade_id,sujeito_id)
);
create index registros_autorais_sujeito on public.registros_autorais(sujeito_id,atualizado_em desc);
alter table public.registros_autorais enable row level security;
alter table public.registros_autorais force row level security;
revoke all on public.registros_autorais from public,anon,authenticated;
grant select,insert,update,delete on public.registros_autorais to service_role;
