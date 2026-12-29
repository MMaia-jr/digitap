-- Draft for an isolated PostgreSQL fixture. Requires separate admission on Beta.
create table public.comunidades_privadas (
 id uuid primary key default gen_random_uuid(),
 titular_id uuid not null unique references public.sujeitos_publicadores(id),
 nome text not null check (char_length(btrim(nome)) between 3 and 120),
 unique(id,titular_id)
);

alter table public.projetos add constraint projetos_id_titular_unico unique(id,sujeito_id);

create table public.grupos_privados (
 id uuid primary key default gen_random_uuid(),
 comunidade_id uuid not null,
 titular_id uuid not null,
 projeto_id uuid not null unique,
 nome text not null check (char_length(btrim(nome)) between 3 and 120),
 foreign key (comunidade_id,titular_id) references public.comunidades_privadas(id,titular_id),
 foreign key (projeto_id,titular_id) references public.projetos(id,sujeito_id),
 unique(id,projeto_id)
);

alter table public.vinculos_colaboracao add column grupo_privado_id uuid;
alter table public.vinculos_colaboracao add constraint colaboracao_grupo_mesmo_projeto
 foreign key (grupo_privado_id,projeto_id) references public.grupos_privados(id,projeto_id);

create function public.colaboracao_limpar_grupo_inativo() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if new.status <> 'ativo' then new.grupo_privado_id := null; end if;
 return new;
end;
$$;
create trigger colaboracao_limpar_grupo_inativo before update of status on public.vinculos_colaboracao
for each row execute function public.colaboracao_limpar_grupo_inativo();
alter table public.vinculos_colaboracao add constraint colaboracao_grupo_exige_atividade
 check (grupo_privado_id is null or status='ativo');

alter table public.comunidades_privadas enable row level security;
alter table public.grupos_privados enable row level security;
revoke all on public.comunidades_privadas, public.grupos_privados from anon, authenticated;
grant select,insert on public.comunidades_privadas, public.grupos_privados to service_role;

-- Same contract as the project thread, in a relation the old reader never queries.
create table public.comentarios_grupo_privado (
 id uuid primary key default gen_random_uuid(),
 ordem bigint generated always as identity unique,
 grupo_id uuid not null references public.grupos_privados(id),
 autor_conta_id uuid not null references public.contas_acesso(id),
 autor_sujeito_id uuid not null references public.sujeitos_publicadores(id),
 autor_nome text not null,
 pedido_id uuid not null,
 tipo text not null check (tipo in ('comentario','decisao')),
 texto text not null check (char_length(btrim(texto)) between 1 and 4000),
 atividade_id uuid references public.atividades(id),
 criado_em timestamptz not null default clock_timestamp(),
 unique (grupo_id,autor_conta_id,pedido_id),
 unique (grupo_id,id),
 check (atividade_id is null or tipo='decisao')
);
create index comentarios_grupo_privado_fio on public.comentarios_grupo_privado(grupo_id,ordem desc);
alter table public.comentarios_grupo_privado enable row level security;
revoke all on public.comentarios_grupo_privado from public, anon, authenticated, service_role;
grant select,insert on public.comentarios_grupo_privado to postgres;
grant usage on sequence public.comentarios_grupo_privado_ordem_seq to postgres;

-- Immutable provenance stays private across application versions, including rollback.
create table public.memorias_grupo_privado (
 memoria_id uuid primary key,
 versao_inicial integer not null default 1 check (versao_inicial=1),
 grupo_id uuid not null,
 registro_id uuid not null,
 foreign key (memoria_id,versao_inicial) references public.registros_memoria(id,versao),
 foreign key (grupo_id,registro_id) references public.comentarios_grupo_privado(grupo_id,id)
);
alter table public.memorias_grupo_privado enable row level security;
revoke all on public.memorias_grupo_privado from public, anon, authenticated, service_role;
grant select,insert on public.memorias_grupo_privado to postgres;

create function public.manter_memoria_de_grupo_privada() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if new.publica and exists(select 1 from public.memorias_grupo_privado where memoria_id=new.id) then
  raise exception 'Memória derivada de grupo privado não pode ser publicada.' using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function public.manter_memoria_de_grupo_privada() from public;
create trigger manter_memoria_de_grupo_privada before insert or update of publica on public.registros_memoria
for each row execute function public.manter_memoria_de_grupo_privada();
