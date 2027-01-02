-- Owner-approved execution identifiers in the existing response grant.
-- Keep RLS, revocation and column privileges from the original grants.
begin;
alter table digitap_beta.ale_local_response
  drop constraint ale_local_response_executor_check,
  add constraint ale_local_response_executor_check check (executor in ('llama-uds','png') or executor ~ '^response:[a-z0-9][a-z0-9-]{0,47}$');
commit;
