#!/usr/bin/env bash
# Prints one row per measure.mjs run under docs/design/apex/evidence/<label>/.
# Usage: tooling/apex/summarize.sh <label>
set -u
label="${1:?usage: summarize.sh <label>}"
root="$(cd "$(dirname "$0")/../.." && pwd)" || exit 1
python3 -I - "$root/docs/design/apex/evidence/$label" <<'PY'
import json, os, sys
base = sys.argv[1]
rows = []
for name in sorted(os.listdir(base)):
    f = os.path.join(base, name, "metrics.json")
    if not os.path.isfile(f):
        continue
    m = json.load(open(f))
    perf = m.get("perf", {})
    over = [w for w, v in m.get("widths", {}).items() if v.get("horizontalOverflow")]
    kb = m.get("keyboard", {})
    rows.append([
        name,
        str(m.get("axeDesktop", {}).get("violations", "?")),
        str(m.get("axeMobile", {}).get("violations", "?")),
        ",".join(over) or "none",
        str(len(m.get("consoleErrors", []))),
        str(perf.get("lcpMs", "?")),
        str(perf.get("cls", "?")),
        f'{kb.get("withVisibleIndicator", "?")}/{kb.get("tabStops", "?")}',
        str(m.get("reducedMotion", {}).get("animationsRunning", "?")),
        str(round(perf.get("externalBytes", 0) / 1024)),
    ])
head = ["run", "axe-d", "axe-m", "overflow", "console", "lcp-ms", "cls", "focus", "rm-anim", "kB"]
w = [max(len(r[i]) for r in rows + [head]) for i in range(len(head))]
print("  ".join(h.ljust(w[i]) for i, h in enumerate(head)))
for r in rows:
    print("  ".join(c.ljust(w[i]) for i, c in enumerate(r)))
PY
