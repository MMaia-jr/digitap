-- Closed Beta candidate: one revocable activity mandate per approved client.
-- Task reads and results are evidence, not additional grants.
begin;
grant usage on schema digitap_beta to digitap_beta_coop;

alter table public.comentarios_grupo_privado
  drop constraint comentarios_grupo_privado_mandato_codex_id_key,
  add column coop_source_id uuid,
  add constraint coop_result_source foreign key(grupo_id,coop_source_id)
    references public.comentarios_grupo_privado(grupo_id,id) on delete restrict;
create unique index coop_result_per_mandate_source
  on public.comentarios_grupo_privado(mandato_codex_id,pedido_id)
  where mandato_codex_id is not null;

create table digitap_beta.coop_daily_reads (
  mandate_id uuid not null references public.mandatos_codex_grupo(id) on delete restrict,
  source_id uuid not null references public.comentarios_grupo_privado(id) on delete restrict,
  read_at timestamptz not null default clock_timestamp(),
  primary key(mandate_id,source_id)
);
alter table digitap_beta.coop_daily_reads enable row level security;
revoke all on digitap_beta.coop_daily_reads from public,anon,authenticated,service_role;
grant select,insert on digitap_beta.coop_daily_reads to digitap_beta_coop;

create or replace function public.coop_current_scope()
returns table(mandate_id uuid,group_id uuid,agent text,binding_id uuid,expires_at timestamptz,issuer text,subject text,memory_only boolean)
language sql volatile security definer set search_path=pg_catalog as $$
 select m.id,m.grupo_id,m.agente,m.vinculo_cliente,m.expira_em,v.emissor,v.sujeito_externo,m.somente_memoria
 from public.mandatos_codex_grupo m
 join public.vinculos_clientes_coop v on v.id=m.vinculo_cliente and v.agente=m.agente
 where session_user='digitap_beta_coop'
   and (m.credencial_sha256=nullif(current_setting('digitap.coop.digest',true),'')
     or exists(select 1 from digitap_beta.coop_browser_requests r
       where r.mandate_id=m.id and r.binding_id=v.id and r.group_id=m.grupo_id
         and r.agent=m.agente and r.status='approved' and r.claimed_at is not null
         and r.remembered and r.approved_minutes=1440
         and r.decided_at+interval '24 hours'>clock_timestamp()
         and r.remembered_digest=nullif(current_setting('digitap.coop.digest',true),'')))
   and m.revogado_em is null and m.expira_em>clock_timestamp()
   and (v.revogado_em is null or
        (m.reemissao_muse and m.agente='Muse/TxAI' and m.criado_em>v.revogado_em))
 limit 1;
$$;

create function digitap_beta.daily_source_allowed(target_mandate uuid,target_source uuid)
returns boolean language sql volatile security definer set search_path=pg_catalog as $$
 select exists(select 1 from public.coop_current_scope() active
   join public.mandatos_codex_grupo m on m.id=active.mandate_id and m.id=target_mandate
   join digitap_beta.coop_browser_requests r on r.mandate_id=m.id
   join public.grupos_privados g on g.id=m.grupo_id
   join public.comentarios_grupo_privado s on s.id=target_source and s.grupo_id=m.grupo_id
   where session_user='digitap_beta_coop' and r.status='approved' and r.claimed_at is not null
     and r.approved_minutes=1440 and r.remembered and r.binding_id=m.vinculo_cliente
     and r.group_id=m.grupo_id and r.activity_id=s.atividade_id and r.agent=m.agente
     and m.solicitacao_id=coalesce(r.continuation_id,r.source_id)
     and s.tipo='comentario'
     and (s.id=case when m.finalidade='revisar' then r.continuation_id else r.source_id end
       or s.criado_em>=r.decided_at)
     and ((m.finalidade in ('solicitar','revisar') and m.agente in ('GPT','Muse/TxAI')
       and ((s.autor_sujeito_id=g.titular_id and s.mandato_codex_id is null)
         or (s.mandato_codex_id=m.id and s.coop_source_id is null)
         or (s.autor_nome='Codex' and exists(
           select 1 from public.mandatos_codex_grupo responder
           join public.comentarios_grupo_privado own on own.id=coalesce(s.coop_source_id,responder.solicitacao_id)
           where responder.id=s.mandato_codex_id and responder.agente='Codex'
             and responder.grupo_id=m.grupo_id and own.mandato_codex_id=m.id))))
       or (m.finalidade='responder' and m.agente='Codex' and s.autor_nome in ('GPT','Muse/TxAI')
         and exists(select 1 from public.mandatos_codex_grupo origin
           where origin.id=s.mandato_codex_id and origin.grupo_id=s.grupo_id and origin.agente=s.autor_nome))
       or (m.finalidade='revisar' and m.agente in ('GPT','Muse/TxAI') and s.autor_nome='Codex'
         and exists(select 1 from public.mandatos_codex_grupo origin
           join public.comentarios_grupo_privado request on request.grupo_id=origin.grupo_id
             and request.id=coalesce(s.coop_source_id,origin.solicitacao_id)
           where origin.id=s.mandato_codex_id and origin.grupo_id=s.grupo_id and origin.agente='Codex'
             and request.autor_nome=m.agente and request.atividade_id=r.activity_id))));
