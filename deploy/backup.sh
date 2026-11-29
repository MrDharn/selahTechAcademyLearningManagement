#!/bin/sh
# Nightly database backup for the production server. Run from the project folder, e.g. with cron:
#   0 2 * * * cd /opt/selahtech-lms && ./deploy/backup.sh >> backups/backup.log 2>&1
# Keeps the newest 14 backups in ./backups. Copy that folder somewhere else too (another server or cloud storage).
set -eu
cd "$(dirname "$0")/.."
mkdir -p backups
BACKUP_FILE="backups/selahtech-$(date +%Y-%m-%dT%H-%M-%S).dump"

if docker compose -f docker-compose.production.yml --env-file .env.production exec -T postgres_database \
  sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > "$BACKUP_FILE"; then
  echo "Backup written: $BACKUP_FILE ($(du -h "$BACKUP_FILE" | cut -f1))"
else
  rm -f "$BACKUP_FILE"
  echo "BACKUP FAILED - no file kept" >&2
  exit 1
fi

# Delete everything except the newest 14.
ls -1t backups/selahtech-*.dump 2>/dev/null | tail -n +15 | xargs -r rm -f
