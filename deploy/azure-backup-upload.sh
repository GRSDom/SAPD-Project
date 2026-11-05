#!/bin/sh
# Copies the nightly dumps from /var/backups/sapd to an Azure Blob container (ADR 0009). Run it from
# cron on the VM, for example every night at 03:30:
#   30 3 * * * BACKUP_BLOB_URL='https://<account>.blob.core.windows.net/<container>?<SAS token>' /opt/sapd/deploy/azure-backup-upload.sh
# BACKUP_BLOB_URL is the container URL followed by a SAS token with the "create" and "write" permissions
# only. Each file is uploaded once (a `.uploaded` marker is written next to it). Uses curl only.
set -eu

: "${BACKUP_BLOB_URL:?set BACKUP_BLOB_URL (container URL with a SAS token)}"
dir="${BACKUP_DIR:-/var/backups/sapd}"
base="${BACKUP_BLOB_URL%%\?*}"
sas="${BACKUP_BLOB_URL#*\?}"

for file in "$dir"/sapd-*.sql.gz; do
  [ -e "$file" ] || exit 0
  [ -e "$file.uploaded" ] && continue
  name="$(basename "$file")"
  code="$(curl -sS -o /dev/null -w '%{http_code}' -X PUT -H 'x-ms-blob-type: BlockBlob' -H 'x-ms-version: 2023-11-03' --data-binary "@$file" "$base/$name?$sas")"
  if [ "$code" = "201" ]; then
    touch "$file.uploaded"
    echo "uploaded $name"
  else
    echo "upload of $name failed with HTTP $code" >&2
    exit 1
  fi
done
