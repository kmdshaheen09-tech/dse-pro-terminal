#!/usr/bin/env bash
# Open DSE PRO Terminal directly — no time/token link, no intermediate click.
#
# Usage:
#   bash scripts/open-app.sh            # http://localhost:5173/
#   bash scripts/open-app.sh analysis   # http://localhost:5173/?sheet=analysis
#
# Sheets: overview, sectors, screeners, analysis, indicators
set -u
cd "$(dirname "$0")/.." || exit 1

SHEET="${1:-overview}"
case "$SHEET" in
  overview|sectors|screeners|analysis|indicators) ;;
  *) echo "Unknown sheet: $SHEET" >&2; exit 2 ;;
esac

BASE="http://localhost:5173"
HEALTH="http://localhost:3001/api/health"

# Bring both endpoints up if either is down (idempotent; safe every time).
if ! curl -sf --max-time 2 "$HEALTH" >/dev/null 2>&1 || ! curl -sf --max-time 2 "$BASE/" >/dev/null 2>&1; then
  bash scripts/ensure.sh >/dev/null 2>&1 || true
fi

if [ "$SHEET" = "overview" ]; then
  URL="$BASE/"
else
  URL="$BASE/?sheet=$SHEET"
fi

echo "$URL"

# On the OpenCode Android device, hand the URL straight to the device browser.
DEVICE_HELPER="${OPENCODE_CONFIG_HOME:-}/skills/android-device/android_device.py"
if [ -f "$DEVICE_HELPER" ]; then
  python3 "$DEVICE_HELPER" open-url --url "$URL" >/dev/null 2>&1 || true
fi

# On a desktop session, hand the URL straight to the default browser.
if [ -n "${DISPLAY:-}" ] || [ -n "${WAYLAND_DISPLAY:-}" ]; then
  if command -v xdg-open >/dev/null 2>&1; then
    (xdg-open "$URL" >/dev/null 2>&1 &) || true
  fi
fi
