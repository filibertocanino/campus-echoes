#!/usr/bin/env bash
# d1.sh - Investigate or reset+reload CF D1 database
# Usage:
#   ./scripts/d1.sh check          # show status (episodes count, FTS5, tables)
#   ./scripts/d1.sh reset          # DROP everything + re-run all 3 migrations
#   ./scripts/d1.sh reset --remote # same but on remote (production) D1
#
# Requires wrangler installed and authenticated: npm i -g wrangler && wrangler login

set -euo pipefail

DB_NAME="campus-echoes-corpus"
MIGRATIONS_DIR="prototype/frontend/migrations"
FRONTEND_DIR="prototype/frontend"

MODE="${1:-check}"
TARGET="${2:-}"  # --remote = production; default = local preview

if [[ "$TARGET" == "--remote" ]]; then
  D1_FLAGS="--remote"
  echo ">>> TARGET: REMOTE (production D1)"
else
  D1_FLAGS="--local"
  echo ">>> TARGET: LOCAL preview"
fi

run_sql() {
  local label="$1"
  local sql="$2"
  echo ""
  echo "--- $label ---"
  cd "$FRONTEND_DIR" && npx wrangler d1 execute "$DB_NAME" $D1_FLAGS --command "$sql" 2>&1; cd - > /dev/null
}

run_file() {
  local label="$1"
  local file="$2"
  echo ""
  echo "--- $label ---"
  cd "$FRONTEND_DIR" && npx wrangler d1 execute "$DB_NAME" $D1_FLAGS --file "../../$file" 2>&1; cd - > /dev/null
}

if [[ "$MODE" == "check" ]]; then
  echo "=== D1 CHECK ==="
  run_sql "Tables & triggers" \
    "SELECT name, type FROM sqlite_master ORDER BY type, name;"
  run_sql "Episode count" \
    "SELECT COUNT(*) as total FROM episodes;"
  run_sql "Episodes per space" \
    "SELECT space_id, COUNT(*) as n FROM episodes GROUP BY space_id ORDER BY n DESC;"
  run_sql "FTS5 test (query: 'cripta')" \
    "SELECT e.id, e.title, bm25(episodes_fts) as rank FROM episodes_fts fts JOIN episodes e ON e.id = fts.rowid WHERE episodes_fts MATCH 'cripta' ORDER BY rank LIMIT 5;"
  run_sql "Sample episodes (id + year)" \
    "SELECT id, year, space_id, title FROM episodes ORDER BY year LIMIT 14;"

elif [[ "$MODE" == "reset" ]]; then
  echo "=== D1 RESET + RELOAD ==="
  if [[ "$D1_FLAGS" == "--remote" ]]; then
    echo "!!! ATTENZIONE: stai cancellando il DB di PRODUZIONE !!!"
    read -p "Scrivi 'si' per confermare: " confirm
    [[ "$confirm" != "si" ]] && echo "Annullato." && exit 0
  fi

  # Drop all
  run_sql "Drop FTS5 triggers" \
    "DROP TRIGGER IF EXISTS episodes_ai; DROP TRIGGER IF EXISTS episodes_au; DROP TRIGGER IF EXISTS episodes_ad;"
  run_sql "Drop FTS5 table" \
    "DROP TABLE IF EXISTS episodes_fts;"
  run_sql "Drop episodes" \
    "DROP TABLE IF EXISTS episodes;"

  echo ""
  echo ">>> Tabelle eliminate. Ricarico migrations..."

  run_file "0001 - Schema" "$MIGRATIONS_DIR/0001_corpus.sql"
  run_file "0002 - Seed (14 episodi)" "$MIGRATIONS_DIR/0002_seed.sql"
  run_file "0003 - FTS5 repair" "$MIGRATIONS_DIR/0003_repair_fts.sql"

  echo ""
  echo ">>> Verifica finale:"
  run_sql "Count" "SELECT COUNT(*) as total FROM episodes;"
  run_sql "FTS5 check" "SELECT COUNT(*) as fts_rows FROM episodes_fts;"

else
  echo "Uso: $0 [check|reset] [--remote]"
  exit 1
fi

echo ""
echo "=== DONE ==="
