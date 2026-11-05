#!/bin/sh
# Nightly logical backup of the game database (ADR 0009). Runs inside the `backup` service:
# the connection comes from PGHOST, PGUSER, PGPASSWORD and PGDATABASE. The first dump is taken at
# start-up, then every 24 hours; dumps older than KEEP_DAYS are deleted.
set -eu

while true; do
  stamp="$(date -u +%Y%m%dT%H%M%SZ)"
  file="/backups/sapd-${stamp}.sql.gz"
  if pg_dump --no-owner --clean --if-exists | gzip > "${file}.partial"; then
    mv "${file}.partial" "${file}"
    echo "backup written: ${file}"
  else
    rm -f "${file}.partial"
    echo "backup FAILED at ${stamp}" >&2
  fi
  find /backups -name 'sapd-*.sql.gz' -mtime "+${KEEP_DAYS:-14}" -delete
  sleep 86400
done
