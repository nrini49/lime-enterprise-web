#!/usr/bin/env bash
# Pack the Pages Functions files for both live sites into an encrypted bundle.
#
#   PAGES_SPECIAL_FILES_KEY=... bash scripts/pack-special-files.sh <lime-site-root> <keelwise-site-root>
#
# Each site root must contain _worker.js, _headers, _redirects and _routes.json.
# The bundle layout is:
#   lime-signalworks/{_worker.js,_headers,_redirects,_routes.json}
#   keelwise-trading/{_worker.js,_headers,_redirects,_routes.json}
# Output: .harbor/special-files.tgz.enc
# Encryption: openssl aes-256-cbc -pbkdf2 -iter 200000
set -euo pipefail

LIME_ROOT="${1:?usage: pack-special-files.sh <lime-site-root> <keelwise-site-root>}"
KW_ROOT="${2:?usage: pack-special-files.sh <lime-site-root> <keelwise-site-root>}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${HARBOR_SPECIAL_FILES_BUNDLE:-${ROOT}/.harbor/special-files.tgz.enc}"
SPECIAL_FILES=(_worker.js _headers _redirects _routes.json)

if [ -z "${PAGES_SPECIAL_FILES_KEY:-}" ]; then
  echo "PAGES_SPECIAL_FILES_KEY is not set; nothing was packed." >&2
  exit 1
fi

require_special_files() {
  local site_root="$1"
  local label="$2"
  local name
  if [ ! -d "$site_root" ]; then
    echo "${label} site root is missing: ${site_root}" >&2
    exit 1
  fi
  for name in "${SPECIAL_FILES[@]}"; do
    if [ ! -s "${site_root}/${name}" ]; then
      echo "${label} is missing ${name}" >&2
      exit 1
    fi
  done
}

require_special_files "$LIME_ROOT" "lime-signalworks"
require_special_files "$KW_ROOT" "keelwise-trading"

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

mkdir -p "${STAGE}/lime-signalworks" "${STAGE}/keelwise-trading" "$(dirname "$OUT")"
for name in "${SPECIAL_FILES[@]}"; do
  cp "${LIME_ROOT}/${name}" "${STAGE}/lime-signalworks/${name}"
  cp "${KW_ROOT}/${name}" "${STAGE}/keelwise-trading/${name}"
done

tar -C "$STAGE" -czf "${STAGE}/special-files.tgz" lime-signalworks keelwise-trading
openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt \
  -pass env:PAGES_SPECIAL_FILES_KEY \
  -in "${STAGE}/special-files.tgz" \
  -out "$OUT"

echo "Wrote ${OUT}"
