-- Reverse 20270101015000 and 20270101014500 only before any logo work exists.
begin;
lock table digitap_beta.logo_request_attachment, digitap_beta.ale_local_response in access exclusive mode;
do $$
begin
  if exists (select 1 from digitap_beta.logo_request_attachment) or
     exists (select 1 from digitap_beta.ale_local_response where executor='png') then
    raise exception 'Preserve logo attachments, approvals and receipts before rolling back';
  end if;
end $$;
drop function digitap_beta.logo_daily_operation(uuid,uuid,text,uuid,text,text,text,bytea,jsonb);
alter table digitap_beta.ale_local_response
  drop constraint ale_local_response_executor_check,
  add constraint ale_local_response_executor_check check (executor='llama-uds');
drop table digitap_beta.logo_request_attachment;
commit;
