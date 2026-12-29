-- Reversal before any request only. Never remove requests, decisions or provenance.
begin;
do $$ begin
 if exists (select 1 from digitap_beta.coop_browser_requests) then
  raise exception 'Preserve browser admission history and its provenance' using errcode='23514';
 end if;
end $$;
drop table digitap_beta.coop_browser_requests;
-- No CASCADE: a later object blocks rollback rather than being deleted.
drop schema digitap_beta;
commit;
