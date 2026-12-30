#!/usr/bin/env bash
# Detached self-healing watchdog: runs ensure.sh every 30 seconds.
# Single-instance via flock; ignores HUP/TERM so it survives shell exits.
set -u
trap '' HUP TERM INT
cd "$(dirname "$0")/.." || exit 1

# cron/systemd environments have a minimal PATH; make node/npm always resolvable.
command -v node >/dev/null 2>&1 || export PATH="/usr/local/lib/nodejs/current/bin:$PATH"
mkdir -p logs
# Do not leak inherited lock fds into ensure.sh children.
exec 8>&-
exec 9>&-

LOCK=/tmp/dse-pro-terminal-watchdog.lock
exec 9>"$LOCK"
flock -n 9 || exit 0
echo $$ >logs/watchdog.pid

while true; do
  bash scripts/ensure.sh >>logs/watchdog.log 2>&1 || true
  sleep 30
done
