-- Closed Beta candidate. A remembered relationship never extends a mandate.
-- The existing request digest is the proof of possession; no new identity store.
begin;
alter table digitap_beta.coop_browser_requests
 add column remembered boolean not null default false,
 add column remembered_last_used timestamptz,
 add constraint coop_browser_remembered_scope check (
   not remembered or (status in ('approved','revoked') and continuation_id is not null)
 );
commit;
