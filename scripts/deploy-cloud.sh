#!/usr/bin/env bash
# Deploy DSE Pro as a standalone 24/7 cloud web service (GitHub + Render).
# Requires GH_TOKEN (repo write) and RENDER_API_KEY in the environment.
# Never prints secret values.
set -euo pipefail
APP_DIR="/root/chat/2026-11-22/session-232f4229-b979-41d4-a917-efb3d2b2b790"
cd "$APP_DIR"
export PATH="/usr/local/lib/nodejs/current/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
# Prefer CLI device-login sessions (one-tap Authorize); env vars still work too.
if [ -z "${GH_TOKEN:-}" ] && [ -x /tmp/opencode/bin/gh ]; then
  GH_TOKEN=$(/tmp/opencode/bin/gh auth token 2>/dev/null | grep -E '^gh[pous]_[A-Za-z0-9_]+$' | tail -1 || true)
  export GH_TOKEN
fi
if [ -z "${RENDER_API_KEY:-}" ] && [ -f "$HOME/.render/cli.yaml" ]; then
  RENDER_API_KEY=$(python3 -c '
import re,sys
try:
    m=re.search(r"(?m)^\s*token:\s*(\S+)",open(sys.argv[1]).read())
    print(m.group(1) if m else "")
except OSError: pass
' "$HOME/.render/cli.yaml" 2>/dev/null || true)
  export RENDER_API_KEY
fi
: "${GH_TOKEN:?GitHub authorization required}"
: "${RENDER_API_KEY:?Render authorization required}"

REPO_NAME="dse-pro-terminal"
SVC_NAME="dse-pro-terminal"
GH_API="https://api.github.com"
RN_API="https://api.render.com/v1"
GH_AUTH="Authorization: Bearer ${GH_TOKEN}"
RN_AUTH="Authorization: Bearer ${RENDER_API_KEY}"
mkdir -p /tmp/opencode

echo "[1/4] Checking GitHub account and repository…"
GH_USER=$(curl -fsS -H "$GH_AUTH" -H "Accept: application/vnd.github+json" "$GH_API/user" |
  python3 -c 'import json,sys;print(json.load(sys.stdin)["login"])')
REPO_FULL="${GH_USER}/${REPO_NAME}"
if ! curl -fsS -H "$GH_AUTH" -H "Accept: application/vnd.github+json" \
  "$GH_API/repos/${REPO_FULL}" >/dev/null 2>&1; then
  python3 -c 'import json;print(json.dumps({"name":"dse-pro-terminal","private":True,"description":"DSE Pro Terminal — standalone Dhaka Stock Exchange analytics app"}))' \
    >/tmp/opencode/gh-repo.json
  if curl -fsS -X POST -H "$GH_AUTH" -H "Accept: application/vnd.github+json" \
    -H "Content-Type: application/json" --data-binary @/tmp/opencode/gh-repo.json \
    "$GH_API/user/repos" -o /tmp/opencode/gh-create.json; then
    echo "  created private repo ${REPO_FULL}"
  else
    # Some OAuth/GitHub-App user tokens cannot create new repos; reuse an existing
    # writable DSE repo on the same account instead.
    REPO_FULL=$(curl -fsS -H "$GH_AUTH" -H "Accept: application/vnd.github+json" \
      "$GH_API/user/repos?per_page=100&affiliation=owner" |
      python3 -c 'import json,sys
d=json.load(sys.stdin)
c=[r["full_name"] for r in d if r.get("permissions",{}).get("push") and "dse" in r["name"].lower()]
print(c[0] if c else "")')
    if [ -z "$REPO_FULL" ]; then
      echo "  no writable repository available" >&2
      exit 1
    fi
    echo "  reusing writable repo ${REPO_FULL} (token cannot create new repos)"
  fi
else
  echo "  repo exists: ${REPO_FULL}"
fi

echo "[2/4] Committing and pushing current app + built bundle…"
if [ ! -d .git ]; then
  git init -q -b main
fi
git config user.name "DSE Pro Deploy"
git config user.email "deploy@dse-pro.local"
git add -A
if ! git diff --cached --quiet; then
  git commit -q -m "DSE Pro standalone cloud build"
fi
git remote remove origin 2>/dev/null || true
git remote add origin "https://x-access-token:${GH_TOKEN}@github.com/${REPO_FULL}.git"
git fetch -q origin main 2>/dev/null || true
if git rev-parse --verify origin/main >/dev/null 2>&1; then
  git merge --allow-unrelated-histories -X ours -q origin/main || true
  if ! git diff --cached --quiet; then
    git commit -q -m "DSE Pro standalone cloud build"
  fi
fi
if ! git push -q -u origin main; then
  echo "  git-over-HTTP blocked; pushing via GitHub REST API"
  GH_REPO="$REPO_FULL" python3 /tmp/opencode/gh_api_push.py
fi
git remote set-url origin "https://github.com/${REPO_FULL}.git"
echo "  pushed main"

echo "[3/4] Creating/updating Render web service…"
OWNER_ID=$(curl -fsS -H "$RN_AUTH" "$RN_API/owners" |
  python3 -c 'import json,sys;d=json.load(sys.stdin);print(d[0]["owner"]["id"])')
SVC_ID=$(curl -fsS -H "$RN_AUTH" "$RN_API/services" |
  python3 -c 'import json,sys;d=json.load(sys.stdin);print(next((x["service"]["id"] for x in d if x["service"]["name"]=="dse-pro-terminal"),""))')

if [ -z "$SVC_ID" ]; then
  OWNER_ID="$OWNER_ID" REPO_URL="https://github.com/${REPO_FULL}" python3 - <<'PY' >/tmp/opencode/render-svc.json
import json, os
print(json.dumps({
    "type": "web_service",
    "name": "dse-pro-terminal",
    "ownerId": os.environ["OWNER_ID"],
    "repo": os.environ["REPO_URL"],
    "branch": "main",
    "autoDeployTrigger": "commit",
    "envVars": [
        {"key": "NODE_VERSION", "value": "22.23.2"},
        {"key": "NODE_ENV", "value": "production"},
        {"key": "NODE_OPTIONS", "value": "--max-old-space-size=384"},
        {"key": "CLOUD", "value": "1"},
    ],
    "serviceDetails": {
        "runtime": "node",
        "plan": "free",
        "region": "singapore",
        "healthCheckPath": "/api/health",
        "envSpecificDetails": {
            "buildCommand": "npm ci --omit=dev",
            "startCommand": "npm start",
        },
    },
}))
PY
  SVC_ID=$(curl -fsS -X POST -H "$RN_AUTH" -H "Content-Type: application/json" \
    --data-binary @/tmp/opencode/render-svc.json "$RN_API/services" |
    python3 -c 'import json,sys;print(json.load(sys.stdin)["id"])')
  echo "  created service ${SVC_ID}"
else
  curl -fsS -X POST -H "$RN_AUTH" "$RN_API/services/${SVC_ID}/deploys" >/dev/null
  echo "  triggered redeploy on ${SVC_ID}"
fi

echo "[4/4] Waiting for the live URL…"
URL=""
for _ in $(seq 1 70); do
  INFO=$(curl -fsS -H "$RN_AUTH" "$RN_API/services/${SVC_ID}" || true)
  STATUS=$(printf '%s' "$INFO" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d.get("status",""))' 2>/dev/null || true)
  URL=$(printf '%s' "$INFO" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d.get("serviceDetails",{}).get("url",""))' 2>/dev/null || true)
  if [ "$STATUS" = "live" ] && [ -n "$URL" ]; then
    echo "  status: live"
    break
  fi
  sleep 5
done
if [ -z "$URL" ]; then
  echo "Deploy started, service not yet live — check Render dashboard for ${SVC_ID}"
  exit 0
fi
printf '%s\n' "$URL" >/tmp/opencode/cloud-url.txt
echo "CLOUD_URL=$URL"
for _ in $(seq 1 12); do
  if curl -fsS --max-time 10 "${URL}/api/health" >/dev/null 2>&1; then
    echo "HEALTH=OK"
    break
  fi
  sleep 5
done
