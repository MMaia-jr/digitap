#!/bin/sh
set -eu

# Fail before expanding credentials if tracing was requested by the caller.
case "$-" in *x*) printf '%s\n' 'DIGITAP_BOOTSTRAP_TRACE_DENIED' >&2; exit 1;; esac
# Only credential-bearing psql sessions get these options. Other migration
# clients inherit the original audit policy; no persistent logging changes.
digitap_private_psql() {
 if PGOPTIONS='-c log_statement=none -c log_duration=off -c log_min_duration_statement=-1 -c log_min_duration_sample=-1 -c log_min_error_statement=panic -c log_parameter_max_length=0 -c log_parameter_max_length_on_error=0 -c pgaudit.log=none' psql "$@" >/dev/null 2>&1; then
  return 0
 else
  printf '%s\n' 'DIGITAP_BOOTSTRAP_PASSWORD_FAILED' >&2
  return 1
 fi
}

#######################################
# Used by both ami and docker builds to initialise database schema.
# Env vars:
#   POSTGRES_DB        defaults to postgres
#   POSTGRES_HOST      defaults to localhost
#   POSTGRES_PORT      defaults to 5432
#   POSTGRES_PASSWORD  defaults to ""
#   USE_DBMATE         defaults to ""
# Exit code:
#   0 if migration succeeds, non-zero on error.
#######################################

export PGDATABASE="${POSTGRES_DB:-postgres}"
export PGHOST="${POSTGRES_HOST:-localhost}"
export PGPORT="${POSTGRES_PORT:-5432}"
export PGPASSWORD="${POSTGRES_PASSWORD:-}"

# if args are supplied, simply forward to dbmate
connect="$PGPASSWORD@$PGHOST:$PGPORT/$PGDATABASE?sslmode=disable"
if [ "$#" -ne 0 ]; then
	export DATABASE_URL="${DATABASE_URL:-postgres://supabase_admin:$connect}"
	exec dbmate "$@"
	exit 0
fi

db=$(cd -- "$(dirname -- "$0")" >/dev/null 2>&1 && pwd)

