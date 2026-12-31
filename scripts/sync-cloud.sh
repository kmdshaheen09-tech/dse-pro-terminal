#!/usr/bin/env bash
# Rebuild dist/ and push to GitHub so Render auto-deploys the latest app.
# Run with GH_TOKEN in the environment (or from deploy-cloud.sh).
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="/usr/local/lib/nodejs/current/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
if [ -z "${GH_TOKEN:-}" ] && [ -x /tmp/opencode/bin/gh ]; then
  GH_TOKEN=$(/tmp/opencode/bin/gh auth token 2>/dev/null | grep -E '^gh[pous]_[A-Za-z0-9_]+$' | tail -1 || true)
  export GH_TOKEN
fi
: "${GH_TOKEN:?GH_TOKEN is required}"
npm run build
git add -A
if git diff --cached --quiet; then
  echo "No cloud changes to push"
  exit 0
fi
git -c user.name="DSE Pro Deploy" -c user.email="deploy@dse-pro.local" \
  commit -q -m "DSE Pro update $(date -u '+%F %H:%M UTC')"
ORIGIN_URL=$(git remote get-url origin)
git remote set-url origin "https://x-access-token:${GH_TOKEN}@${ORIGIN_URL#https://}"
git push -q origin main
git remote set-url origin "$ORIGIN_URL"
echo "Pushed — Render will auto-deploy in ~2 minutes"
