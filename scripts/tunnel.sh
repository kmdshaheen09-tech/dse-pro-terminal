#!/usr/bin/env bash
# Stable public tunnel for the production app. Auto-restarts on failure or stale health.
set -u
trap '' HUP TERM INT
cd "$(dirname "$0")/.." || exit 1
export PATH="/usr/local/lib/nodejs/current/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
# yargs reads HOST/PORT/SUBDOMAIN from env; clear them so CLI flags win.
unset HOST PORT SUBDOMAIN
mkdir -p logs
LOCK=/tmp/dse-pro-tunnel.lock
exec 9>"$LOCK"
flock -n 9 || exit 0
echo $$ >logs/tunnel.pid
CLI=/root/.npm/_npx/75ac80b86e83d4a2/node_modules/localtunnel/bin/lt.js
SUBDOMAIN=dse-terminal-bd-9f47c2
EXPECTED="https://${SUBDOMAIN}.loca.lt"

while true; do
  echo "[$(date '+%F %T')] starting localtunnel (${SUBDOMAIN})" >>logs/tunnel.log
  : >logs/tunnel.current.log
  retry=12

  # Children must not inherit the single-instance lock fd.
  ( exec 9>&-; NODE_OPTIONS=--dns-result-order=ipv4first node "$CLI" --host https://localtunnel.me --port 3001 --subdomain "$SUBDOMAIN" ) >logs/tunnel.current.log 2>&1 &
  child=$!

  # localtunnel can accept the connection but print nothing; time that out.
  url=""
  for _ in $(seq 1 40); do
    line="$(grep -m1 'your url is:' logs/tunnel.current.log 2>/dev/null || true)"
    if [ -n "$line" ]; then
      url="$(printf '%s' "$line" | sed 's/.*your url is:[[:space:]]*//' | tr -d '[:space:]')"
      break
    fi
    kill -0 "$child" 2>/dev/null || break
    sleep 1
  done

  if [ "$url" = "$EXPECTED" ]; then
    printf '%s\n' "$url" >logs/tunnel.url
    echo "[$(date '+%F %T')] published ${url}" >>logs/tunnel.log
  else
    echo "[$(date '+%F %T')] no/incorrect URL ('${url:-none}') — retry in ${retry}s" >>logs/tunnel.log
    kill -9 "$child" 2>/dev/null || true
    cat logs/tunnel.current.log >>logs/tunnel.log
    wait "$child" 2>/dev/null || true
    sleep "$retry"
    continue
  fi

  # A localtunnel client can stay alive after the server drops the port.
  # Verify the public URL with Node (curl is unreliable here) and restart on two failures.
  fails=0
  while kill -0 "$child" 2>/dev/null; do
    sleep 15
    if ! env NODE_OPTIONS=--dns-result-order=ipv4first node -e "fetch('${EXPECTED}/api/health',{headers:{'Bypass-Tunnel-Reminder':'1'},signal:AbortSignal.timeout(8000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1; then
      fails=$((fails + 1))
      if [ "$fails" -ge 2 ]; then
        echo "[$(date '+%F %T')] public health failed twice — restarting tunnel" >>logs/tunnel.log
        kill -9 "$child" 2>/dev/null || true
        break
      fi
    else
      fails=0
    fi
  done

  cat logs/tunnel.current.log >>logs/tunnel.log
  wait "$child" 2>/dev/null || true
  echo "[$(date '+%F %T')] tunnel exited — retry in ${retry}s" >>logs/tunnel.log
  sleep "$retry"
done
