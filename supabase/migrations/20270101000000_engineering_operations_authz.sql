alter table public.autorizacoes_publicacao
 drop constraint autorizacoes_publicacao_objeto_tipo_check,
 add constraint autorizacoes_publicacao_objeto_tipo_check
 check (objeto_tipo in ('organizacao','atividade','registro','parceiro','operacao'));

create table public.operacoes_engenharia (
 id uuid primary key default gen_random_uuid(),
 atividade_id uuid not null references public.atividades,
 titular uuid not null references public.contas_acesso,
 escopo jsonb not null,
 validade timestamptz not null,
 estado text not null default 'pendente',
 autorizacao uuid unique references public.autorizacoes_publicacao,
 executor uuid references public.contas_acesso,
 recibos jsonb not null default '[]',
 criada timestamptz not null default clock_timestamp(),
 check ((jsonb_typeof(recibos)='array' and jsonb_typeof(escopo)='object' and escopo ?& array['atividade_id','repo','destino','ref','base','candidato','condicoes','efeitos','testes','revisao','validade']
   and escopo->>'atividade_id'=atividade_id::text and (escopo->>'validade')::timestamptz=validade
   and escopo->>'repo'='digitap' and escopo->>'base' ~ '^[0-9a-f]{40}$'
   and escopo->>'candidato' ~ '^[0-9a-f]{40}$' and escopo->>'base'<>escopo->>'candidato'
   and escopo->>'testes' ~ '^[0-9a-f]{64}$' and escopo->>'revisao' ~ '^[0-9a-f]{64}$'
   and escopo->>'ref'<>escopo->>'destino' and length(trim(escopo->>'efeitos'))>=5
   and length(trim(escopo->>'condicoes'))>=5) is true),
 check ((estado in ('incerta','concluida','falhou'))=(executor is not null)),
 check ((estado in ('pendente','recusada'))=(autorizacao is null))
);
create index operacoes_titular on public.operacoes_engenharia(titular,criada desc);
create unique index operacoes_pedido on public.operacoes_engenharia ((recibos->0->>'pedido_id'));
create unique index operacoes_reserva on public.operacoes_engenharia ((escopo->>'repo'),(escopo->>'destino'))
 where estado='incerta';
alter table public.operacoes_engenharia enable row level security;
revoke all on public.operacoes_engenharia from public,anon,authenticated;
grant all on table public.operacoes_engenharia to service_role;

create function public.validar_merge_local() returns trigger language plpgsql
set search_path = pg_catalog as $$
declare
 ultimo jsonb := new.recibos->-1;
begin
 if not exists(select 1 from public.contas_acesso where id=new.titular and papel='administrador'
   and situacao='ativa' for share) or ultimo is null or
   (ultimo->>'autor') is distinct from new.titular::text or
   (ultimo->>'estado') is distinct from new.estado or
   (ultimo->>'pedido_id') is null then raise exception 'recibo inválido'; end if;
 if tg_op='INSERT' then
   if new.estado<>'pendente' or jsonb_array_length(new.recibos)<>1 then raise exception 'proposta inválida'; end if;
 else
   if (to_jsonb(new)-array['estado','autorizacao','executor','recibos']) is distinct from
      (to_jsonb(old)-array['estado','autorizacao','executor','recibos'])
      or new.recibos<>old.recibos||jsonb_build_array(ultimo)
      or exists(select from jsonb_array_elements(old.recibos) r where r->>'pedido_id'=ultimo->>'pedido_id')
      or not ((old.estado='pendente' and new.estado in ('aprovada','recusada'))
        or (old.estado='aprovada' and new.estado in ('revogada','incerta'))
        or (old.estado='incerta' and new.estado in ('concluida','falhou')))
      or (old.autorizacao is not null and old.autorizacao is distinct from new.autorizacao)
      or (new.executor is not null and not exists (select 1 from public.contas_acesso where id=new.executor and situacao='ativa'))
   then raise exception 'transição inválida'; end if;
 end if;
 if new.estado in ('pendente','aprovada','incerta') and new.validade<=clock_timestamp()
 then raise exception 'prazo encerrado'; end if;
 if new.estado in ('aprovada','incerta','revogada') and not exists (
   select from public.autorizacoes_publicacao where id=new.autorizacao and objeto_tipo='operacao'
   and objeto_id=new.id and escopo_autorizado=array['merge:ff-only']
   and comprovante_restrito=new.escopo::text and papel_autorizante=new.titular::text
   and validade_ate=new.validade and autorizada_em<=clock_timestamp()
   and ((new.estado='revogada' and situacao='revogada' and revogada_em is not null)
     or (new.estado<>'revogada' and situacao='vigente' and revogada_em is null)) for share)
 then raise exception 'mandato inválido'; end if;
 return new;
end $$;
revoke all on function public.validar_merge_local() from public;
grant execute on function public.validar_merge_local() to service_role;
create trigger validar_merge before insert or update on public.operacoes_engenharia
 for each row execute function public.validar_merge_local();
