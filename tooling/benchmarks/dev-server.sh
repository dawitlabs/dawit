#!/usr/bin/env bash
# Measures Astro 7 / Vite 8 dev-server startup, cold and warm, comparing the
# standard dev server against Vite 8's experimental `bundledDev` full-bundle
# serve mode.
#
# Astro 7 backgrounds `astro dev` and reports JSON when stdout is not a TTY,
# so a foreground "ready in" log line is not available. Two timings are taken:
#
#   listen : spawn -> the daemon reports the server is accepting connections
#   serve  : spawn -> first HTTP 200 for "/", which includes the on-demand
#            compile of the first page. This is the number a developer feels.
#
# cold : Vite's dep cache and Astro's .astro directory are removed first.
# warm : caches left in place from the previous run.
#
# Usage: tooling/benchmarks/dev-server.sh <standard|bundled> <cold|warm> [runs]
set -uo pipefail

MODE="${1:?mode: standard|bundled}"
TEMP="${2:?temp: cold|warm}"
RUNS="${3:-3}"
PORT="${BENCH_PORT:-4323}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
APP="$ROOT/apps/web"

case "$MODE" in
  standard) export BLOG_BUNDLED_DEV=0 ;;
  bundled)  export BLOG_BUNDLED_DEV=1 ;;
  *) echo "unknown mode: $MODE" >&2; exit 2 ;;
esac

stop_server() {
  ( cd "$APP" && pnpm exec astro dev stop >/dev/null 2>&1 ) || true
  for _ in $(seq 1 40); do
    ss -ltn 2>/dev/null | grep -q ":$PORT " || return 0
    sleep 0.25
  done
}

trap stop_server EXIT
stop_server

if ss -ltn 2>/dev/null | grep -q ":$PORT "; then
  echo "port $PORT still in use after stop; aborting" >&2
  exit 1
fi

listens=(); serves=()
for i in $(seq 1 "$RUNS"); do
  [ "$TEMP" = "cold" ] && rm -rf "$APP/node_modules/.vite" "$APP/.astro"

  log="$(mktemp)"
  start=$(date +%s%N)
  ( cd "$APP" && nice -n 19 pnpm exec astro dev --background --port "$PORT" --host 127.0.0.1 ) \
    > "$log" 2>&1
  spawn_rc=$?
  listen=$(date +%s%N)

  if [ "$spawn_rc" -ne 0 ]; then
    echo "run $i: spawn failed (rc=$spawn_rc)"; sed -n '1,6p' "$log"; rm -f "$log"; stop_server; continue
  fi

  # Wait for the first page to actually be served.
  served=""
  for _ in $(seq 1 600); do
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:$PORT/" || echo 000)
    if [ "$code" = "200" ]; then served=$(date +%s%N); break; fi
    sleep 0.1
  done

  if [ -z "$served" ]; then
    echo "run $i: never served / within 60s"; sed -n '1,6p' "$log"; rm -f "$log"; stop_server; continue
  fi

  l=$(( (listen - start) / 1000000 )); s=$(( (served - start) / 1000000 ))
  listens+=("$l"); serves+=("$s")
  echo "run $i: listen=${l}ms serve=${s}ms"
  rm -f "$log"
  stop_server
done

if [ "${#serves[@]}" -eq 0 ]; then echo "no successful runs" >&2; exit 1; fi
med() { printf '%s\n' "$@" | sort -n | awk '{a[NR]=$1} END {print (NR%2)?a[(NR+1)/2]:int((a[NR/2]+a[NR/2+1])/2)}'; }
printf '%s/%s  runs=%d  listen_median=%sms  serve_median=%sms\n' \
  "$MODE" "$TEMP" "${#serves[@]}" "$(med "${listens[@]}")" "$(med "${serves[@]}")"
