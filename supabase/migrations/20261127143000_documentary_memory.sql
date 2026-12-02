-- Versioned documentary memory. No changes to existing tables or permissions.
create table public.registros_memoria (
 id uuid not null,
 versao integer not null check (versao between 1 and 2147483646),
 sujeito_id uuid not null references public.sujeitos_publicadores(id),
 conta_id uuid not null references public.contas_acesso(id),
 pedido_id uuid not null unique,
 titulo text not null check (char_length(btrim(titulo)) between 3 and 180),
 texto text not null check (char_length(btrim(texto)) between 20 and 12000),
 natureza text not null check (natureza in ('experiencia','producao','conhecimento','memoria','decisao_historica')),
 qualificacao text not null check (char_length(btrim(qualificacao)) between 3 and 160),
 inicio text check (inicio is null or inicio ~ '^\d{4}(-\d{2}(-\d{2})?)?$'),
 fim text check (fim is null or fim ~ '^\d{4}(-\d{2}(-\d{2})?)?$'),
 precisao text not null check (char_length(btrim(precisao)) between 3 and 100),
 fontes jsonb not null check (jsonb_typeof(fontes)='array' and jsonb_array_length(fontes) between 1 and 12),
 limites text not null default '' check (char_length(limites)<=2000),
 publica boolean not null default false,
 conteudo_sha256 text not null check (conteudo_sha256 ~ '^[0-9a-f]{64}$'),
 registrada_em timestamptz not null default clock_timestamp(),
 versao_inicial integer not null default 1 check (versao_inicial=1),
 primary key(id,versao),
 unique(id,versao,sujeito_id),
 foreign key(id,versao_inicial,sujeito_id) references public.registros_memoria(id,versao,sujeito_id)
);
create index registros_memoria_sujeito_idx on public.registros_memoria(sujeito_id,id,versao desc);
create table public.contextos_memoria (
 registro_id uuid not null,
 versao integer not null,
 sujeito_id uuid not null,
 projeto_id uuid not null,
 primary key(registro_id,versao,projeto_id),
 foreign key(registro_id,versao,sujeito_id) references public.registros_memoria(id,versao,sujeito_id),
 foreign key(projeto_id,sujeito_id) references public.projetos(id,sujeito_id)
);
create index contextos_memoria_projeto_idx on public.contextos_memoria(projeto_id,registro_id,versao);
alter table public.registros_memoria enable row level security;
alter table public.registros_memoria force row level security;
alter table public.contextos_memoria enable row level security;
alter table public.contextos_memoria force row level security;
revoke all on public.registros_memoria,public.contextos_memoria from public,anon,authenticated,service_role;
grant select,insert on public.registros_memoria,public.contextos_memoria to service_role;
comment on table public.registros_memoria is 'Documentary declarations and sources; append revisions through the authorized application. Provenance is not verification.';
comment on table public.contextos_memoria is 'Documentary context within the curator publisher; does not establish membership, representation or institutional agreement.';
