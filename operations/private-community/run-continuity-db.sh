#!/bin/sh
set -eu
# Adapted from the preserved harness in local evidence; source is the current candidate.
D=$(mktemp -d /private/tmp/digitap-codex.XXXXXXXX)
P="$HOME/projects/digitap-megazord-01-20261205/.pg17-12/Postgres.app/Contents/Versions/17/bin"
M=${DIGITAP_EXISTING_NODE_MODULES:-/private/tmp/digitap-coop-v3b-app/node_modules}
LINKED=0
chmod 700 "$D"; mkdir -m 700 "$D/socket"
cleanup(){ "$P/pg_ctl" -D "$D/data" -m fast -w stop >/dev/null 2>&1 || true; if [ "$LINKED" = 1 ]; then rm node_modules; fi; test ! -S "$D/socket/.s.PGSQL.5432"; }
trap cleanup EXIT HUP INT TERM
if [ ! -e node_modules ]; then test -f "$M/vitest/vitest.mjs" || { echo EXISTING_VITEST_NOT_FOUND >&2; exit 1; }; ln -s "$M" node_modules; LINKED=1; fi
"$P/initdb" -D "$D/data" -U postgres -A trust --locale=C >"$D/init.log"
"$P/pg_ctl" -D "$D/data" -l "$D/postgres.log" -o "-c listen_addresses='' -c unix_socket_directories=$D/socket -c unix_socket_permissions=0700" -w start
"$P/createdb" -h "$D/socket" -U postgres digitap_codex_fixture
cd "${1:?candidate worktree required}"
DIGITAP_CODEX_FIXTURE_SOCKET="$D/socket" /usr/local/opt/node@24/bin/node ./node_modules/vitest/vitest.mjs run --config vitest.database.config.ts "${2:-tests/integration/coop-browser-admission.database.test.ts}"
