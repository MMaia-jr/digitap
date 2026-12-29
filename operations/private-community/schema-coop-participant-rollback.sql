-- Local only. Never remove a declaration, successor link or attribution.
begin;
lock table digitap_beta.coop_browser_requests in access exclusive mode;
do $$ begin
  if exists(select 1 from digitap_beta.coop_browser_requests
    where declaration is not null or participant_id is not null or replaces_id is not null or requested_purpose is not null) then
    raise exception 'PARTICIPANT_EVIDENCE_EXISTS' using errcode='23514';
  end if;
end $$;
drop function digitap_beta.daily_participant(uuid);
drop trigger coop_participant_provenance on digitap_beta.coop_browser_requests;
drop function digitap_beta.pin_participant();
alter table digitap_beta.coop_browser_requests
  drop constraint coop_predecessor_in_activity,
  drop constraint coop_participant_activity_key,
  drop column replaces_id, drop column participant_id, drop column declaration, drop column requested_purpose;
commit;
