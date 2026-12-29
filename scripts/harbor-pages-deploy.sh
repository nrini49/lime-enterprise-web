#!/usr/bin/env bash
# Publish Harbor Now to a Cloudflare Pages Direct Upload project.
#
#   scripts/harbor-pages-deploy.sh <pages-project> <live-origin> <harbor-now-dir> [--dry-run]
#
# Direct Upload replaces the whole site. This rebuilds the tree from the current
# production deployment manifest, overlays harbor-now/, restores the Functions
# files, and aborts if those files are missing or the file count drops.
set -euo pipefail

PROJECT="${1:?usage: harbor-pages-deploy.sh <pages-project> <live-origin> <harbor-now-dir> [--dry-run]}"
ORIGIN="${2:?missing live origin}"
HARBOR_DIR="${3:?missing harbor-now directory}"
DRY_RUN="${4:-}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  echo "::error::CLOUDFLARE_API_TOKEN is not set; Harbor Now was not published to Cloudflare Pages project ${PROJECT}."
  exit 1
fi
if [ ! -f "${HARBOR_DIR}/index.html" ]; then
  echo "::error::${HARBOR_DIR}/index.html is missing; nothing was deployed."
  exit 1
fi

# ORIGIN is kept for the workflow call signature. Downloads use the deployment URL
# from the Cloudflare API, not a crawl of this origin.
: "$ORIGIN"

if [ -z "${HARBOR_PAGES_SPECIAL_DIR:-}" ]; then
  SPECIAL_ROOT="${RUNNER_TEMP:-$(mktemp -d)}/harbor-special-files"
  bash "${ROOT}/scripts/unpack-special-files.sh" "$SPECIAL_ROOT"
  export HARBOR_PAGES_SPECIAL_DIR="${SPECIAL_ROOT}/${PROJECT}"
fi

args=(--project "$PROJECT" --harbor "$HARBOR_DIR")
if [ "$DRY_RUN" = "--dry-run" ] || [ "${HARBOR_PAGES_DRY_RUN:-}" = "1" ]; then
  args+=(--dry-run)
fi

if [ ! -d "${ROOT}/node_modules/blake3" ]; then
  npm install --no-save blake3@2 >/dev/null
fi

node "${ROOT}/scripts/harbor-pages-publish.mjs" "${args[@]}"
