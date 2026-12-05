#!/usr/bin/env bash
# Subsets the vendored Geist fonts. Reproducible: run it and the output files
# are byte-identical, so the committed fonts can always be re-derived.
#
# Subsetting is by Unicode RANGE, not by characters currently used on the site.
# Observed usage today is 97 distinct characters, 4 of them non-ASCII; cutting
# to that would make the next article render in a fallback font. The ranges
# below cover what a technical English publication plausibly needs.
#
# Requires fontTools and the woff2 CLI tools. fontTools has no brotli module
# here, so woff2 is round-tripped through TTF rather than read directly.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$ROOT/apps/web/fonts-source"
OUT="$ROOT/apps/web/public/fonts"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# Kept for both faces:
#   0000-00FF  Basic Latin + Latin-1 (accents, (c), degree, +-, x, /)
#   0100-017F  Latin Extended-A (European names in citations)
#   0300-036F  combining diacriticals
#   0370-03FF  Greek (maths and CS notation: alpha, lambda, sigma)
#   2000-206F  General Punctuation (dashes, quotes, ellipsis, footnote marks)
#   2070-209F  super/subscripts
#   20A0-20CF  currency
#   2100-214F  letterlike (TM, numero, script l)
#   2150-218F  number forms (fractions)
#   2190-21FF  arrows (the footnote backlink is U+21A9)
#   2200-22FF  mathematical operators (<=, >=, approx, !=, sum, infinity)
#   2300-23FF  misc technical (command, option, return: keyboard keys)
#   25A0-25FF  geometric shapes (bullets, markers)
#
# Deliberately dropped, and what it costs:
#   U+0400-052F  Cyrillic, 134 codepoints. The bulk of the saving.
#   U+1E00-1EFF  Latin Extended Additional, 99 codepoints. This is Vietnamese
#                and a few Welsh forms. The publication is English-only; these
#                fall back to the system font, which covers them on every
#                mainstream platform. Revisit if content ever needs them.
#   U+0180-024F  Latin Extended-B, U+0250-02FF IPA and modifier letters.
#   U+2600-27BF  Misc symbols and dingbats, U+0E3F Baht, CJK punctuation.
# No OpenType feature is dropped: --layout-features='*' keeps all 29 on the
# sans and all 23 on the mono, tabular-nums included.
#   FB00-FB06  fi/fl ligature codepoints. The `liga` feature is retained so
#              "fi" in text still forms a ligature either way; these cover the
#              literal characters, which turn up in text pasted out of PDFs.
COMMON="U+0000-00FF,U+0100-017F,U+0300-036F,U+0370-03FF,U+2000-206F,U+2070-209F,U+20A0-20CF,U+2100-214F,U+2150-218F,U+2190-21FF,U+2200-22FF,U+2300-23FF,U+25A0-25FF,U+FB00-FB06"

# The mono additionally keeps box drawing and block elements, because pasted
# `tree` output and ASCII diagrams in code blocks use them and this is the only
# face code renders in.
# U+2400-243F is Control Pictures: the open box and newline symbols used to
# show whitespace in code samples.
MONO_EXTRA="U+2400-243F,U+2500-257F,U+2580-259F"

subset() { # <in.ttf> <out.ttf> <unicodes> [extra args...]
  local in="$1" out="$2" uni="$3"; shift 3
  # --layout-features='*' keeps every OpenType feature. tabular-nums is used by
  # the design tokens, and dropping features to save a few hundred bytes is
  # exactly the silent capability loss this round is told to avoid.
  pyftsubset "$in" \
    --output-file="$out" \
    --unicodes="$uni" \
    --layout-features='*' \
    --no-hinting \
    --desubroutinize \
    --drop-tables+=DSIG \
    --name-IDs='*' \
    "$@"
}

echo "== sans =="
woff2_decompress < /dev/null >/dev/null 2>&1 || true
cp "$SRC/Geist-Variable.woff2" "$WORK/sans.woff2"
( cd "$WORK" && woff2_decompress sans.woff2 >/dev/null )
# The wght axis is clamped to the range the design actually uses, which shrinks
# gvar, the single largest table in the variable font, without losing any weight
# in use. The approved round 02D homepage sets its display headline at 800 and
# its card titles at 700, so the range is 400-800; it was 400-600 until then.
python3 -I -m fontTools.varLib.instancer \
  "$WORK/sans.ttf" wght=400:800 --output "$WORK/sans-clamped.ttf" >/dev/null
subset "$WORK/sans-clamped.ttf" "$WORK/sans-sub.ttf" "$COMMON"
woff2_compress "$WORK/sans-sub.ttf" >/dev/null
mv "$WORK/sans-sub.woff2" "$OUT/Geist-Variable.subset.woff2"

echo "== mono =="
cp "$SRC/GeistMono-Regular.woff2" "$WORK/mono.woff2"
( cd "$WORK" && woff2_decompress mono.woff2 >/dev/null )
subset "$WORK/mono.ttf" "$WORK/mono-sub.ttf" "$COMMON,$MONO_EXTRA"
woff2_compress "$WORK/mono-sub.ttf" >/dev/null
mv "$WORK/mono-sub.woff2" "$OUT/GeistMono-Regular.subset.woff2"

echo
printf '%-42s %8s\n' "file" "bytes"
for f in "$OUT"/*.woff2; do printf '%-42s %8s\n' "$(basename "$f")" "$(stat -c%s "$f")"; done
