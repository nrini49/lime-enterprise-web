#!/usr/bin/env bash
# Pack Pages Functions files and full site trees into encrypted bundles.
#
#   PAGES_SPECIAL_FILES_KEY=... bash scripts/pack-special-files.sh <lime-site-root> <keelwise-site-root>
#
# Each site root must contain _worker.js, _headers, _redirects and _routes.json,
# plus the rest of that site's deployed files.
#
# Outputs:
#   .harbor/special-files.tgz.enc
#     lime-signalworks/{_worker.js,_headers,_redirects,_routes.json}
#     keelwise-trading/{_worker.js,_headers,_redirects,_routes.json}
#   .harbor/site-files-lime.tgz.enc
#   .harbor/site-files-kw.tgz.enc
#     every file from that site root except harbor-now/ and the four special files
#
# Encryption: openssl aes-256-cbc -pbkdf2 -iter 200000
set -euo pipefail

LIME_ROOT="${1:?usage: pack-special-files.sh <lime-site-root> <keelwise-site-root>}"
KW_ROOT="${2:?usage: pack-special-files.sh <lime-site-root> <keelwise-site-root>}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SPECIAL_OUT="${HARBOR_SPECIAL_FILES_BUNDLE:-${ROOT}/.harbor/special-files.tgz.enc}"
LIME_SITE_OUT="${HARBOR_SITE_FILES_LIME_BUNDLE:-${ROOT}/.harbor/site-files-lime.tgz.enc}"
KW_SITE_OUT="${HARBOR_SITE_FILES_KW_BUNDLE:-${ROOT}/.harbor/site-files-kw.tgz.enc}"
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

encrypt_tar() {
  local tar_path="$1"
  local out_path="$2"
  mkdir -p "$(dirname "$out_path")"
  openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt \
    -pass env:PAGES_SPECIAL_FILES_KEY \
    -in "$tar_path" \
    -out "$out_path"
}

pack_site_files() {
  local site_root="$1"
  local out_path="$2"
  local tar_path="$3"
  tar -C "$site_root" \
    --exclude='./harbor-now' \
    --exclude='./_worker.js' \
    --exclude='./_headers' \
    --exclude='./_redirects' \
    --exclude='./_routes.json' \
    -czf "$tar_path" .
  encrypt_tar "$tar_path" "$out_path"
}

require_special_files "$LIME_ROOT" "lime-signalworks"
require_special_files "$KW_ROOT" "keelwise-trading"

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

mkdir -p "${STAGE}/lime-signalworks" "${STAGE}/keelwise-trading"
for name in "${SPECIAL_FILES[@]}"; do
  cp "${LIME_ROOT}/${name}" "${STAGE}/lime-signalworks/${name}"
  cp "${KW_ROOT}/${name}" "${STAGE}/keelwise-trading/${name}"
done

tar -C "$STAGE" -czf "${STAGE}/special-files.tgz" lime-signalworks keelwise-trading
encrypt_tar "${STAGE}/special-files.tgz" "$SPECIAL_OUT"
pack_site_files "$LIME_ROOT" "$LIME_SITE_OUT" "${STAGE}/site-files-lime.tgz"
pack_site_files "$KW_ROOT" "$KW_SITE_OUT" "${STAGE}/site-files-kw.tgz"

echo "Wrote ${SPECIAL_OUT}"
echo "Wrote ${LIME_SITE_OUT}"
echo "Wrote ${KW_SITE_OUT}"
