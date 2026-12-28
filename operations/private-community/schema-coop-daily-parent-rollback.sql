-- REVIEW ONLY. Safe only before any task mandate references parent authority.
begin;
do $$ begin
  if exists(select 1 from public.mandatos_codex_grupo where autoridade_diaria_id is not null) then
    raise exception 'ROLLBACK_REFUSED_PARENT_REFERENCES_PRESENT';
  end if;
end $$;
create or replace function public.coop_current_scope()
returns table(mandate_id uuid,group_id uuid,agent text,binding_id uuid,expires_at timestamptz,issuer text,subject text,memory_only boolean)
language sql volatile security definer set search_path=pg_catalog as $$
 select m.id,m.grupo_id,m.agente,m.vinculo_cliente,m.expira_em,v.emissor,v.sujeito_externo,m.somente_memoria
 from public.mandatos_codex_grupo m
 join public.vinculos_clientes_coop v on v.id=m.vinculo_cliente and v.agente=m.agente
 where session_user='digitap_beta_coop'
   and m.credencial_sha256=nullif(current_setting('digitap.coop.digest',true),'')
   and m.revogado_em is null and m.expira_em>clock_timestamp()
   and (v.revogado_em is null or
        (m.reemissao_muse and m.agente='Muse/TxAI' and m.criado_em>v.revogado_em))
 limit 1;
$$;
drop trigger coop_daily_child_scope on public.mandatos_codex_grupo;
drop function digitap_beta.daily_authority_active(uuid,uuid,uuid,uuid,text,text);
drop trigger coop_daily_child_immutable on public.mandatos_codex_grupo;
drop function digitap_beta.prevent_daily_child_rebind();
drop function digitap_beta.check_daily_child_mandate();
alter table public.mandatos_codex_grupo drop column autoridade_diaria_id;
drop trigger coop_daily_parent_guard on digitap_beta.coop_daily_authorities;
drop function digitap_beta.check_daily_parent();
drop table digitap_beta.coop_daily_authorities;
commit;
