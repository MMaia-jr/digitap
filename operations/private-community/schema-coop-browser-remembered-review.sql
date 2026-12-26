-- Closed Beta candidate. A remembered relationship never extends a mandate.
-- A separate digest proves the remembered relation; it is never a mandate bearer.
begin;
alter table digitap_beta.coop_browser_requests
 add column remembered boolean not null default false,
 add column remembered_digest text unique check (remembered_digest ~ '^[0-9a-f]{64}$'),
 add column remembered_last_used timestamptz,
 add constraint coop_browser_remembered_scope check (
   (not remembered and remembered_digest is null and remembered_last_used is null)
   or (remembered and status in ('approved','revoked') and continuation_id is not null)
 );
commit;
