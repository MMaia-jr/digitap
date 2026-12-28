-- Only before a daily result or read exists; preserving evidence takes priority.
begin;
do $$ begin
 if exists(select 1 from digitap_beta.coop_daily_reads) or exists(
   select 1 from public.comentarios_grupo_privado c
   join digitap_beta.coop_browser_requests r on r.mandate_id=c.mandato_codex_id
   where r.approved_minutes=1440) then
   raise exception 'ROLLBACK_REFUSED_DAILY_EVIDENCE' using errcode='23514';
 end if;
end $$;
drop trigger coop_daily_result_guard on public.comentarios_grupo_privado;
drop policy coop_daily_comment_scope on public.comentarios_grupo_privado;
drop function digitap_beta.daily_comment_visible(uuid);
drop function digitap_beta.daily_scope();
drop function digitap_beta.check_daily_result();
drop policy coop_daily_read_insert on digitap_beta.coop_daily_reads;
drop policy coop_daily_read_select on digitap_beta.coop_daily_reads;
drop function digitap_beta.daily_source_allowed(uuid,uuid);
drop table digitap_beta.coop_daily_reads;
drop index public.coop_result_per_mandate_source;
alter table public.comentarios_grupo_privado
 drop column coop_source_id,
 add constraint comentarios_grupo_privado_mandato_codex_id_key unique(mandato_codex_id);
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
commit;
