#!/bin/bash
# Re-import Gump's source markdown into the site repo, then rebuild.
# Does not publish. Safe to re-run when the source file is updated.
set -euo pipefail
SRC="${1:-/workspace/marketing/guides/opening-your-account.md}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/data/guides/opening-your-account.md"
if [[ ! -f "$SRC" ]]; then
  echo "missing source: $SRC" >&2
  exit 1
fi
mkdir -p "$(dirname "$DEST")"
cp "$SRC" "$DEST"
echo "imported $SRC -> $DEST"
cd "$ROOT"
npm run build
