-- REVIEW ONLY. Beta closed; apply after backup, focal review and founder authorization.
-- Admission remains bound to one agent, activity, source and revocable mandate.
begin;
alter table digitap_beta.coop_browser_requests
  alter column claim_deadline set default (clock_timestamp() + interval '24 hours'),
  drop constraint coop_browser_requests_check,
  add constraint coop_browser_requests_check
    check (claim_deadline > created_at and
      claim_deadline <= created_at + interval '24 hours 5 seconds'),
  drop constraint coop_browser_requests_approved_minutes_check,
  add constraint coop_browser_requests_approved_minutes_check
    check (approved_minutes between 1 and 1440);
commit;