DIGITAP_NATIVE_PSQL=$(command -v psql) || exit 125
case "$DIGITAP_NATIVE_PSQL" in /*) ;; *) exit 125;; esac
[ -x "$DIGITAP_NATIVE_PSQL" ] || exit 125
DIGITAP_ARGV_FILE=/tmp/digitap-mvp01-psql-argv.bin
DIGITAP_ARGV_COUNT=0
digitap_argv_begin() {
 DIGITAP_ARGV_PHASE=$1 DIGITAP_ARGV_EXPECTED=$2
 umask 077
 if [ "$1" = bootstrap ]; then
  [ ! -e "$DIGITAP_ARGV_FILE" ] && [ ! -L "$DIGITAP_ARGV_FILE" ] || exit 125
  (set -C; : > "$DIGITAP_ARGV_FILE") || exit 125
 else
  [ -f "$DIGITAP_ARGV_FILE" ] && [ ! -L "$DIGITAP_ARGV_FILE" ] || exit 125
 fi
 [ "$(stat -c %a "$DIGITAP_ARGV_FILE")" = 600 ] || exit 125
 [ "$(stat -c %u "$DIGITAP_ARGV_FILE")" = "$(id -u)" ] || exit 125
 printf '%s\000' MVP01_ARGV_V1 "$1" "$2" "$(id -u)" 600 >> "$DIGITAP_ARGV_FILE" || exit 125
}
psql() {
 DIGITAP_ARGV_COUNT=$((DIGITAP_ARGV_COUNT + 1))
 printf '%s\000' CALL "$(($#+1))" "$DIGITAP_NATIVE_PSQL" "$@" >> "$DIGITAP_ARGV_FILE" || return 125
 if "$DIGITAP_NATIVE_PSQL" "$@"; then digitap_native_status=0; else digitap_native_status=$?; fi
 printf '%s\000' RESULT "$digitap_native_status" >> "$DIGITAP_ARGV_FILE" || return 125
 return "$digitap_native_status"
}
digitap_argv_done() {
 [ "$DIGITAP_ARGV_COUNT" -eq "$DIGITAP_ARGV_EXPECTED" ] || exit 125
 printf '%s\000' DONE "$DIGITAP_ARGV_PHASE" "$DIGITAP_ARGV_COUNT" >> "$DIGITAP_ARGV_FILE" || exit 125
}

digitap_init_count=0; digitap_migration_count=0
for digitap_sql in "$db"/init-scripts/*.sql; do [ -f "$digitap_sql" ] || exit 125; digitap_init_count=$((digitap_init_count+1)); done
for digitap_sql in "$db"/migrations/*.sql; do [ -f "$digitap_sql" ] || exit 125; digitap_migration_count=$((digitap_migration_count+1)); done
[ -f /etc/postgresql.schema.sql ] || exit 125
if [ -z "${USE_DBMATE:-}" ]; then digitap_expected=$((digitap_init_count+digitap_migration_count+4)); else digitap_expected=4; fi
digitap_argv_begin bootstrap "$digitap_expected"
for digitap_kind in init-scripts migrations; do
 for digitap_sql in "$db"/"$digitap_kind"/*.sql; do
  digitap_hash=$(sha256sum "$digitap_sql") || exit 125
  digitap_hash=${digitap_hash%% *}
  printf '%s\000' TOPOLOGY "$digitap_kind" "$digitap_sql" "$digitap_hash" >> "$DIGITAP_ARGV_FILE" || exit 125
 done
done

if [ -z "${USE_DBMATE:-}" ]; then
	digitap_private_psql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U supabase_admin <<EOSQL
do \$\$
begin
  -- postgres role is pre-created during AMI build
  if not exists (select from pg_roles where rolname = 'postgres') then
    create role postgres superuser login password '$PGPASSWORD';
    alter database postgres owner to postgres;
  end if;
end \$\$
EOSQL
	# run init scripts as postgres user
	for sql in "$db"/init-scripts/*.sql; do
		echo "$0: running $sql"
		psql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U postgres -f "$sql"
	done
	digitap_private_psql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U postgres <<'DIGITAP_PRIVATE_PASSWORD'
\getenv digitap_bootstrap_password PGPASSWORD
ALTER USER supabase_admin WITH PASSWORD :'digitap_bootstrap_password';
\unset digitap_bootstrap_password
DIGITAP_PRIVATE_PASSWORD
	# run migrations as super user - postgres user demoted in post-setup
	for sql in "$db"/migrations/*.sql; do
		echo "$0: running $sql"
		psql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U supabase_admin -f "$sql"
	done
else
	digitap_private_psql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U supabase_admin <<EOSQL
  create role postgres superuser login password '$PGPASSWORD';
  alter database postgres owner to postgres;
EOSQL
	# run init scripts as postgres user
	DBMATE_MIGRATIONS_DIR="$db/init-scripts" DATABASE_URL="postgres://postgres:$connect" dbmate --no-dump-schema migrate
	digitap_private_psql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U postgres <<'DIGITAP_PRIVATE_PASSWORD'
\getenv digitap_bootstrap_password PGPASSWORD
ALTER USER supabase_admin WITH PASSWORD :'digitap_bootstrap_password';
\unset digitap_bootstrap_password
DIGITAP_PRIVATE_PASSWORD
	# run migrations as super user - postgres user demoted in post-setup
	DBMATE_MIGRATIONS_DIR="$db/migrations" DATABASE_URL="postgres://supabase_admin:$connect" dbmate --no-dump-schema migrate
fi

# run any post migration script to update role passwords
postinit="/etc/postgresql.schema.sql"
if [ -e "$postinit" ]; then
	echo "$0: running $postinit"
	digitap_private_psql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U supabase_admin -f "$postinit"
fi

# once done with everything, reset stats from init
psql -v ON_ERROR_STOP=1 --no-password --no-psqlrc -U supabase_admin -c 'SELECT extensions.pg_stat_statements_reset(); SELECT pg_stat_reset();' || true

digitap_argv_done
