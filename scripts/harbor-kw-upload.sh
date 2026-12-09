#!/usr/bin/env bash
# Upload the built Keelwise Trading harbor-now/ folder to keelwisetrading.com over FTPS.
#
#   scripts/harbor-kw-upload.sh <built harbor-now folder>
#
# Uses the same secrets as the limesignalworks.com Harbor Now upload:
#   FTP_HOST, FTP_USER, LFTP_PASSWORD (read by lftp --env-password), FTP_VERIFY_CERT (yes|no)
# Optional, only if keelwisetrading.com needs its own FTP account (for example when the
# shared account is limited to the limesignalworks.com harbor-now folder):
#   KW_FTP_USER, KW_FTP_PASSWORD, KW_FTP_DIR  (KW_FTP_DIR = the Keelwise Trading site root)
#   KW_FTP_HARBOR_DIR  (the exact folder that receives harbor-now/, for an FTP account limited to
#                       /public_html/keelwise/harbor-now: use "/"; skips the site-root search)
#
# Where the Keelwise Trading site root is: KW_FTP_DIR when set (a separate KW account whose
# home is the site root uses "/"); otherwise the first of these that holds the site's
# index.html: /public_html/keelwise, public_html/keelwise, /keelwise, ../keelwise.
# Same upload as the LIME one: mirror --reverse --ignore-time, never --delete, FTPS only.
# Nothing here prints a password. Exit 1 on any failure so the run shows red.
set -euo pipefail

SRC="${1:?usage: harbor-kw-upload.sh <built harbor-now folder>}"
[ -f "$SRC/index.html" ] || { echo "::error::$SRC/index.html is missing; nothing to upload."; exit 1; }
: "${FTP_HOST:?FTP_HOST is not set}"
: "${FTP_USER:?FTP_USER is not set}"
: "${LFTP_PASSWORD:?LFTP_PASSWORD is not set}"
VERIFY="${FTP_VERIFY_CERT:-yes}"
PORT_OPT=""
[ -n "${FTP_PORT:-}" ] && PORT_OPT="-p $FTP_PORT"

USER_NAME="$FTP_USER"
if [ -n "${KW_FTP_USER:-}" ] && [ -n "${KW_FTP_PASSWORD:-}" ]; then
  USER_NAME="$KW_FTP_USER"
  export LFTP_PASSWORD="$KW_FTP_PASSWORD"
  echo "Using the separate Keelwise Trading FTP account."
fi
SETTINGS="set ftp:ssl-force true; set ftp:ssl-protect-data true; set ssl:verify-certificate $VERIFY; set net:max-retries 3; set net:timeout 30"

run_lftp() { # run_lftp "<commands>"
  # shellcheck disable=SC2086
  lftp $PORT_OPT -e "$SETTINGS; $1; bye" -u "$USER_NAME" --env-password "$FTP_HOST"
}

if [ -n "${KW_FTP_DIR:-}" ]; then
  CANDIDATES=("${KW_FTP_DIR%/}")
  [ -z "${CANDIDATES[0]}" ] && CANDIDATES=("/")
elif [ -n "${KW_FTP_USER:-}" ] && [ -n "${KW_FTP_PASSWORD:-}" ]; then
  CANDIDATES=("/")
else
  CANDIDATES=("/public_html/keelwise" "public_html/keelwise" "/keelwise" "../keelwise")
fi

if [ -n "${KW_FTP_HARBOR_DIR:-}" ]; then
  TARGET="${KW_FTP_HARBOR_DIR%/}"
  [ -z "$TARGET" ] && TARGET="/"
  if ! run_lftp "cd \"$TARGET\"" >/dev/null 2>&1; then
    echo "::error::The Keelwise Trading harbor-now folder $TARGET is not reachable with this FTP account."
    exit 1
  fi
  echo "Keelwise Trading harbor-now folder on the FTP server: $TARGET"
  ROOT="$TARGET"
else
ROOT=""
for c in "${CANDIDATES[@]}"; do
  if run_lftp "cd \"$c\" && cls -1 index.html" >/dev/null 2>&1; then ROOT="$c"; break; fi
  echo "Remote path not usable here: $c"
done
if [ -z "$ROOT" ]; then
  echo "::error::Could not find the Keelwise Trading site root on the FTP server (tried: ${CANDIDATES[*]})."
  echo "Where this FTP account starts:"
  START=$(run_lftp "pwd" 2>/dev/null | sed -E -n '1s#^[a-z]+://[^/]*##p' || true)
  echo "  ${START:-/}"
  echo "Top-level names it can see that matter here:"
  run_lftp "cls -1 /" 2>&1 | grep -E -i 'keelwise|harbor|public_html|www' | head -10 || true
  echo "Fix: create an FTP account in cPanel whose home folder is /public_html/keelwise and add the repository secrets HARBOR_KW_FTP_USER and HARBOR_KW_FTP_PASSWORD (or set the repository variable HARBOR_KW_FTP_DIR to the right path for the existing account, or HARBOR_KW_FTP_HARBOR_DIR for an account limited to the harbor-now folder)."
  exit 1
fi
echo "Keelwise Trading site root on the FTP server: $ROOT"
TARGET="${ROOT%/}/harbor-now"
fi

FILES=$(find "$SRC" -type f | wc -l | tr -d ' ')
echo "Uploading $FILES files from the Keelwise Trading harbor-now/ build to $TARGET (nothing is deleted)."
run_lftp "mirror --reverse --ignore-time --verbose \"$SRC\" \"$TARGET\""

# The mirror must have landed: the remote index.html has the same size as the one we built.
LOCAL_SIZE=$(wc -c < "$SRC/index.html" | tr -d ' ')
REMOTE_SIZE=$(run_lftp "cls -l \"$TARGET/index.html\"" | awk '{ for (i = 2; i <= NF; i++) if ($i ~ /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/) { print $(i - 1); exit } }')
if [ "$LOCAL_SIZE" != "$REMOTE_SIZE" ]; then
  echo "::error::After the upload the remote harbor-now/index.html is $REMOTE_SIZE bytes, expected $LOCAL_SIZE."
  exit 1
fi
echo "Verified: remote harbor-now/index.html is $REMOTE_SIZE bytes, matching the build."
