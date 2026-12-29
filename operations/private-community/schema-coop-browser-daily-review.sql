-- Closed Beta only. One activity mandate lasts at most 24 hours.
-- Its first-party HTTP session is revocable and cannot extend that expiry.
begin;
do $$ declare old_name text; begin
  select conname into old_name from pg_constraint
    where conrelid='digitap_beta.coop_browser_requests'::regclass and contype='c'
      and pg_get_constraintdef(oid) like '%claim_deadline%created_at%';
  if old_name is null then raise exception 'CLAIM_WINDOW_CONSTRAINT_NOT_FOUND'; end if;
  execute format('alter table digitap_beta.coop_browser_requests drop constraint %I',old_name);
end $$;
alter table digitap_beta.coop_browser_requests
  alter column claim_deadline set default (clock_timestamp()+interval '2 hours'),
  add constraint coop_browser_claim_window_check check (
    claim_deadline>created_at and claim_deadline<=created_at+interval '2 hours 5 seconds'),
  drop constraint coop_browser_requests_approved_minutes_check,
  add constraint coop_browser_requests_approved_minutes_check check (
    approved_minutes between 1 and 60 or
    (agent='Codex' and approved_minutes between 61 and 480) or
    (approved_minutes=1440 and remembered)
  ),
  drop constraint coop_browser_remembered_scope,
  add constraint coop_browser_remembered_scope check (
    (not remembered and remembered_digest is null and remembered_last_used is null) or
    (remembered and status in ('approved','revoked') and
      (continuation_id is not null or approved_minutes=1440))
  );
commit;
