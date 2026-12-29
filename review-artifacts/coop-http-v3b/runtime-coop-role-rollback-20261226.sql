-- Roll back only the dedicated cooperation runtime identity. Preserve all
-- activities, contributions, mandates, revocations and memory records.
-- Turn the cooperative gate off and stop its pool before applying.
begin;
drop policy if exists coop_memory_subject_read on public.sujeitos_publicadores;
drop policy if exists coop_memory_project_read on public.projetos;
drop policy if exists coop_memory_context_read on public.contextos_memoria;
drop policy if exists coop_memory_record_read on public.registros_memoria;
drop policy if exists coop_memory_binding_read on public.memorias_grupo_privado;
drop policy if exists coop_binding_lock_no_write on public.vinculos_clientes_coop;
drop policy if exists coop_binding_read on public.vinculos_clientes_coop;
drop policy if exists coop_mandate_issue_counterpart on public.mandatos_codex_grupo;
drop policy if exists coop_mandate_lock_and_read_mark on public.mandatos_codex_grupo;
drop policy if exists coop_mandate_read on public.mandatos_codex_grupo;
drop policy if exists coop_comment_insert on public.comentarios_grupo_privado;
drop policy if exists coop_comment_read on public.comentarios_grupo_privado;
drop policy if exists coop_group_read on public.grupos_privados;
revoke all on public.grupos_privados,public.comentarios_grupo_privado,
 public.mandatos_codex_grupo,public.vinculos_clientes_coop,
 public.memorias_grupo_privado,public.registros_memoria,
 public.contextos_memoria,public.projetos,public.sujeitos_publicadores from digitap_beta_coop;
revoke all on sequence public.comentarios_grupo_privado_ordem_seq from digitap_beta_coop;
revoke execute on function public.coop_current_scope() from digitap_beta_coop;
drop function public.coop_current_scope();
revoke usage on schema public from digitap_beta_coop;
drop role digitap_beta_coop;
commit;
