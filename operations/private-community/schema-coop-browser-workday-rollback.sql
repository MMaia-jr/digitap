-- REVIEW ONLY. Never remove a constraint while longer admissions exist.
begin;
do $$ begin
  if exists (select 1 from digitap_beta.coop_browser_requests where approved_minutes > 60) then
    raise exception 'Longer admissions exist; preserve admission history.' using errcode='23514';
  end if;
end $$;
alter table digitap_beta.coop_browser_requests
  drop constraint coop_browser_requests_approved_minutes_check,
  add constraint coop_browser_requests_approved_minutes_check
    check (approved_minutes between 1 and 60);
commit;
