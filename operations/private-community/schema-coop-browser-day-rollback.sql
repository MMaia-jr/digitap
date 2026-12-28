-- REVIEW ONLY. Preserve historical admissions that exceed the previous limits.
begin;
do $$ begin
  if exists (select 1 from digitap_beta.coop_browser_requests
      where approved_minutes > 60 and agent <> 'Codex') or
     exists (select 1 from digitap_beta.coop_browser_requests
      where approved_minutes > 480 and agent = 'Codex') or
     exists (select 1 from digitap_beta.coop_browser_requests
      where claim_deadline > created_at + interval '10 minutes 5 seconds') then
    raise exception '24-hour admissions exist; preserve admission history.' using errcode='23514';
  end if;
end $$;
alter table digitap_beta.coop_browser_requests
  alter column claim_deadline set default (clock_timestamp() + interval '10 minutes'),
  drop constraint coop_browser_requests_check,
  add constraint coop_browser_requests_check
    check (claim_deadline > created_at and
      claim_deadline <= created_at + interval '10 minutes 5 seconds'),
  drop constraint coop_browser_requests_approved_minutes_check,
  add constraint coop_browser_requests_approved_minutes_check
    check (approved_minutes between 1 and 60 or
      (agent = 'Codex' and approved_minutes between 61 and 480));
commit;
