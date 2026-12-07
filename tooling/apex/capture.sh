#!/usr/bin/env bash
# Evidence capture for the APEX redesign.
#
# Usage: tooling/apex/capture.sh <label> [base-url] [page-filter]
#
# Runs ~/.claude/tools/ui-verify/measure.mjs over each key page in light and
# dark. measure.mjs records the 320-1920 width matrix, overflow, console
# errors, axe (WCAG 2.2 AA tags), keyboard stops and lab LCP/CLS. The theme is
# chosen through the same localStorage key the site's bootstrap script reads.
set -u

label="${1:?usage: capture.sh <label> [base-url] [page-filter]}"
base="${2:-http://localhost:4321}"
filter="${3:-}"
root="$(cd "$(dirname "$0")/../.." && pwd)" || exit 1
out="$root/docs/design/apex/evidence/$label"
mkdir -p "$out" || exit 1

for theme in light dark; do
  printf '{"cookies":[],"origins":[{"origin":"%s","localStorage":[{"name":"theme","value":"%s"}]}]}' \
    "$base" "$theme" > "$out/.state-$theme.json" || exit 1
done

pages=(
  "home:/"
  "writing:/writing/"
  "article:/writing/contrast-as-a-build-gate/"
  "about:/about"
  "account:/account/"
  "tag:/tags/css/"
  "privacy:/privacy"
  "404:/this-page-does-not-exist"
)

for entry in "${pages[@]}"; do
  name="${entry%%:*}"
  path="${entry#*:}"
  if [ -n "$filter" ] && [[ ",$filter," != *",$name,"* ]]; then continue; fi
  for theme in light dark; do
    start=$(date +%s)
    result=$(nice -n 19 node "$HOME/.claude/tools/ui-verify/measure.mjs" \
      "$base$path" "$out/$name-$theme" --storage-state "$out/.state-$theme.json" 2>&1 | tail -1)
    echo "[$name/$theme] $(( $(date +%s) - start ))s $result"
    # measure.mjs prints one JSON line on success; anything else is a crash
    # whose message the tail above cut off.
    if [ ! -f "$out/$name-$theme/metrics.json" ]; then
      echo "FAILED: no metrics for $name/$theme; rerun measure.mjs by hand to see why" >&2
      exit 1
    fi
  done
done
echo "DONE $label"
