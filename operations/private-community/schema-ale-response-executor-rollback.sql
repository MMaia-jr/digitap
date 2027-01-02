-- Reverse 20270102120000 before any named response grant is issued.
-- If used, revert application code with the gate disabled and retain the ledger.
begin;
lock table digitap_beta.ale_local_response in access exclusive mode;
do $$
begin
  if exists (select 1 from digitap_beta.ale_local_response where executor like 'response:%') then
    raise exception 'named response grants exist; preserve the ledger and use application rollback';
  end if;
end
$$;
alter table digitap_beta.ale_local_response
  drop constraint ale_local_response_executor_check,
  add constraint ale_local_response_executor_check check (executor in ('llama-uds','png'));
commit;
