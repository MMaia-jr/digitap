-- Safe only before a continuation is approved. Otherwise retain provenance and
-- roll the application back with its gate off; never delete a legitimate request.
begin;
do $$ begin
 if exists (select 1 from digitap_beta.coop_browser_requests where continuation_id is not null) then
  raise exception 'Preserve approved continuation provenance' using errcode='23514';
 end if;
end $$;
alter table digitap_beta.coop_browser_requests
 drop constraint coop_browser_continuation_same_group,
 drop constraint coop_browser_continuation_muse_only,
 drop column continuation_id;
commit;
