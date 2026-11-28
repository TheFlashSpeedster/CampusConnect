#!/usr/bin/env bash
set -euo pipefail

# Database Restore Script for CampusConnect
BACKUP_FILE="${1:-}"
TARGET_DB="${2:-./backend/data/campusconnect.db}"

if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
    echo "Usage: ./scripts/restore-db.sh <path_to_backup.db> [target_db_path]"
    exit 1
fi

echo "Restoring database from '$BACKUP_FILE' to '$TARGET_DB'..."

# Create safety backup of existing database if present
if [ -f "$TARGET_DB" ]; then
    SAFETY_COPY="${TARGET_DB}.pre_restore_$(date +%Y%m%d_%H%M%S)"
    echo "Backing up current database to $SAFETY_COPY..."
    cp "$TARGET_DB" "$SAFETY_COPY"
fi

# Remove WAL and SHM files to avoid consistency mismatch
rm -f "${TARGET_DB}-wal" "${TARGET_DB}-shm"

cp "$BACKUP_FILE" "$TARGET_DB"
echo "✅ Database restored successfully."
