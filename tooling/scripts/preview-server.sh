#!/usr/bin/env bash
# Foreground wrapper around Astro 7's preview server, for Playwright.
#
# Astro 7 re-execs `astro preview` as a detached background process when stdout
# is not a TTY. Playwright's webServer then sees its launcher exit immediately
# and reports "Process from config.webServer exited early", while the daemon
# keeps running and leaks past the test run.
#
# This wrapper blocks for as long as the daemon is serving, so Playwright has a
# process whose lifetime matches the server, and stops the daemon on SIGTERM.
set -uo pipefail

PORT="${1:?usage: preview-server.sh <port>}"
APP="$(cd "$(dirname "$0")/../../apps/web" && pwd)"
cd "$APP"

stop_daemon() { pnpm exec astro preview stop >/dev/null 2>&1 || true; }
trap 'stop_daemon; exit 0' TERM INT

stop_daemon
pnpm exec astro preview --background --port "$PORT" --host 127.0.0.1 >/dev/null 2>&1

for _ in $(seq 1 120); do
  if [ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "http://127.0.0.1:$PORT/" || echo 000)" = "200" ]; then
    echo "preview ready on $PORT"
    break
  fi
  sleep 0.5
done

# Exit if the daemon stops serving, so a crashed server fails the run rather
# than hanging it.
while [ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "http://127.0.0.1:$PORT/" || echo 000)" = "200" ]; do
  sleep 1
done
echo "preview server stopped responding on $PORT" >&2
exit 1
