#!/bin/sh
# Runs on the VM, in /opt/sapd (ADR 0009). Starts or updates the stack with the images of one tag:
#   ./deploy/deploy.sh <image tag>        e.g. the commit hash that CI printed
# To roll back, run it again with the previous tag. It needs .env.prod next to docker-compose.yml and a
# `docker login ghcr.io` done once on this machine with a token that can read the packages.
set -eu

tag="${1:?usage: deploy.sh <image tag>}"
cd "$(dirname "$0")/.."

[ -f .env.prod ] || { echo ".env.prod is missing (copy .env.prod.example and fill it)" >&2; exit 1; }
if grep -q '^IMAGE_TAG=' .env.prod; then
  sed -i "s|^IMAGE_TAG=.*|IMAGE_TAG=${tag}|" .env.prod
else
  echo "IMAGE_TAG=${tag}" >> .env.prod
fi

compose="docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file .env.prod"
$compose pull
$compose up -d --remove-orphans

# The API starts after the database is healthy; give the stack a minute to settle.
for i in $(seq 1 30); do
  if [ "$($compose ps --format '{{.Service}} {{.Health}}' | grep -c '^api healthy')" = 1 ]; then
    echo "api healthy, running tag ${tag}"
    docker image prune -f >/dev/null
    exit 0
  fi
  sleep 2
done
echo "the api did not become healthy: see '$compose logs api'" >&2
exit 1
