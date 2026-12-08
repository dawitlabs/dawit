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

# The Node server does not read .env the way the dev server does, so the
# values are passed into its environment here. Read line by line and exported
# rather than sourced: `source` makes the shell parse the file as a script, so
# a value containing a space is executed, which is how fragments of a live
# secret end up in a transcript as "command not found".
ENV_FILE="$APP/.env"
if [ -f "$ENV_FILE" ]; then
  while IFS='=' read -r key value || [ -n "$key" ]; do
    case "$key" in '' | '#'*) continue ;; esac
    # A value already in the environment wins over the file, so a caller can
    # turn something off for one run. The browser suite blanks RESEND_API_KEY
    # this way: it signs up @example.com addresses, and a developer holding a
    # live key would otherwise send real messages to addresses that cannot
    # receive them and collect the bounces against their own sending domain.
    # `-v` rather than `-n`, so a deliberately empty value counts as set.
    if [ -v "$key" ]; then continue; fi
    value="${value%\"}"
    value="${value#\"}"
    export "$key=$value"
  done < "$ENV_FILE"
fi

# Overridden after the file is read, because these two have to name the origin
# this server actually answers on. Better Auth refuses a sign-in whose Origin
# is not trusted, and the trusted list is built from the site URL: with the
# value from .env still in place every auth request failed with
# "Invalid origin", since the file says localhost:4321 and this is 127.0.0.1.
export PUBLIC_SITE_URL="http://127.0.0.1:$PORT"
export BETTER_AUTH_URL="http://127.0.0.1:$PORT"

# The browser suite gets its own database, recreated from the migrations on
# every start, never the development one. Postgres being unreachable stops the
# run here with the reason, rather than letting the participation specs fail
# one by one or pass against stale data.
if [ -n "${E2E_DATABASE_URL:-}" ]; then
  node scripts/prepare-test-db.mjs "$E2E_DATABASE_URL" >&2 || {
    echo "e2e database could not be prepared; start Postgres with: pnpm db:up" >&2
    exit 1
  }
  export DATABASE_URL="$E2E_DATABASE_URL"
fi

stop_daemon

# Built here rather than relying on whatever was built last.
#
# `pnpm build` produces the Vercel Build Output API directory, which
# `astro preview` cannot serve: running the suite after an ordinary build
# failed with "preview server stopped responding on 4322" and no indication
# that the build was the reason. PREVIEW_ADAPTER switches astro.config to the
# Node adapter, which preview can serve. Same Vite and Lightning CSS output,
# different server entrypoint.
PREVIEW_ADAPTER=node pnpm exec astro build >/dev/null 2>&1 || {
  echo "preview build failed; rerun with: PREVIEW_ADAPTER=node pnpm --filter @blog/web exec astro build" >&2
  exit 1
}

PREVIEW_ADAPTER=node pnpm exec astro preview --background --port "$PORT" --host 127.0.0.1 >/dev/null 2>&1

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
