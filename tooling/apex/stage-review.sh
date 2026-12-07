#!/usr/bin/env bash
# Copies direction evidence into neutral, shuffled labels for the independent reviewer.
# Mapping is deliberately not alphabetical: P=c, Q=a, R=b.
set -u
root="$(cd "$(dirname "$0")/../.." && pwd)" || exit 1
ev="$root/docs/design/apex/evidence/directions"
rv="$root/docs/design/apex/review"
for pair in "P:c" "Q:a" "R:b"; do
  label="${pair%%:*}"; d="${pair#*:}"
  mkdir -p "$rv/$label" || exit 1
  for page in home article; do
    for theme in light dark; do
      src="$ev/$d-$page-$theme"
      cp "$src/w1440-full.png" "$rv/$label/$page-$theme-1440.png" || exit 1
      cp "$src/w390-full.png" "$rv/$label/$page-$theme-390.png" || exit 1
    done
    cp "$ev/$d-$page-light/metrics.json" "$rv/$label/$page-light-metrics.json" || exit 1
  done
  echo "staged $label"
done
