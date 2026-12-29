#!/usr/bin/env bash
# Publish Harbor Now to a Cloudflare Pages Direct Upload project without wiping
# the rest of the live site.
#
#   scripts/harbor-pages-deploy.sh <pages-project> <live-origin> <harbor-now-dir>
#
# Both lime-signalworks and keelwise-trading are Direct Upload projects: a
# wrangler pages deploy replaces the whole deployment. This script snapshots the
# current live site, overlays only harbor-now/, then deploys that full tree.
set -euo pipefail

PROJECT="${1:?usage: harbor-pages-deploy.sh <pages-project> <live-origin> <harbor-now-dir>}"
ORIGIN="${2:?missing live origin}"
HARBOR_DIR="${3:?missing harbor-now directory}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-6a74933e2a519bf8147eba7de421ec98}"

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  echo "::error::CLOUDFLARE_API_TOKEN is not set; Harbor Now was not published to Cloudflare Pages project ${PROJECT}."
  exit 1
fi
if [ ! -f "${HARBOR_DIR}/index.html" ]; then
  echo "::error::${HARBOR_DIR}/index.html is missing; nothing was deployed."
  exit 1
fi

SNAP="$(mktemp -d)"
trap 'rm -rf "$SNAP"' EXIT

echo "Snapshotting ${ORIGIN} so the Pages deploy keeps every current page."
node "${ROOT}/scripts/snapshot-live-site.mjs" "$ORIGIN" "$SNAP"
test -f "${SNAP}/index.html"

rm -rf "${SNAP}/harbor-now"
mkdir -p "${SNAP}/harbor-now"
cp -R "${HARBOR_DIR}/." "${SNAP}/harbor-now/"
test -f "${SNAP}/harbor-now/index.html"

# Direct Upload snapshots cannot download compiled Pages Functions. If this
# checkout has a functions/ folder, keep it so contact and comment handlers
# stay on the project.
if [ -d "${ROOT}/functions" ]; then
  rm -rf "${SNAP}/functions"
  cp -R "${ROOT}/functions" "${SNAP}/functions"
fi

echo "Deploying ${PROJECT} from the live snapshot plus the new harbor-now/ folder."
npx --yes wrangler@4 pages deploy "$SNAP" \
  --project-name "$PROJECT" \
  --branch main \
  --commit-dirty=true

echo "Published Harbor Now to Cloudflare Pages project ${PROJECT}."
