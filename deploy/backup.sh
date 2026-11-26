#!/bin/sh
# Nightly logical backup of the game database (ADR 0009). Runs inside the `backup` service:
# the connection comes from PGHOST, PGUSER, PGPASSWORD and PGDATABASE. A dump is taken at start-up and
# then every 24 hours; dumps older than KEEP_DAYS are deleted, including the manual ones taken before
# maintenance (`manual-*.sql.gz`): they hold personal data too, and the privacy notice promises that
# copies are deleted after 14 days.
#
# A failed dump must never leave a file that looks like a backup. pg_dump therefore writes to a file
# first (in a pipe, `sh` keeps only the exit status of gzip, so a dump that failed would be stored as
# an empty archive and reported as written), and the result is accepted only if it is a complete dump:
# the last line pg_dump prints is checked, then the archive is compressed and tested. If the database
# is not reachable yet (for example the stack was just restarted) the dump is retried every
# RETRY_SECONDS, up to ATTEMPTS times.
set -eu

keep="${KEEP_DAYS:-14}"
retry="${RETRY_SECONDS:-60}"
attempts="${ATTEMPTS:-10}"

dump_once() {
  stamp="$(date -u +%Y%m%dT%H%M%SZ)"
  file="/backups/sapd-${stamp}.sql.gz"
  work="${file}.partial"
  rm -f "$work" "$work.sql"
  if pg_dump --no-owner --clean --if-exists --file="$work.sql" \
    && tail -n 5 "$work.sql" | grep -q 'PostgreSQL database dump complete' \
    && gzip -c "$work.sql" > "$work" \
    && gzip -t "$work"; then
    mv "$work" "$file"
    rm -f "$work.sql"
    echo "backup written: $file ($(wc -c < "$file") bytes)"
    return 0
  fi
  rm -f "$work" "$work.sql"
  echo "backup FAILED at ${stamp}" >&2
  return 1
}

while true; do
  n=1
  until dump_once; do
    if [ "$n" -ge "$attempts" ]; then
      echo "backup gave up after $n attempts; next try in 24 hours" >&2
      break
    fi
    n=$((n + 1))
    sleep "$retry"
  done
  find /backups \( -name 'sapd-*.sql.gz' -o -name 'sapd-*.partial*' -o -name 'manual-*.sql.gz' \) -mtime "+${keep}" -delete
  sleep 86400
done
