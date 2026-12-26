-- REVIEW CANDIDATE ONLY. Apply after the five cooperative schema fixtures.
-- No credential is included. The dedicated login remains unusable until its
-- password is delivered by a separately authorized secret channel.
begin;
create role digitap_beta_coop login noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls password null;
grant usage on schema public to digitap_beta_coop;

-- The bearer digest is set transaction-locally by the agent route before any
-- protected query. The definer sees only one active, individually bound scope.
create function public.coop_current_scope()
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
revoke all on function public.coop_current_scope() from public,anon,authenticated,service_role;
grant execute on function public.coop_current_scope() to digitap_beta_coop;

grant select on public.grupos_privados,public.comentarios_grupo_privado,
 public.mandatos_codex_grupo to digitap_beta_coop;
grant select(id,agente,revogado_em) on public.vinculos_clientes_coop to digitap_beta_coop;
grant insert on public.comentarios_grupo_privado,public.mandatos_codex_grupo to digitap_beta_coop;
grant usage on sequence public.comentarios_grupo_privado_ordem_seq to digitap_beta_coop;
grant update(lido_em) on public.mandatos_codex_grupo to digitap_beta_coop;
-- FOR SHARE needs UPDATE privilege and an UPDATE USING policy. WITH CHECK false
-- makes an actual UPDATE impossible, including revocation by this runtime.
grant update(revogado_em) on public.vinculos_clientes_coop to digitap_beta_coop;

create policy coop_group_read on public.grupos_privados for select to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where s.group_id=id));
create policy coop_comment_read on public.comentarios_grupo_privado for select to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where s.group_id=grupo_id));
create policy coop_comment_insert on public.comentarios_grupo_privado for insert to digitap_beta_coop
 with check (exists(select 1 from public.coop_current_scope() s
  where s.group_id=grupo_id and s.mandate_id=mandato_codex_id
    and s.agent=autor_nome and autor_conta_id is null and autor_sujeito_id is null));

create policy coop_mandate_read on public.mandatos_codex_grupo for select to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where s.group_id=grupo_id));
create policy coop_mandate_lock_and_read_mark on public.mandatos_codex_grupo for update to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where s.mandate_id=id))
 with check (exists(select 1 from public.coop_current_scope() s where s.mandate_id=id));
create policy coop_mandate_issue_counterpart on public.mandatos_codex_grupo for insert to digitap_beta_coop
 with check (exists(select 1 from public.coop_current_scope() s
  join public.comentarios_grupo_privado c on c.grupo_id=s.group_id
   and c.id=solicitacao_id and c.mandato_codex_id=s.mandate_id and c.autor_nome=s.agent
  where not s.memory_only and not somente_memoria
   and s.group_id=grupo_id and expira_em<=s.expires_at
   and s.group_id::text=nullif(current_setting('digitap.coop.window_group',true),'')
   and vinculo_cliente::text=case when agente='Codex'
     then nullif(current_setting('digitap.coop.codex_binding',true),'')
     else nullif(current_setting('digitap.coop.muse_binding',true),'') end
   and ((s.agent='Muse/TxAI' and agente='Codex' and finalidade='responder')
     or (s.agent='Codex' and agente='Muse/TxAI' and finalidade='revisar'))));

create policy coop_binding_read on public.vinculos_clientes_coop for select to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where
  id=s.binding_id or (s.group_id::text=nullif(current_setting('digitap.coop.window_group',true),'')
   and ((agente='Muse/TxAI' and id::text=nullif(current_setting('digitap.coop.muse_binding',true),''))
     or (agente='Codex' and id::text=nullif(current_setting('digitap.coop.codex_binding',true),''))))));
create policy coop_binding_lock_no_write on public.vinculos_clientes_coop for update to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where
  id=s.binding_id or (s.group_id::text=nullif(current_setting('digitap.coop.window_group',true),'')
   and ((agente='Muse/TxAI' and id::text=nullif(current_setting('digitap.coop.muse_binding',true),''))
     or (agente='Codex' and id::text=nullif(current_setting('digitap.coop.codex_binding',true),''))))))
 with check (false);

-- Read-only continuity for an independently admitted memory-only mandate.
-- No write privilege is granted to the agent on Memory Viva tables.
grant select on public.memorias_grupo_privado,public.registros_memoria,
 public.contextos_memoria,public.projetos,public.sujeitos_publicadores to digitap_beta_coop;
create policy coop_memory_binding_read on public.memorias_grupo_privado for select to digitap_beta_coop
 using (exists(select 1 from public.coop_current_scope() s where s.memory_only and s.group_id=grupo_id));
create policy coop_memory_record_read on public.registros_memoria for select to digitap_beta_coop
 using (not publica and exists(select 1 from public.memorias_grupo_privado m
  join public.coop_current_scope() s on s.memory_only and s.group_id=m.grupo_id
  where m.memoria_id=public.registros_memoria.id));
create policy coop_memory_context_read on public.contextos_memoria for select to digitap_beta_coop
 using (exists(select 1 from public.memorias_grupo_privado m
  join public.coop_current_scope() s on s.memory_only and s.group_id=m.grupo_id
  join public.grupos_privados g on g.id=s.group_id
  where m.memoria_id=public.contextos_memoria.registro_id
    and g.projeto_id=public.contextos_memoria.projeto_id));
create policy coop_memory_project_read on public.projetos for select to digitap_beta_coop
 using (exists(select 1 from public.grupos_privados g
  join public.coop_current_scope() s on s.memory_only and s.group_id=g.id where g.projeto_id=public.projetos.id));
create policy coop_memory_subject_read on public.sujeitos_publicadores for select to digitap_beta_coop
 using (exists(select 1 from public.grupos_privados g
  join public.coop_current_scope() s on s.memory_only and s.group_id=g.id where g.titular_id=public.sujeitos_publicadores.id));
commit;
