#!/bin/sh
# Rebuilds apps/web/public/maps/lucera.pmtiles from the Protomaps daily planet build.
# Needs the `pmtiles` CLI (https://github.com/protomaps/go-pmtiles/releases) on PATH.
# Data: © OpenStreetMap contributors (ODbL), tiles by Protomaps.
# Usage: scripts/make-lucera-tiles.sh [YYYYMMDD]   (default: yesterday's build)
set -eu
BUILD="${1:-$(date -u -v-1d +%Y%m%d 2>/dev/null || date -u -d yesterday +%Y%m%d)}"
OUT="$(dirname "$0")/../apps/web/public/maps/lucera.pmtiles"
# bbox: west,south,east,north (centre loop, Fortezza and Anfiteatro with a margin)
pmtiles extract "https://build.protomaps.com/${BUILD}.pmtiles" "$OUT" \
  --bbox=15.31,41.495,15.355,41.52 --maxzoom=15
pmtiles show "$OUT"
