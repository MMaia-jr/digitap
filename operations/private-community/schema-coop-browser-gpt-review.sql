-- Focal Beta migration: add GPT to the existing browser-admission request contract.
-- Apply only after backup/catalog qualification and approval of this exact delta.
begin;
alter table digitap_beta.coop_browser_requests
  drop constraint coop_browser_requests_agent_check,
  add constraint coop_browser_requests_agent_check
    check (agent in ('Muse/TxAI','Codex','GPT')),
  drop constraint coop_browser_continuation_muse_only,
  add constraint coop_browser_continuation_requester_only
    check (continuation_id is null or
      (agent in ('Muse/TxAI','GPT') and status in ('approved','revoked')));
commit;
