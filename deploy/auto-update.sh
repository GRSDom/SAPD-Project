#!/bin/sh
# Pull-based deploy (ADR 0009). The systemd timer installed by install-auto-update.sh runs this every
# five minutes on the VM: when CI has published new `latest` images (only merges to the protected
# `main` do), the stack is updated; otherwise nothing happens. Nothing on the internet can tell the
# server to deploy: it only reads the registry with a read-only token.
#
# Pinning IMAGE_TAG in .env.prod to a commit hash (what `deploy.sh <hash>` does) pauses the automatic
# updates, which is how a rollback stays in place; `deploy.sh latest` resumes them.
set -eu

cd "$(dirname "$0")/.."
[ -f .env.prod ] || { echo ".env.prod is missing" >&2; exit 1; }

value() { sed -n "s/^$1=//p" .env.prod | tail -n 1; }
tag="$(value IMAGE_TAG)"
owner="$(value GHCR_OWNER)"
if [ "${tag:-latest}" != "latest" ]; then
  echo "pinned to ${tag}: automatic updates are paused (run deploy.sh latest to resume)"
  exit 0
fi

compose="docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file .env.prod"
image_id() { docker image inspect --format '{{.Id}}' "ghcr.io/${owner}/$1:latest" 2>/dev/null || echo none; }

before="$(image_id sapd-api) $(image_id sapd-web)"
$compose pull --quiet api web
after="$(image_id sapd-api) $(image_id sapd-web)"

# `up -d` only recreates the containers whose image or configuration changed.
$compose up -d --remove-orphans

if [ "$before" = "$after" ]; then
  exit 0
fi

echo "new images pulled, waiting for the api"
for i in $(seq 1 30); do
  if $compose ps --format '{{.Service}} {{.Health}}' | grep -q '^api healthy'; then
    echo "updated: api healthy"
    docker image prune -f >/dev/null
    exit 0
  fi
  sleep 2
done
echo "update FAILED: the api did not become healthy; pin the previous tag with deploy.sh <hash>" >&2
exit 1
