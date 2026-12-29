#!/usr/bin/env bash
# Decrypt the encrypted site-file bundle for one Pages project.
#
#   PAGES_SPECIAL_FILES_KEY=... bash scripts/unpack-site-files.sh <pages-project> <output-dir>
set -euo pipefail

PROJECT="${1:?usage: unpack-site-files.sh <pages-project> <output-dir>}"
OUT_DIR="${2:?usage: unpack-site-files.sh <pages-project> <output-dir>}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

case "$PROJECT" in
  lime-signalworks) BUNDLE="${HARBOR_SITE_FILES_LIME_BUNDLE:-${ROOT}/.harbor/site-files-lime.tgz.enc}" ;;
  keelwise-trading) BUNDLE="${HARBOR_SITE_FILES_KW_BUNDLE:-${ROOT}/.harbor/site-files-kw.tgz.enc}" ;;
  *)
    echo "Unknown Pages project ${PROJECT}" >&2
    exit 1
    ;;
esac

if [ -z "${PAGES_SPECIAL_FILES_KEY:-}" ]; then
  echo "PAGES_SPECIAL_FILES_KEY is not set; site files were not unpacked." >&2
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

if [ ! -f "${OUT_DIR}/index.html" ]; then
  echo "Unpacked site bundle for ${PROJECT} is missing index.html" >&2
  exit 1
fi
