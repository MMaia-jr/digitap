-- Disposable only. Uses the DD01 synthetic claimed mandate, task and read.
-- psql ON_ERROR_STOP, no hosted connection. Supply a private empty cluster.
select gen_random_uuid() as first_attempt,gen_random_uuid() as second_attempt \gset
set session authorization digitap_beta_coop;
select set_config('digitap.coop.digest',repeat('b',64),false) is not null as scoped \gset
select id as m, group_id as g,activity_id as a,(digitap_beta.daily_participant(null)->>'id')::uuid as p
from digitap_beta.daily_scope() \gset
select source_id as src from digitap_beta.coop_daily_reads where mandate_id=:'m' \gset
prepare report(uuid,uuid,uuid,uuid,uuid,uuid,int,text) as
 insert into digitap_beta.ale_execution_observations
 (mandate_id,participant_id,group_id,activity_id,source_id,attempt_id,sequence,phase)
 values($1,$2,$3,$4,$5,$6,$7,$8)
 on conflict(mandate_id,source_id) do update set attempt_id=excluded.attempt_id,sequence=excluded.sequence,phase=excluded.phase;
execute report(:'m',:'p',:'g',:'a',:'src',:'first_attempt',1,'RECEIVED');
select reported_at as first_at from digitap_beta.ale_execution_observations where source_id=:'src' \gset
execute report(:'m',:'p',:'g',:'a',:'src',:'first_attempt',1,'RECEIVED');
execute report(:'m',:'p',:'g',:'a',:'src',:'second_attempt',1,'RECEIVED');
select 1/((count(*)=1 and bool_and(reported_at=:'first_at' and attempt_id=:'first_attempt'))::int) as preserved
 from digitap_beta.ale_execution_observations where source_id=:'src';
execute report(:'m',:'p',:'g',:'a',:'src',:'first_attempt',2,'PREPARED');
execute report(:'m',:'p',:'g',:'a',:'src',:'first_attempt',3,'PREPARATION_REQUESTED');
select 1/((count(*)=1 and bool_and(sequence=2 and phase='PREPARED'))::int) as monotonic
 from digitap_beta.ale_execution_observations where source_id=:'src';
execute report(:'m',:'p',:'g',:'a',:'src',:'first_attempt',3,'FINISHED');
execute report(:'m',:'p',:'g',:'a',:'src',:'second_attempt',1,'RECEIVED');
execute report(:'m',:'p',:'g',:'a',:'src',:'first_attempt',1,'RECEIVED');
select 1/((count(*)=1 and bool_and(attempt_id=:'second_attempt'))::int) as replay_denied
 from digitap_beta.ale_execution_observations where source_id=:'src';
select 1/((not has_column_privilege(current_user,'digitap_beta.ale_execution_observations','reported_at','UPDATE')
 and not has_table_privilege(current_user,'digitap_beta.ale_execution_observations','DELETE'))::int) as limited;
select set_config('digitap.coop.digest',repeat('f',64),false) is not null as switched \gset
select 1/((count(*)=0)::int) as no_session from digitap_beta.ale_execution_observations where source_id=:'src';
reset session authorization;
-- Test-only helper runs as the caller. A false positive (an accepted write)
-- is an uncaught assertion, never an expected SQL exception.
create function pg_temp.must_deny(stmt text) returns void language plpgsql security invoker as $$
begin
  execute stmt;
  raise exception 'UNEXPECTED_WRITE';
exception when insufficient_privilege or check_violation then return;
end $$;
set session authorization digitap_beta_coop;
select set_config('digitap.coop.digest',repeat('b',64),false) is not null as configured \gset
select pg_temp.must_deny(format('execute report(%L,%L,%L,%L,%L,%L,1,''RECEIVED'')',
 :'m',:'p',:'g',gen_random_uuid(),:'src',gen_random_uuid())) as activity_denied;
select pg_temp.must_deny(format('execute report(%L,%L,%L,%L,%L,%L,1,''RECEIVED'')',
 :'m',gen_random_uuid(),:'g',:'a',:'src',gen_random_uuid())) as identity_denied;
select pg_temp.must_deny(format('execute report(%L,%L,%L,%L,%L,%L,1,''RECEIVED'')',
 gen_random_uuid(),:'p',:'g',:'a',:'src',gen_random_uuid())) as mandate_denied;
select pg_temp.must_deny(format('execute report(%L,%L,%L,%L,%L,%L,1,''RECEIVED'')',
 :'m',:'p',:'g',:'a',gen_random_uuid(),gen_random_uuid())) as source_denied;
select pg_temp.must_deny('update digitap_beta.ale_execution_observations set reported_at=clock_timestamp()') as clock_denied;
select pg_temp.must_deny('delete from digitap_beta.ale_execution_observations') as deletion_denied;
reset session authorization;

-- Only the synthetic fixture reaches this owner-side revocation.
with revoked as (
  update public.mandatos_codex_grupo set revogado_em=clock_timestamp()
  where id=:'m' and revogado_em is null and expira_em>clock_timestamp()
  returning id
)
select 1/((count(*)=1)::int) as revoked_while_live from revoked;
set session authorization digitap_beta_coop;
select 1/((count(*)=0)::int) as revoked_hidden from digitap_beta.ale_execution_observations;
select pg_temp.must_deny(format('execute report(%L,%L,%L,%L,%L,%L,1,''RECEIVED'')',
 :'m',:'p',:'g',:'a',:'src',gen_random_uuid()));
reset session authorization;
