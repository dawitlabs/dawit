#!/usr/bin/env bash
# Runs each repository gate separately and prints its verdict and duration as it lands,
# so one failure never hides the rest. Logs: <scratch>/gate-<name>.log
set -u
root="$(cd "$(dirname "$0")/../.." && pwd)" || exit 1
logs="${1:-/tmp}"
cd "$root" || exit 1
for gate in lint fmt:check typecheck build test size deps:validate knip; do
  start=$(date +%s)
  nice -n 19 pnpm run -s "$gate" > "$logs/gate-${gate//:/-}.log" 2>&1
  code=$?
  echo "[$gate] exit $code in $(( $(date +%s) - start ))s"
done
echo "DONE gates"
