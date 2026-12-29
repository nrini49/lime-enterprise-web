#!/usr/bin/env bash
# Decrypt .harbor/special-files.tgz.enc into a directory outside the git tree.
#
#   PAGES_SPECIAL_FILES_KEY=... bash scripts/unpack-special-files.sh <output-dir>
#
# The output directory receives:
#   lime-signalworks/{_worker.js,_headers,_redirects,_routes.json}
#   keelwise-trading/{_worker.js,_headers,_redirects,_routes.json}
set -euo pipefail

OUT_DIR="${1:?usage: unpack-special-files.sh <output-dir>}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUNDLE="${HARBOR_SPECIAL_FILES_BUNDLE:-${ROOT}/.harbor/special-files.tgz.enc}"
SPECIAL_FILES=(_worker.js _headers _redirects _routes.json)

if [ -z "${PAGES_SPECIAL_FILES_KEY:-}" ]; then
  echo "PAGES_SPECIAL_FILES_KEY is not set; Functions files were not unpacked." >&2
  exit 1
fi
if [ ! -f "$BUNDLE" ]; then
  echo "Missing ${BUNDLE}. Pack it with scripts/pack-special-files.sh before publishing." >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
  -pass env:PAGES_SPECIAL_FILES_KEY \
  -in "$BUNDLE" | tar -xz -C "$OUT_DIR"

for project in lime-signalworks keelwise-trading; do
  for name in "${SPECIAL_FILES[@]}"; do
    if [ ! -s "${OUT_DIR}/${project}/${name}" ]; then
      echo "Unpacked bundle is missing ${project}/${name}" >&2
      exit 1
    fi
  done
done
