#!/usr/bin/env bash
# Converts the evidence worth keeping in git to WebP under evidence/curated/.
# Full-page shots at 390 and 1440 for every captured page, before and after;
# viewport shots at the brief's other widths for the front page and an article;
# and the four directions as shown in the study.
set -u
root="$(cd "$(dirname "$0")/../.." && pwd)" || exit 1
ev="$root/docs/design/apex/evidence"
out="$ev/curated"
mkdir -p "$out/before" "$out/after" "$out/directions" || exit 1
webp() { nice -n 19 magick "$1" -quality 80 -define webp:method=6 "$2" || echo "FAILED $1"; }
count=0
for state in before after; do
  for page in home writing article about account tag privacy 404; do
    for theme in light dark; do
      dir="$ev/$state/$page-$theme"
      [ -d "$dir" ] || continue
      for w in 390 1440; do
        [ -f "$dir/w$w-full.png" ] && { webp "$dir/w$w-full.png" "$out/$state/$page-$theme-$w.webp"; count=$((count + 1)); }
      done
      if [ "$state" = after ] && { [ "$page" = home ] || [ "$page" = article ]; }; then
        for w in 375 768 1024 1920; do
          [ -f "$dir/w$w.png" ] && { webp "$dir/w$w.png" "$out/after/$page-$theme-$w-viewport.webp"; count=$((count + 1)); }
        done
      fi
    done
  done
done
for d in a b b2 c; do
  for page in home article; do
    for theme in light dark; do
      for w in 390 1440; do
        src="$ev/directions/$d-$page-$theme/w$w-full.png"
        [ -f "$src" ] && { webp "$src" "$out/directions/$d-$page-$theme-$w.webp"; count=$((count + 1)); }
      done
    done
  done
done
echo "curated $count images, $(du -sh "$out" | cut -f1)"
