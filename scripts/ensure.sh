#!/usr/bin/env bash
# Idempotent health check + restart. Safe to call repeatedly (cron / watchdog).
set -u
cd "$(dirname "$0")/.." || exit 1

# cron/systemd/automation environments have a minimal PATH; make node/npm always resolvable.
export PATH="/usr/local/lib/nodejs/current/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
command -v node >/dev/null 2>&1 || { echo "NODE MISSING"; exit 1; }
mkdir -p logs
# Do not leak the watchdog lock fd into long-lived children.
exec 9>&-

watchlog() { echo "[$(date '+%F %T')] $*" >>logs/watchdog.log; }

# Keep dist/ in sync with source edits even while both endpoints are healthy.
# Uses its own lock so a stuck main ensure lock cannot block rebuilds.
ensure_fresh_dist() (
  exec 7>/tmp/dse-dist-build.lock
  flock -n 7 || exit 0
  [ -f dist/index.html ] || exit 0
  if find src public index.html vite.config.ts -newer dist/index.html -print -quit | grep -q .; then
    if pgrep -f '[v]ite.js build' >/dev/null 2>&1 || pgrep -f '[t]sc -b' >/dev/null 2>&1; then
      watchlog "_build-busy"
      exit 0
    fi
    watchlog "source newer than dist — rebuilding"
    if npm run build >>logs/watchdog.log 2>&1; then
      watchlog "build OK"
    else
      watchlog "build FAILED"
    fi
  fi
)

ensure_watchdog() {
  if ! pgrep -f 'bash scripts/watchdog.sh' >/dev/null 2>&1; then
    nohup setsid bash scripts/watchdog.sh 8>&- >>logs/watchdog.log 2>&1 </dev/null &
  fi
}

ensure_tunnel() {
  if ! pgrep -f 'bash scripts/tunnel.sh' >/dev/null 2>&1; then
    nohup setsid bash scripts/tunnel.sh 9>&- >>logs/tunnel-supervisor.log 2>&1 </dev/null &
  fi
}

# The installed WebAPK opens http://localhost:8899/. Keep that entry point
# forwarding to the real server on :3001, and keep its watchdog alive.
WEBAPK_PROXY_DIR="/root/chat/2026-11-26/session-b48485ae-c359-452a-80aa-9904c590e5ca"
ensure_webapk() {
  if [ ! -f "$WEBAPK_PROXY_DIR/port8899_proxy.js" ]; then
    watchlog "8899 proxy script missing"
    return 0
  fi
  # Never kill the proxy just because the real API is busy/slow: only restart
  # it when :3001 answers but :8899 does not (a real proxy problem).
  if api_up && ! curl -sf --max-time 8 http://localhost:8899/api/health >/dev/null 2>&1; then
    watchlog "8899 down while API is up — restarting proxy"
    pkill -f 'port8899_proxy.js' 2>/dev/null || true
    sleep 1
    nohup setsid node "$WEBAPK_PROXY_DIR/port8899_proxy.js" >>/tmp/port8899_proxy.log 2>&1 </dev/null &
  fi
  if ! pgrep -f 'port8899_watchdog.sh' >/dev/null 2>&1; then
    nohup setsid bash "$WEBAPK_PROXY_DIR/port8899_watchdog.sh" >>/tmp/port8899_watchdog.log 2>&1 </dev/null &
  fi
}

ensure_fresh_dist

LOCK=/tmp/dse-pro-terminal-ensure.lock
exec 8>"$LOCK"
flock -n 8 || { echo "_busy"; watchlog "_busy"; ensure_watchdog; exit 0; }

api_up() { curl -sf --max-time 5 http://localhost:3001/api/health >/dev/null 2>&1; }
web_up() { curl -sf --max-time 5 http://localhost:5173/ >/dev/null 2>&1; }

if api_up && web_up; then
  echo "OK"
  watchlog "OK"
  ensure_watchdog
  ensure_tunnel
  ensure_webapk
  exit 0
fi

# A dead-or-stuck supervisor must release the single-instance lock first.
if [ -f logs/supervisor.pid ]; then
  old_pid=$(cat logs/supervisor.pid 2>/dev/null || true)
  if pgrep -f '[v]ite.js build' >/dev/null 2>&1; then
    echo "_busy-build"
    watchlog "_busy-build"
    exit 0
  fi
  if [ -n "$old_pid" ] && kill -0 "$old_pid" 2>/dev/null; then
    kill "$old_pid" 2>/dev/null || true
  fi
  rm -f logs/supervisor.pid
fi
pkill -f 'node server/index.js' 2>/dev/null || true
pkill -f 'node ./node_modules/vite/bin/vite.js' 2>/dev/null || true
sleep 2

nohup setsid bash scripts/start-all.sh 8>&- >>logs/supervisor.log 2>&1 </dev/null &

for _ in $(seq 1 30); do
  api_up && web_up && break
  sleep 1
done

if api_up && web_up; then
  echo "RESTARTED"
  watchlog "RESTARTED"
  ensure_watchdog
  ensure_tunnel
  ensure_webapk
else
  echo "FAILED"
  watchlog "FAILED"
  exit 1
fi
