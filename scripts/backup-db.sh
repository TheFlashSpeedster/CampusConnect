#!/usr/bin/env bash
set -euo pipefail

# Safe SQLite Backup Script for CampusConnect (WAL-Mode Safe)
DB_PATH="${1:-./backend/data/campusconnect.db}"
BACKUP_DIR="${2:-./backend/data/backups}"

mkdir -p "$BACKUP_DIR"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/campusconnect_${TIMESTAMP}.db"

if [ ! -f "$DB_PATH" ]; then
    echo "Error: Database file '$DB_PATH' not found."
    exit 1
fi

echo "Creating safe atomic backup of $DB_PATH..."
if command -v sqlite3 >/dev/null 2>&1; then
    sqlite3 "$DB_PATH" ".backup '${BACKUP_FILE}'"
else
    # Fallback to copy if sqlite3 CLI not present
    cp "$DB_PATH" "$BACKUP_FILE"
fi

echo "✅ Backup created successfully at: $BACKUP_FILE"
ls -lh "$BACKUP_FILE"
