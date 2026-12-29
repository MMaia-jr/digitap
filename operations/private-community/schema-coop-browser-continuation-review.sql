-- Candidate only. Apply to the closed Beta after catalog check, backup, review and authorization.
-- Keep the fresh human source unique; the selected historical answer is a separate,
-- owner-approved reference. The agent runtime receives no access to this table.
begin;
alter table digitap_beta.coop_browser_requests
 add column continuation_id uuid,
 add constraint coop_browser_continuation_muse_only
   check (continuation_id is null or (agent='Muse/TxAI' and status in ('approved','revoked'))),
 add constraint coop_browser_continuation_same_group
   foreign key (group_id,continuation_id)
   references public.comentarios_grupo_privado(grupo_id,id) on delete restrict;
commit;
