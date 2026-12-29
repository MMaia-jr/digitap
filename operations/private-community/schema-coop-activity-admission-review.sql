-- LOCAL CANDIDATE ONLY. Apply after schema-coop-daily-activity-review.sql.
-- No new table, role or privilege. Human consent remains the mandate anchor.
begin;
create or replace function digitap_beta.daily_source_allowed(target_mandate uuid,target_source uuid)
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
     -- A human source referenced by an admission is consent, not executable work.
     -- Do not exclude an agent contribution selected for legacy response approval.
     and not (s.mandato_codex_id is null and exists(
       select 1 from digitap_beta.coop_browser_requests consent
       where consent.source_id=s.id and consent.group_id=s.grupo_id
         and consent.activity_id=s.atividade_id))
     and (s.id=case when m.finalidade='revisar' then r.continuation_id else r.source_id end
       or s.criado_em>=r.decided_at)
     and ((m.finalidade in ('solicitar','revisar')
       and ((s.autor_sujeito_id=g.titular_id and s.mandato_codex_id is null)
         or (s.mandato_codex_id=m.id and s.coop_source_id is null)
         or (s.mandato_codex_id is not null and exists(
           select 1 from public.mandatos_codex_grupo responder
           join public.comentarios_grupo_privado own on own.id=coalesce(s.coop_source_id,responder.solicitacao_id)
           where responder.id=s.mandato_codex_id and responder.finalidade='responder' and responder.agente=s.autor_nome
             and (m.finalidade='solicitar' or responder.agente='Codex')
             and responder.grupo_id=m.grupo_id and own.mandato_codex_id=m.id))))
       or (m.finalidade='responder'
         and s.autor_sujeito_id=g.titular_id and s.mandato_codex_id is null
         and exists(select 1 from public.comentarios_grupo_privado consent
           where consent.id=r.source_id and consent.grupo_id=r.group_id
             and consent.atividade_id=r.activity_id and consent.tipo='comentario'
             and consent.autor_sujeito_id=g.titular_id and consent.mandato_codex_id is null))
       or (m.finalidade='responder' and s.mandato_codex_id is not null
         -- Peer reviews are results on an existing source, never new assignments.
         -- Preserve only a historical item the owner selected explicitly.
         and (s.id=r.source_id or s.coop_source_id is null)
         and exists(select 1 from public.mandatos_codex_grupo origin
           where origin.id=s.mandato_codex_id and origin.grupo_id=s.grupo_id and origin.agente=s.autor_nome and origin.finalidade in ('solicitar','revisar')
             and (origin.finalidade='solicitar' or s.id=r.source_id or exists(
               select 1 from digitap_beta.coop_browser_requests daily
               where daily.mandate_id=origin.id and daily.approved_minutes=1440 and daily.claimed_at is not null))
             and ((m.agente='Codex' and origin.agente in ('GPT','Muse/TxAI'))
               or exists(select 1 from public.comentarios_grupo_privado consent
                 where consent.id=r.source_id and consent.pedido_id=r.id
                   and consent.grupo_id=r.group_id and consent.atividade_id=r.activity_id
                   and consent.autor_sujeito_id=g.titular_id and consent.mandato_codex_id is null))))
       or (m.finalidade='revisar' and s.id=r.continuation_id and m.agente in ('GPT','Muse/TxAI') and s.autor_nome='Codex'
         and exists(select 1 from public.mandatos_codex_grupo origin
           join public.comentarios_grupo_privado request on request.grupo_id=origin.grupo_id
             and request.id=coalesce(s.coop_source_id,origin.solicitacao_id)
           where origin.id=s.mandato_codex_id and origin.grupo_id=s.grupo_id and origin.agente='Codex'
             and request.autor_nome=m.agente and request.atividade_id=r.activity_id))));
$$;
revoke all on function digitap_beta.daily_source_allowed(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function digitap_beta.daily_source_allowed(uuid,uuid) to digitap_beta_coop;

create or replace function digitap_beta.daily_comment_visible(target uuid)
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
     or (m.finalidade='responder' and exists(select 1 from public.comentarios_grupo_privado own
       where own.id=coalesce(c.coop_source_id,m.solicitacao_id)
         and own.mandato_codex_id=current_mandate))
     or exists(select 1 from public.comentarios_grupo_privado answer
       join public.mandatos_codex_grupo responder on responder.id=answer.mandato_codex_id
       where responder.finalidade='responder' and coalesce(answer.coop_source_id,responder.solicitacao_id)=c.id
         and digitap_beta.daily_source_allowed(current_mandate,answer.id))));
end;
$$;
revoke all on function digitap_beta.daily_comment_visible(uuid) from public,anon,authenticated,service_role;
grant execute on function digitap_beta.daily_comment_visible(uuid) to digitap_beta_coop;
commit;