$$;
revoke all on function digitap_beta.daily_source_allowed(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function digitap_beta.daily_source_allowed(uuid,uuid) to digitap_beta_coop;

create function digitap_beta.daily_scope()
returns table(id uuid,group_id uuid,activity_id uuid,project_id uuid,agent text,purpose text,expires_at timestamptz)
language plpgsql volatile security definer set search_path=pg_catalog as $$
declare binding uuid;
begin
 select s.binding_id into binding from public.coop_current_scope() s;
 if binding is null then return; end if;
 perform 1 from public.vinculos_clientes_coop v where v.id=binding and v.revogado_em is null for share;
 if not found then return; end if;
 return query select m.id,m.grupo_id,r.activity_id,g.projeto_id,m.agente,m.finalidade,m.expira_em
 from digitap_beta.coop_browser_requests r
 join public.mandatos_codex_grupo m on m.id=r.mandate_id
 join public.grupos_privados g on g.id=m.grupo_id
 where r.binding_id=binding and r.status='approved' and r.claimed_at is not null
   and r.approved_minutes=1440 and r.remembered and r.agent=m.agente
   and r.group_id=m.grupo_id and r.decided_at+interval '24 hours'>clock_timestamp()
   and r.remembered_digest=nullif(current_setting('digitap.coop.digest',true),'')
   and m.revogado_em is null and m.expira_em>clock_timestamp()
 for share of r,m;
end;
$$;
revoke all on function digitap_beta.daily_scope() from public,anon,authenticated,service_role;
grant execute on function digitap_beta.daily_scope() to digitap_beta_coop;

create function digitap_beta.daily_comment_visible(target uuid)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog as $$
declare current_mandate uuid; daily boolean;
begin
 select s.mandate_id into current_mandate from public.coop_current_scope() s;
 if current_mandate is null then return false; end if;
 select exists(select 1 from digitap_beta.coop_browser_requests r
   where r.mandate_id=current_mandate and r.approved_minutes=1440) into daily;
 if not daily then return true; end if;
 return digitap_beta.daily_source_allowed(current_mandate,target) or exists(
   select 1 from public.comentarios_grupo_privado c
   join public.mandatos_codex_grupo m on m.id=c.mandato_codex_id and m.grupo_id=c.grupo_id
   where c.id=target and (m.id=current_mandate
     or (m.agente='Codex' and exists(select 1 from public.comentarios_grupo_privado own
       where own.id=coalesce(c.coop_source_id,m.solicitacao_id)
         and own.mandato_codex_id=current_mandate))
     or exists(select 1 from public.comentarios_grupo_privado answer
       join public.mandatos_codex_grupo responder on responder.id=answer.mandato_codex_id
       where responder.agente='Codex' and coalesce(answer.coop_source_id,responder.solicitacao_id)=c.id
         and digitap_beta.daily_source_allowed(current_mandate,answer.id))));
end;
$$;
revoke all on function digitap_beta.daily_comment_visible(uuid) from public,anon,authenticated,service_role;
grant execute on function digitap_beta.daily_comment_visible(uuid) to digitap_beta_coop;
create policy coop_daily_comment_scope on public.comentarios_grupo_privado
 as restrictive for select to digitap_beta_coop using (
   exists(select 1 from public.coop_current_scope() s where s.mandate_id=mandato_codex_id)
   or digitap_beta.daily_comment_visible(id));

create policy coop_daily_read_select on digitap_beta.coop_daily_reads for select to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where s.mandate_id=mandate_id)
   and digitap_beta.daily_source_allowed(mandate_id,source_id));
create policy coop_daily_read_insert on digitap_beta.coop_daily_reads for insert to digitap_beta_coop
 with check (exists(select 1 from public.coop_current_scope() s where s.mandate_id=mandate_id)
   and digitap_beta.daily_source_allowed(mandate_id,source_id));

create function digitap_beta.check_daily_result() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if exists(select 1 from digitap_beta.coop_browser_requests r
   where r.mandate_id=new.mandato_codex_id and r.approved_minutes=1440) then
   if new.coop_source_id is null then
     if not exists(select 1 from digitap_beta.daily_scope() s
       where s.id=new.mandato_codex_id and s.purpose in ('solicitar','revisar')
         and s.group_id=new.grupo_id and s.activity_id=new.atividade_id) then
       raise exception 'DAILY_REQUEST_SCOPE_DENIED' using errcode='42501';
     end if;
   elsif not digitap_beta.daily_source_allowed(new.mandato_codex_id,new.coop_source_id)
      or not exists(select 1 from digitap_beta.coop_daily_reads read
        where read.mandate_id=new.mandato_codex_id and read.source_id=new.coop_source_id)
      or new.pedido_id<>new.coop_source_id then
     raise exception 'DAILY_RESULT_SCOPE_DENIED' using errcode='42501';
   end if;
 elsif new.pedido_id is distinct from new.mandato_codex_id or new.coop_source_id is not null then
   raise exception 'LEGACY_RESULT_SCOPE_DENIED' using errcode='42501';
 end if;
 return new;
end;
$$;
create trigger coop_daily_result_guard before insert on public.comentarios_grupo_privado
 for each row when (new.mandato_codex_id is not null)
 execute function digitap_beta.check_daily_result();
revoke all on function digitap_beta.check_daily_result() from public,anon,authenticated,service_role;
commit;
