-- Safe only before any GPT request is recorded; preserve all provenance otherwise.
begin;
do $$ begin
  if exists(select 1 from digitap_beta.coop_browser_requests where agent='GPT') then
    raise exception 'GPT admission history exists; rollback would invalidate evidence.' using errcode='23514';
  end if;
end $$;
alter table digitap_beta.coop_browser_requests
  drop constraint coop_browser_requests_agent_check,
  add constraint coop_browser_requests_agent_check
    check (agent in ('Muse/TxAI','Codex')),
  drop constraint coop_browser_continuation_requester_only,
  add constraint coop_browser_continuation_muse_only
    check (continuation_id is null or
      (agent='Muse/TxAI' and status in ('approved','revoked')));
commit;
