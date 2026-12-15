#!/usr/bin/env bash
# Daily database backup (PRD quality requirement).
#
# Usage:  ./scripts/backup.sh [destination-dir]
#   - PostgreSQL (DATABASE_URL=postgres://...) -> pg_dump, gzip-compressed
#   - SQLite fallback (default local dev)     -> file copy
# Retention: files older than BACKUP_RETENTION_DAYS (default 30) are pruned.
# Schedule with cron, e.g. daily at 02:30:
#   30 2 * * *  cd /path/to/fandauk-darbar && ./scripts/backup.sh >> backups/backup.log 2>&1
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-$ROOT/backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"
STAMP="$(date +%Y%m%d-%H%M%S)"

mkdir -p "$DEST"

if [[ "${DATABASE_URL:-}" == postgres://* || "${DATABASE_URL:-}" == postgresql://* ]]; then
  pg_dump "$DATABASE_URL" | gzip > "$DEST/fandauk-$STAMP.sql.gz"
  echo "backup: $DEST/fandauk-$STAMP.sql.gz (postgres)"
else
  DB_FILE="${SQLITE_PATH:-$ROOT/apps/api/db.sqlite3}"
  if [[ ! -f "$DB_FILE" ]]; then
    echo "backup: database not found at $DB_FILE" >&2
    exit 1
  fi
  # sqlite3 .backup is crash-safe; fall back to plain copy if CLI missing.
  if command -v sqlite3 >/dev/null 2>&1; then
    sqlite3 "$DB_FILE" ".backup '$DEST/fandauk-$STAMP.sqlite3'"
  else
    cp "$DB_FILE" "$DEST/fandauk-$STAMP.sqlite3"
  fi
  echo "backup: $DEST/fandauk-$STAMP.sqlite3 (sqlite)"
fi

find "$DEST" -maxdepth 1 -name 'fandauk-*' -type f -mtime "+$RETENTION_DAYS" -print -delete
echo "backup: retention prune older than ${RETENTION_DAYS}d done"
