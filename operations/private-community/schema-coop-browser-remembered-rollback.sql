-- Only before any remembered client has used the feature; preserve provenance.
begin;
do $$ begin
 if exists (select 1 from digitap_beta.coop_browser_requests where remembered) then
  raise exception 'Remembered relationships exist; revoke them and retain the schema/history.'
    using errcode='23514';
 end if;
end $$;
alter table digitap_beta.coop_browser_requests
 drop constraint coop_browser_remembered_scope,
 drop column remembered_last_used,
 drop column remembered_digest,
 drop column remembered;
commit;
