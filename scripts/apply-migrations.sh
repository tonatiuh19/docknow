#!/usr/bin/env bash
# Apply pending database migrations to TiDB Cloud (reads credentials from .env).
# Tracks applied files in `schema_migrations` (Disrupting Labs deploy kit, same ledger as quicksanta).
#
#   npm run db:migrate              apply every pending file in filename order, stop on the first error
#   npm run db:migrate -- --status  list pending files, change nothing
#   npm run db:migrate -- --baseline
#       record every current file as applied WITHOUT running it. Run once when tracking starts:
#       DockNow migrations were applied by hand, and several insert sample data that must not run twice.
#
# Unlike quicksanta, a failing file is never auto-recorded: fix it (or apply it by hand and record it
# with --mark <file>) so nothing is silently skipped.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env ]]; then
  echo "❌ .env not found at $ROOT/.env"
  exit 1
fi

DB_PASS=$(grep "^DB_PASSWORD" .env | cut -d'=' -f2-)
DB_HOST=$(grep "^DB_HOST" .env | cut -d'=' -f2-)
DB_PORT=$(grep "^DB_PORT" .env | cut -d'=' -f2-)
DB_USER=$(grep "^DB_USER" .env | cut -d'=' -f2-)
DB_NAME=$(grep "^DB_NAME" .env | cut -d'=' -f2-)

MYSQL=(mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p"$DB_PASS" "$DB_NAME"
  --ssl-mode=REQUIRED --protocol=TCP)

quiet() { grep -v 'Using a password' || true; }

MODE="apply"
MARK_FILE=""
case "${1:-}" in
  --status) MODE="status" ;;
  --baseline) MODE="baseline" ;;
  --mark) MODE="mark"; MARK_FILE="${2:-}" ;;
  "") ;;
  *) echo "Usage: npm run db:migrate [-- --status | --baseline | --mark <file.sql>]"; exit 1 ;;
esac

echo "🔍 Connecting to TiDB ($DB_HOST / $DB_NAME) ..."
"${MYSQL[@]}" -e "
CREATE TABLE IF NOT EXISTS \`schema_migrations\` (
  \`filename\` VARCHAR(255) NOT NULL,
  \`applied_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`filename\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;" 2>&1 | quiet

applied=$("${MYSQL[@]}" -N -e "SELECT filename FROM schema_migrations" 2>/dev/null)
is_applied() { grep -qxF "$1" <<<"$applied"; }
mark_applied() {
  [[ "$1" =~ ^[A-Za-z0-9_.-]+\.sql$ ]] || { echo "❌ Bad filename: $1"; exit 1; }
  "${MYSQL[@]}" -e "INSERT IGNORE INTO schema_migrations (filename) VALUES ('$1')" 2>&1 | quiet
}

shopt -s nullglob
files=(database/migrations/*.sql)

if [[ "$MODE" == "mark" ]]; then
  [[ -f "database/migrations/$MARK_FILE" ]] || { echo "❌ database/migrations/$MARK_FILE not found"; exit 1; }
  mark_applied "$MARK_FILE"
  echo "✅ Recorded $MARK_FILE as applied (not run)."
  exit 0
fi

pending=()
for file in "${files[@]}"; do
  base="$(basename "$file")"
  is_applied "$base" || pending+=("$base")
done

if [[ "$MODE" == "baseline" ]]; then
  for base in "${pending[@]}"; do mark_applied "$base"; done
  echo "✅ Baseline: recorded ${#pending[@]} file(s) as applied without running them."
  exit 0
fi

if [[ ${#pending[@]} -eq 0 ]]; then
  echo "✅ No pending migrations (${#files[@]} tracked)."
  exit 0
fi

echo "📋 Pending (${#pending[@]}):"
printf '   %s\n' "${pending[@]}"
[[ "$MODE" == "status" ]] && exit 0

for base in "${pending[@]}"; do
  echo ""
  echo "▶ Applying $base ..."
  set +e
  out=$("${MYSQL[@]}" < "database/migrations/$base" 2>&1)
  status=$?
  set -e
  echo "$out" | quiet
  if [[ $status -ne 0 ]]; then
    echo "❌ $base failed. Nothing after it was applied. Fix it, or apply it by hand and run:"
    echo "   npm run db:migrate -- --mark $base"
    exit 1
  fi
  mark_applied "$base"
  echo "✅ $base"
done

echo ""
echo "🎉 Done. Remember: update database/schema.sql to match."
