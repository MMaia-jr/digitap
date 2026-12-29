#!/usr/bin/env bash
set -euo pipefail
BASE="/Users/alexandrechagasleaocryptoboy/.hermes/cache/scratch/dd01-scheduler-passage-run/base"
CONFIG="/Users/alexandrechagasleaocryptoboy/.hermes/cache/scratch/dd01-scheduler-passage-run/tick.json"
WATCHER="/Users/alexandrechagasleaocryptoboy/.hermes/cache/scratch/dd01-integrated/operations/private-community/dd01_watcher.py"
CYCLE="$(python3 -c 'import uuid; print(uuid.uuid4())')"
export DD01_BASE="$BASE"
export DD01_CYCLE_ID="$CYCLE"
mkdir -p "$BASE"
printf '%s pid=%s cycle=%s start=%s
' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$$" "$CYCLE" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" >> "$BASE/wrapper.log"
set +e
python3 "$WATCHER" --tick "$CONFIG" --tick-only >> "$BASE/wrapper.stdout" 2>&1
rc=$?
printf '%s pid=%s cycle=%s end=%s rc=%s
' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$$" "$CYCLE" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$rc" >> "$BASE/wrapper.log"
exit "$rc"
