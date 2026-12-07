#!/usr/bin/env bash
# Runs measure.mjs over the three direction mockups (file:// pages) in both themes.
# Usage: tooling/apex/capture-directions.sh [direction-filter]
set -u
filter="${1:-}"
root="$(cd "$(dirname "$0")/../.." && pwd)" || exit 1
dirs="$root/docs/design/apex/directions"
out="$root/docs/design/apex/evidence/directions"
mkdir -p "$out" || exit 1
for d in a b b2 c; do
  if [ -n "$filter" ] && [[ ",$filter," != *",$d,"* ]]; then continue; fi
  for page in home article; do
    for theme in light dark; do
      start=$(date +%s)
      result=$(nice -n 19 node "$HOME/.claude/tools/ui-verify/measure.mjs" \
        "file://$dirs/$d/$page.html?theme=$theme" "$out/$d-$page-$theme" 2>&1 | tail -1)
      echo "[$d/$page/$theme] $(( $(date +%s) - start ))s $result"
    done
  done
done
echo "DONE directions"
