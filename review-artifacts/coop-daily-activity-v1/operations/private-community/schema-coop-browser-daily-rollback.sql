-- Refuse rollback if a daily approval would become invalid or lose provenance.
begin;
do $$ begin
  if exists(select 1 from digitap_beta.coop_browser_requests
    where approved_minutes=1440 or (remembered and continuation_id is null)
      or claim_deadline>created_at+interval '10 minutes 5 seconds') then
    raise exception 'COOP_DAILY_HISTORY_PRESENT' using errcode='23514';
  end if;
end $$;
alter table digitap_beta.coop_browser_requests
  alter column claim_deadline set default (clock_timestamp()+interval '10 minutes'),
  drop constraint coop_browser_claim_window_check,
  add constraint coop_browser_claim_window_legacy_check check (
    claim_deadline>created_at and claim_deadline<=created_at+interval '10 minutes 5 seconds'),
  drop constraint coop_browser_requests_approved_minutes_check,
  add constraint coop_browser_requests_approved_minutes_check check (
    approved_minutes between 1 and 60 or
    (agent='Codex' and approved_minutes between 61 and 480)
  ),
  drop constraint coop_browser_remembered_scope,
  add constraint coop_browser_remembered_scope check (
    (not remembered and remembered_digest is null and remembered_last_used is null) or
    (remembered and status in ('approved','revoked') and continuation_id is not null)
  );
commit;
