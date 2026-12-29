-- Additive extension for review in disposable PostgreSQL. Requires separate remote authorization.
begin;

-- The identity row remains immutable. A new mandate is the new authorization.
alter table public.mandatos_codex_grupo
 add column reemissao_muse boolean not null default false,
 add constraint reemissao_muse_revisao_individual check (
   not reemissao_muse or (agente='Muse/TxAI' and finalidade in ('revisar','solicitar') and vinculo_cliente is not null)
 );

create unique index mandato_muse_reemissao_unica_por_fonte
 on public.mandatos_codex_grupo(vinculo_cliente,grupo_id,solicitacao_id)
 where reemissao_muse;

create function public.proteger_reemissao_muse() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
 if tg_op='UPDATE' then
  if new.reemissao_muse is distinct from old.reemissao_muse then
   raise exception 'A reemissão de um mandato é imutável.' using errcode='23514';
  end if;
  return new;
 end if;
 if new.agente <> 'Muse/TxAI' then return new; end if;
 if not new.reemissao_muse then
  if not exists (
   select 1 from public.vinculos_clientes_coop v
   where v.id=new.vinculo_cliente and v.agente='Muse/TxAI' and v.revogado_em is null
   for share of v
  ) then
   raise exception 'Concessão Muse exige vínculo ativo.' using errcode='23514';
  end if;
  return new;
 end if;
 -- Caller-supplied criado_em cannot move the regrant before/after revocation.
 new.criado_em := clock_timestamp();
 if new.finalidade='solicitar' then
  if not exists (
   select 1 from public.vinculos_clientes_coop v
   join public.comentarios_grupo_privado c on c.id=new.solicitacao_id and c.grupo_id=new.grupo_id
   join public.grupos_privados g on g.id=c.grupo_id and g.titular_id=c.autor_sujeito_id
   where v.id=new.vinculo_cliente and v.agente='Muse/TxAI'
    and v.revogado_em is not null and new.criado_em>v.revogado_em
    and c.autor_conta_id is not null and c.tipo='comentario' and c.criado_em>v.revogado_em
    and new.expira_em>clock_timestamp() and new.expira_em<=new.criado_em+interval '1 hour'
    and exists (
     select 1 from public.mandatos_codex_grupo prior
     where prior.vinculo_cliente=v.id and prior.agente='Muse/TxAI'
       and prior.revogado_em is not null and prior.criado_em<new.criado_em
    )
   for share of v
  ) then
   raise exception 'A nova solicitação exige titular e concessão Muse histórica revogada.' using errcode='23514';
  end if;
  return new;
 end if;
 if not exists (
  select 1 from public.vinculos_clientes_coop v
  join public.comentarios_grupo_privado c on c.id=new.solicitacao_id and c.grupo_id=new.grupo_id
  join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
  where v.id=new.vinculo_cliente and v.agente='Muse/TxAI'
   and v.revogado_em is not null and new.criado_em > v.revogado_em
   and c.autor_nome='Codex' and c.tipo='comentario' and m.agente='Codex' and m.finalidade='responder'
   and m.revogado_em is null and m.expira_em>clock_timestamp()
   and new.expira_em>clock_timestamp() and new.expira_em<=m.expira_em
   and exists (
    select 1 from public.mandatos_codex_grupo prior
    where prior.vinculo_cliente=v.id and prior.grupo_id=new.grupo_id
     and prior.solicitacao_id=new.solicitacao_id
     and prior.agente='Muse/TxAI' and prior.finalidade='revisar'
     and prior.revogado_em is not null and prior.criado_em < new.criado_em
   )
  for share of v,m
 ) then
  raise exception 'A reemissão exige identidade original revogada e contribuição Codex.' using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function public.proteger_reemissao_muse() from public, anon, authenticated, service_role;
create trigger proteger_reemissao_muse before insert or update on public.mandatos_codex_grupo
for each row execute function public.proteger_reemissao_muse();

commit;
