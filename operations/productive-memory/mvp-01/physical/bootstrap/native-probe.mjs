import {readFileSync} from 'node:fs';
import {reviewedObserverShell} from './native-observer.mjs';
import {namespace,images,patchedSource} from './create-args-mvp.mjs';
const patched=readFileSync(patchedSource,'utf8');
const helper=patched.slice(patched.indexOf('digitap_private_psql() {'),patched.indexOf('\nexport PGDATABASE=')).replace(' else\n  printf', ' else\n  private_status=$?\n  printf').replace('return 1','return "$private_status"');
if(!helper.includes("PGOPTIONS='")||!helper.includes('DIGITAP_BOOTSTRAP_PASSWORD_FAILED'))throw Error('PROBE_HELPER_MISMATCH');
// This is stdin for docker exec -i; it contains no runtime password. No -e secret,
// shell -c interpolation, psql -v secret or connection URL is used in argv.
export const probeStdin=`#!/bin/sh
set -eu
case "$-" in *x*) exit 91;; esac
export PGPASSWORD="$POSTGRES_PASSWORD" PGDATABASE=postgres PGHOST="$DIGITAP_PROBE_BACKEND_ADDRESS" PGPORT=5432
${helper}
${reviewedObserverShell}
digitap_argv_begin probe 6
# Verify TCP authentication succeeds with the configured password.
psql -X --no-password -U supabase_admin -At <<'SQL'
SELECT 'MVP01_CORRECT_PASSWORD_OK';
SELECT 'MVP01_CLIENT_ADDRESS ' || inet_client_addr()::text;
SELECT 'MVP01_SERVER_ADDRESS ' || inet_server_addr()::text;
SELECT 'MVP01_AUDIT_BEFORE ' || jsonb_build_object('log_statement',current_setting('log_statement',true),'log_duration',current_setting('log_duration',true),'log_min_duration_statement',current_setting('log_min_duration_statement',true),'log_min_duration_sample',current_setting('log_min_duration_sample',true),'log_min_error_statement',current_setting('log_min_error_statement',true),'log_parameter_max_length',current_setting('log_parameter_max_length',true),'log_parameter_max_length_on_error',current_setting('log_parameter_max_length_on_error',true),'pgaudit.log',current_setting('pgaudit.log',true))::text;
SQL
# The expected negative result is accepted only after a working client succeeds.
correct_password="$PGPASSWORD"
export PGPASSWORD="mvp01-incorrect-$correct_password"
if psql -X --no-password -U supabase_admin -At <<'SQL'
SELECT 'MVP01_WRONG_PASSWORD_MUST_FAIL';
SQL
then
 printf '%s\n' 'MVP01_WRONG_PASSWORD_ACCEPTED';exit 92
else
 negative_status=$?
 [ "$negative_status" -eq 2 ] || exit 94
fi
export PGPASSWORD="$correct_password"
unset correct_password
printf '%s\n' 'MVP01_WRONG_PASSWORD_REJECTED'
# A native credential operation on a deliberately nonexistent role must fail.
psql -X -v ON_ERROR_STOP=1 --no-password -U supabase_admin -At <<'SQL'
DO $body$ BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mvp01_deliberately_absent_role') THEN RAISE EXCEPTION 'MVP01_INVALID_TEST_ROLE_EXISTS'; END IF; END $body$;
SQL
# SQL includes the actual password through psql getenv, never process arguments.
if digitap_private_psql -X -v ON_ERROR_STOP=1 --no-password -U supabase_admin <<'SQL'
\\getenv digitap_bootstrap_password PGPASSWORD
ALTER ROLE mvp01_deliberately_absent_role WITH PASSWORD :'digitap_bootstrap_password';
SQL
then
 printf '%s\n' 'MVP01_INVALID_SECRET_OPERATION_ACCEPTED';exit 93
else
 negative_status=$?
 [ "$negative_status" -eq 3 ] || exit 95
fi
printf '%s\n' 'MVP01_INVALID_SECRET_OPERATION_REJECTED'
# Ordinary migration-style -f clients keep the native audit settings intact.
cat > /tmp/mvp01-audit-sentinel.sql <<'SQL'
SELECT 'MVP01_ORDINARY_MIGRATION_AUDIT_SENTINEL';
SQL
psql -X -v ON_ERROR_STOP=1 --no-password -U supabase_admin -f /tmp/mvp01-audit-sentinel.sql
psql -X -v ON_ERROR_STOP=1 --no-password -U supabase_admin -At <<'SQL'
SELECT 'MVP01_ORDINARY_CLIENT_AUDIT_SENTINEL';
SELECT 'MVP01_AUDIT_AFTER ' || jsonb_build_object('log_statement',current_setting('log_statement',true),'log_duration',current_setting('log_duration',true),'log_min_duration_statement',current_setting('log_min_duration_statement',true),'log_min_duration_sample',current_setting('log_min_duration_sample',true),'log_min_error_statement',current_setting('log_min_error_statement',true),'log_parameter_max_length',current_setting('log_parameter_max_length',true),'log_parameter_max_length_on_error',current_setting('log_parameter_max_length_on_error',true),'pgaudit.log',current_setting('pgaudit.log',true))::text;
SELECT pg_sleep(2); -- window for native /proc argv readback
SQL
digitap_argv_done
printf '%s\n' 'MVP01_PROBE_COMPLETE'
`;
function nativeDbExecArgv(branch,ownerUid){
 if(!['unset','set'].includes(branch))throw Error('PROBE_BRANCH');
 if(!Number.isInteger(ownerUid)||ownerUid<0)throw Error('PROBE_OWNER');
 return ['exec','--user',String(ownerUid),'-i',namespace+(branch==='set'?'-probe-db':'-db'),'sh','-s'];
}
export function nativeProbeCommand(branch,ownerUid,backendAddress){
 if(!/^192\.168\.240\.(?:[2-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-4])$/.test(backendAddress??''))throw Error('PROBE_DESTINATION');
 return {image:images.db,argv:nativeDbExecArgv(branch,ownerUid),stdin:probeStdin.replace('set -eu\n','set -eu\nDIGITAP_PROBE_BACKEND_ADDRESS='+backendAddress+'\n'),timeoutMs:30000,expectedExit:0};
}
export const schemaReadbackSQL=String.raw`SELECT jsonb_build_object(
 'nativeDbmateLedger',to_regclass('public.schema_migrations') IS NOT NULL,
 'schemas',(SELECT jsonb_agg(nspname ORDER BY nspname) FROM pg_namespace WHERE nspname IN ('auth','storage','extensions')),
 'relations',(SELECT jsonb_agg(n.nspname||'.'||c.relname ORDER BY n.nspname,c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('auth','storage') AND c.relkind IN ('r','p','v')),
 'extensions',(SELECT jsonb_agg(extname ORDER BY extname) FROM pg_extension)
);
SELECT jsonb_agg(jsonb_build_object('name',rolname,'login',rolcanlogin,'superuser',rolsuper,'inherit',rolinherit,'createdb',rolcreatedb,'createrole',rolcreaterole,'replication',rolreplication,'bypassrls',rolbypassrls,'memberships',(SELECT coalesce(jsonb_agg(parent.rolname ORDER BY parent.rolname),'[]'::jsonb) FROM pg_auth_members membership JOIN pg_roles parent ON parent.oid=membership.roleid WHERE membership.member=pg_roles.oid)) ORDER BY rolname) FROM pg_roles WHERE rolname !~ '^pg_';
`;
export function nativeReadbackCommand(branch,ownerUid){
 const argv=nativeDbExecArgv(branch,ownerUid);
 return {argv,timeoutMs:30000,expectedExit:0,stdin:`#!/bin/sh
set -eu
export PGPASSWORD="$POSTGRES_PASSWORD" PGDATABASE=postgres PGHOST=127.0.0.1 PGPORT=5432
${reviewedObserverShell}
digitap_argv_begin readback 1
psql -X -At --no-password -v ON_ERROR_STOP=1 -U supabase_admin <<'MVP01_READBACK_SQL'
${schemaReadbackSQL}
MVP01_READBACK_SQL
digitap_argv_done
printf '%s\n' MVP01_SCHEMA_DUMP_BEGIN
pg_dump --no-password -U supabase_admin -d postgres --schema-only --exclude-table=public.schema_migrations
printf '%s\n' MVP01_AUX_SCHEMA_DUMP_BEGIN
pg_dump --no-password -U supabase_admin -d _supabase --schema-only
printf '%s\n' MVP01_AUX_SCHEMA_DUMP_END
printf '%s\n' MVP01_SCHEMA_DUMP_END
`};
}
