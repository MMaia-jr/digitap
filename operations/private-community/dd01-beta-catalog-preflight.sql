-- DD-01 only. Aggregate readback, no interaction with the execution queue.
-- Compare the full ledger digest (one LF per version) with custody and the restored copy.
begin transaction isolation level repeatable read read only;
set local statement_timeout='10s';
set local lock_timeout='2s';
set local search_path=pg_catalog;
select current_setting('transaction_read_only') as read_only,
       transaction_timestamp() at time zone 'UTC' as cutoff_utc,
       count(*) as versions, max(version) as latest,
       encode(sha256(convert_to(string_agg(version,E'\n' order by version)||E'\n','UTF8')),'hex') as ledger_sha256,
       (select count(*) from public.comentarios_grupo_privado) as private_comment_count
  from supabase_migrations.schema_migrations;
select rolname,rolsuper,rolbypassrls,rolinherit,rolcreaterole,rolcreatedb,rolreplication,rolcanlogin
  from pg_roles where rolname='digitap_beta_coop';
select c.oid::regclass as relation,c.relrowsecurity,c.relforcerowsecurity,
       (select count(*) from pg_policy p where p.polrelid=c.oid) as policies
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where (n.nspname='digitap_beta' and c.relname in
          ('coop_browser_requests','coop_daily_reads','ale_local_response','ale_execution_observations','logo_request_attachment'))
    or (n.nspname='public' and c.relname in ('comentarios_grupo_privado','mandatos_codex_grupo','operacoes_engenharia'))
 order by 1;
select p.oid::regprocedure as signature,pg_get_function_result(p.oid) as result,
       p.prosecdef,has_function_privilege('digitap_beta_coop',p.oid,'EXECUTE') as coop_execute
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='digitap_beta' and p.proname in
       ('daily_scope','daily_participant','daily_source_allowed','stamp_ale_observation','logo_daily_operation')
 order by 1;
select exists(select 1 from pg_attribute where attrelid='digitap_beta.coop_browser_requests'::regclass
              and attname='participant_id' and atttypid='uuid'::regtype and not attisdropped) as participant_uuid,
       has_column_privilege('digitap_beta_coop','digitap_beta.coop_daily_reads','source_id','SELECT') as read_source,
       has_column_privilege('digitap_beta_coop','digitap_beta.coop_daily_reads','mandate_id','SELECT') as read_mandate,
       (select count(*) from pg_auth_members am where am.member='digitap_beta_coop'::regrole) as memberships;
rollback;
