#!/usr/bin/env bash
# Long-lived public tunnel via localhost.run (no interstitial warning).
# Restarts automatically if the SSH session drops.
set -u
trap '' HUP TERM INT
cd "$(dirname "$0")/.." || exit 1
export PATH="/usr/local/lib/nodejs/current/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
mkdir -p logs
LOCK=/tmp/dse-pro-lhr-tunnel.lock
exec 9>"$LOCK"
flock -n 9 || exit 0
echo $$ >logs/lhr-tunnel.pid

while true; do
  RUNLOG=logs/lhr.current.log
  : >"$RUNLOG"
  echo "[$(date '+%F %T')] starting localhost.run tunnel" >>logs/lhr-tunnel.log

  ( exec 9>&-; ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=30 -o ServerAliveCountMax=3 \
      -o ExitOnForwardFailure=yes -R 80:localhost:3001 nokey@localhost.run ) >"$RUNLOG" 2>&1 &
  pid=$!
  tail -f "$RUNLOG" >>logs/lhr-tunnel.log 2>/dev/null &
  tailpid=$!

  for _ in $(seq 1 90); do
    url="$(grep -oE 'https://[a-zA-Z0-9.-]+\.(app\.lhr\.life|localhost\.run)' "$RUNLOG" | grep -v 'admin\.' | tail -1 || true)"
    if [ -n "$url" ]; then
      printf '%s\n' "$url" >logs/lhr.url
      break
    fi
    kill -0 "$pid" 2>/dev/null || break
    sleep 1
  done

  wait "$pid" 2>/dev/null
  code=$?
  kill "$tailpid" 2>/dev/null || true
  echo "[$(date '+%F %T')] localhost.run exited (code ${code}) — retry in 3s" >>logs/lhr-tunnel.log
  sleep 3
done
