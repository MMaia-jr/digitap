-- REVIEW ONLY; do not run on shared/hosted environments without approval.
begin;
drop function digitap_beta.gpt_daily_connection(text,text,uuid,uuid,text,jsonb);
drop table digitap_beta.gpt_daily_connections;
commit;
