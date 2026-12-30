#!/usr/bin/env bash
# Starts and supervises both endpoints:
#   - API + production frontend  -> http://localhost:3001
#   - Vite dev frontend          -> http://localhost:5173
# Single-instance via flock. Restarts each service if it exits.

set -u
# Ignore hangup from the launching shell so the supervisor survives session exits.
trap '' HUP
cd "$(dirname "$0")/.." || exit 1

# cron/systemd/automation environments have a minimal PATH; make node/npm always resolvable.
export PATH="/usr/local/lib/nodejs/current/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
command -v node >/dev/null 2>&1 || { echo "NODE MISSING" >>logs/supervisor.log; exit 1; }
mkdir -p logs
# Do not leak the ensure/watchdog lock fds into children.
exec 8>&-

NODE_BIN="$(command -v node || echo /usr/local/lib/nodejs/current/bin/node)"
LOCK=/tmp/dse-pro-terminal-supervisor.lock
exec 9>"$LOCK"
if ! flock -n 9; then
  echo "[$(date '+%F %T')] another supervisor holds the lock — exiting" >>logs/supervisor.log
  exit 0
fi
echo $$ >logs/supervisor.pid

# Keep the production bundle fresh after source edits.
if [ ! -f dist/index.html ] || find src public index.html vite.config.ts -newer dist/index.html -print -quit | grep -q .; then
  echo "building fresh production bundle..."
  npm run build || exit 1
fi


if [ ! -d dist ]; then
  echo "dist/ missing — building once…"
  npm run build || exit 1
fi

api_up() { curl -sf --max-time 2 http://localhost:3001/api/health >/dev/null 2>&1; }
web_up() { curl -sf --max-time 2 http://localhost:5173/ >/dev/null 2>&1; }

if api_up && web_up; then
  echo "Both endpoints already up: http://localhost:3001 and http://localhost:5173"
  exit 0
fi

# Remove stale children left by a previous, already dead supervisor.
pkill -f 'node server/index.js' 2>/dev/null || true
pkill -f 'node ./node_modules/vite/bin/vite.js' 2>/dev/null || true
sleep 1

supervise() {
  name="$1"
  shift
  log="logs/${name}.log"
  child=""
  trap 'if [ -n "$child" ]; then kill "$child" 2>/dev/null || true; fi; exit 0' TERM INT
  # Supervisor keeps fd 9; supervised children must not inherit it.
  exec 9>&-
  while true; do
    echo "[$(date '+%F %T')] starting $name: $*" >>"$log"
    "$@" >>"$log" 2>&1 &
    child=$!
    wait "$child" 2>/dev/null
    code=$?
    child=""
    echo "[$(date '+%F %T')] $name exited (code $code) — restarting in 2s" >>"$log"
    sleep 2
  done
}

API_SUP=""
WEB_SUP=""
if ! api_up; then
  supervise api "$NODE_BIN" --max-old-space-size=4096 server/index.js &
  API_SUP=$!
fi
if ! web_up; then
  supervise web "$NODE_BIN" ./node_modules/vite/bin/vite.js --host 0.0.0.0 &
  WEB_SUP=$!
fi

echo "Waiting for API on :3001…"
for _ in $(seq 1 40); do
  api_up && break
  sleep 1
done

# Public tunnel is part of the service: keep it alive with the app.
if ! pgrep -f 'bash scripts/tunnel.sh' >/dev/null 2>&1; then
  nohup setsid bash scripts/tunnel.sh 8>&- 9>&- >>logs/tunnel-supervisor.log 2>&1 </dev/null &
fi

echo "API  : http://localhost:3001  (log: logs/api.log)"
echo "Vite : http://localhost:5173  (log: logs/web.log)"
echo "Supervisor PIDs: api=$API_SUP web=$WEB_SUP"

cleanup() {
  for pid in "$API_SUP" "$WEB_SUP"; do
    [ -n "$pid" ] && kill "$pid" 2>/dev/null || true
  done
  pkill -f 'node server/index.js' 2>/dev/null || true
  pkill -f 'node ./node_modules/vite/bin/vite.js' 2>/dev/null || true
  rm -f logs/supervisor.pid
  exit 0
}
trap cleanup TERM INT
wait
