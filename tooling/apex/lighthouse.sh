#!/usr/bin/env bash
# Lighthouse lab runs, one at a time. Mobile (Lighthouse's default: simulated Moto G Power,
# slow 4G, 4x CPU) and desktop preset for each URL.
# Usage: tooling/apex/lighthouse.sh <label> <url> [url...]
# Uses the Lighthouse cached by an earlier npx run; nothing is added to the project.
set -u
label="${1:?usage: lighthouse.sh <label> <url> [url...]}"; shift
root="$(cd "$(dirname "$0")/../.." && pwd)" || exit 1
out="$root/docs/design/apex/evidence/lighthouse/$label"
mkdir -p "$out" || exit 1
LH="${LIGHTHOUSE_CLI:-$HOME/.npm/_npx/325431a8ccff5984/node_modules/lighthouse/cli/index.js}"
for url in "$@"; do
  slug=$(printf '%s' "$url" | sed -E 's#https?://##; s#[/:?=&]+#_#g; s#_$##')
  for preset in mobile desktop; do
    flags=(--quiet --output=json --output-path="$out/$slug-$preset.json" --chrome-flags="--headless=new --no-sandbox"
           --only-categories=performance,accessibility,best-practices,seo)
    [ "$preset" = desktop ] && flags+=(--preset=desktop)
    start=$(date +%s)
    CHROME_PATH=/usr/bin/chromium nice -n 19 node "$LH" "$url" "${flags[@]}" > "$out/$slug-$preset.log" 2>&1
    code=$?
    summary=$(node -e '
      const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
      const c = r.categories, a = r.audits;
      const s = (k) => Math.round((c[k]?.score ?? 0) * 100);
      console.log(`perf ${s("performance")} a11y ${s("accessibility")} bp ${s("best-practices")} seo ${s("seo")} | LCP ${Math.round(a["largest-contentful-paint"].numericValue)}ms TBT ${Math.round(a["total-blocking-time"].numericValue)}ms CLS ${a["cumulative-layout-shift"].numericValue.toFixed(3)} | lh ${r.lighthouseVersion}`);
    ' "$out/$slug-$preset.json" 2>/dev/null || echo "no report (exit $code), see $out/$slug-$preset.log")
    echo "[$slug/$preset] $(( $(date +%s) - start ))s $summary"
  done
done
echo "DONE lighthouse $label"
