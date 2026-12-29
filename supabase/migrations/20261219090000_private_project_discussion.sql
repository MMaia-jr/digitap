-- A project is the discussion space. Existing collaboration grants remain the sole audience.
create table public.comentarios_projeto (
 id uuid primary key default gen_random_uuid(),
 ordem bigint generated always as identity unique,
 projeto_id uuid not null references public.projetos(id),
 autor_conta_id uuid not null references public.contas_acesso(id),
 autor_sujeito_id uuid not null references public.sujeitos_publicadores(id),
 autor_nome text not null,
 pedido_id uuid not null,
 tipo text not null check (tipo in ('comentario','decisao')),
 texto text not null check (char_length(btrim(texto)) between 1 and 4000),
 atividade_id uuid references public.atividades(id),
 criado_em timestamptz not null default clock_timestamp(),
 unique (projeto_id, autor_conta_id, pedido_id),
 check (atividade_id is null or tipo='decisao')
);
create index comentarios_projeto_fio on public.comentarios_projeto(projeto_id,ordem desc);
alter table public.comentarios_projeto enable row level security;
revoke all on public.comentarios_projeto from public, anon, authenticated, service_role;
grant select, insert on public.comentarios_projeto to postgres;
grant usage on sequence public.comentarios_projeto_ordem_seq to postgres;
