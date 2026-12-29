#!/usr/bin/env bash
# Provar admissao universal (delta declarado) em PG descartavel.
# Uso: ./provar-admissao-declarado.sh [check|run|reverse]
set -euo pipefail
MODE="${1:-run}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PATCH_BASE="${PATCH_BASE:-fc1310e3ea7d74af4671e096cd571efd9b4a2bce}"
CANDIDATE="${CANDIDATE:-$(git -C "$ROOT" rev-parse HEAD)}"
SOCKET="${DIGITAP_CODEX_FIXTURE_SOCKET:-${SOCKET:-}}"
PG_BIN="${PG_BIN:-}"
PSQL_ARGS=(--host="${SOCKET:-127.0.0.1}" -p "${PGPORT:-5432}" -U postgres -d digitap_codex_fixture)
LOG="provar-admissao-declarado.$(date -u +%Y%m%dT%H%M%SZ).log"

log(){ echo "$*" | tee -a "$LOG"; }
die(){ log "FALHA: $*"; log "Checkpoint preservado: $CANDIDATE. Nada destruido."; exit 1; }

catalog_check(){
  local sql="select conrelid::regclass as tabela, conname, pg_get_constraintdef(oid) as definicao
             from pg_constraint where conrelid::regclass::text in
             ('digitap_beta.coop_browser_requests','public.vinculos_clientes_coop','public.mandatos_codex_grupo')
             order by 1,2;"
  psql "${PSQL_ARGS[@]}" -Atc "$sql" | tee -a "$LOG"
}

apply_patch(){
  local wt="${TMPDIR:-/tmp}/digitap-prova-$$"
  git -C "$ROOT" worktree add --detach "$wt" "$CANDIDATE" >/dev/null
  echo "$wt" > /tmp/digitap-prova-wt
  log "worktree: $wt"
}

run_tests(){
  cd "${1:-$(cat /tmp/digitap-prova-wt 2>/dev/null || echo "$ROOT")}"
  DIGITAP_CODEX_FIXTURE_SOCKET="$SOCKET" "$ROOT/node_modules/.bin/vitest" run --config vitest.database.config.ts \
    tests/integration/coop-browser-admission-declarado.database.test.ts 2>&1 | tee -a "$LOG"
}

case "$MODE" in
  check)
    command -v psql >/dev/null || die "psql ausente"
    catalog_check
    log "Condicoes: PG=$(psql --version 2>/dev/null || echo '?') socket=${SOCKET:-NAO DEFINIDO}"
    ;;
  run)
    command -v psql >/dev/null || die "psql ausente (instale/configure o PG existente no Mac)"
    [ -n "$SOCKET" ] || die "DIGITAP_CODEX_FIXTURE_SOCKET nao definido (aponte para o socket descartavel)"
    catalog_check
    apply_patch
    run_tests "$(cat /tmp/digitap-prova-wt)"
    log "OK: contraprovas executadas. Veja $LOG"
    ;;
  reverse)
    # Reversao: reverter patch e SQL, depois comparar catalogo+dados com a base.
    # Se existirem linhas 'declarado' e a reversao implicar perda/incompatibilidade, BLOQUEIA.
    wt="$(cat /tmp/digitap-prova-wt 2>/dev/null || true)"
    [ -n "$wt" ] && [ -d "$wt" ] || die "worktree de prova nao encontrado"
    git -C "$wt" revert --no-edit "$PATCH_BASE..$CANDIDATE" >>"$LOG" 2>&1
    if psql "${PSQL_ARGS[@]}" -Atc "select count(*) from digitap_beta.coop_browser_requests where agent='declarado'" | grep -qv '^0$'; then
      die "existem linhas 'declarado': reversao de esquema bloqueada antes do ALTER (preservar dados, sem DELETE)"
    fi
    psql "${PSQL_ARGS[@]}" -v ON_ERROR_STOP=1 <<'SQL' | tee -a "$LOG"
BEGIN;
ALTER TABLE digitap_beta.coop_browser_requests DROP CONSTRAINT IF EXISTS coop_browser_requests_agent_check;
ALTER TABLE digitap_beta.coop_browser_requests ADD CONSTRAINT coop_browser_requests_agent_check
  CHECK (agent in ('Muse/TxAI','GPT','Codex'));
COMMIT;
SQL
    log "Reversao aplicada. Comparar catalogo/dados com o snapshot da base e confirmar antes de declarar equivalencia."
    ;;
  pg18)
    # Evidencia adicional de compatibilidade. NAO substitui o harness PG17.
    command -v docker >/dev/null || die "docker ausente"
    docker image inspect postgres:18-alpine >/dev/null 2>&1 || die "imagem postgres:18-alpine ausente"
    log "PG18 disponivel via docker (postgres:18-alpine). O harness e fixado em PG17: esta e apenas compatibilidade adicional, nao a prova oficial. Adaptacao de versao do harness nao implementada."
    ;;
  *) die "modo invalido: $MODE (check|run|reverse|pg18)" ;;
esac