-- REVIEW ONLY. Apply only to the closed Beta after focal authorization.
-- A Codex response may use one workday; requester mandates stay at one hour.
begin;
alter table digitap_beta.coop_browser_requests
  drop constraint coop_browser_requests_approved_minutes_check,
  add constraint coop_browser_requests_approved_minutes_check
    check (approved_minutes between 1 and 60 or
      (agent = 'Codex' and approved_minutes between 61 and 480));
commit;
