# 0010. The site is a timeline, rebuilt from a named reference

Date: 2026-12-10. Status: accepted.

## Context

Four rounds of original visual direction were rejected. The brief for this round named a single
reference site, nerdy.dev, and asked for the design to be reproduced exactly, including its content
model: a filterable firehose feed of short notes and long articles rather than an index of articles.

That is a different decision from the previous four. The direction is no longer being proposed; it is
being matched, and "does it match" is a measurable question rather than a matter of taste.

## Decision

Reproduce the reference's register from measured values, not from its stylesheet.

Geometry, type and colour were read off the reference's rendered page with `getComputedStyle` rather
than inferred from its class names. The component CSS in `timeline*.css` is written here against
those measurements. The reference's own stylesheet is not copied: its token layer is Open Props,
which is MIT, and the ~60 values this design uses are inlined into `timeline-tokens.css` rather
than installed, because the package carries several hundred.

Four consequences follow, each deliberate.

**The type is `system-ui`, not Geist.** The reference uses the system stack at weights 100 through 900. ADR 0008 vendored Geist subsetted to a 400-800 weight clamp, which cannot render either end of
that range: the feed's dividers are weight 100 and its card titles are weight 900. The timeline pages
therefore load no web font at all. ADR 0008 still stands for the pages on the old register.

**Two palettes coexist, briefly.** `timeline-global.css` is a separate entry from `global.css`. The
previous design's `foundation.css`, `prose.css` and `site.css` resolve `--color-*` tokens that the
timeline does not define, and a half-resolved token is an invalid value rather than a default, which
fails silently and reads as a specificity bug. Pages not yet converted keep importing `global.css`.
The old entry goes when the last one is converted, and `timeline-search-bridge.css` — which maps
forty-five old token names onto the new values so the existing search dialog looks right — goes with
it.

**The contrast gate was extended, not replaced.** `timeline-contrast.test.ts` parses
`timeline-tokens.css` and asserts the pairs that occur, in both themes, in the spirit of ADR 0003.
It parses the sheet rather than restating its values so the test cannot pass while the shipped
palette fails. It was mutation-tested: swapping `--text-2` from `--gray-7` to `--gray-5` turns it
red on two pairs, naming both colours and both measured ratios.

**One colour deviates from the reference.** `--link` is indigo-7 (`#4263eb`), which measures 4.98:1
on a white card and **4.20:1** on the page background, so a link outside a card fails AA at the
reference's own value. `--link-on-document` is indigo-8 (`#3b5bdb`) at 4.78:1 and is used by the nav
and the rails. This is the same kind of derivation ADR 0003 recorded for `fg-muted`.

Two roles are deliberately outside the gate, and the test says so: `--surface-3`, a decorative
hairline, for the reason ADR 0003 gives; and `--surface-4`, whose only use is the oversized quote
mark set with `content: "❞" / ""`, announced as nothing and intended as a watermark at 1.49:1.

## Consequences

The homepage is now the publication rather than an index of it. Notes render in full in the feed and
articles render as a title and a summary, which means a new `notes` collection and a merged feed in
`lib/feed.ts`.

Filtering is CSS. The rails are `<fieldset>`s of radios, the page generates one `:has()` rule per
topic and per persona from the content, and the feed filters before any script runs. The scripts on
top only keep the counts and dividers honest and upgrade build-time dates to relative ones.

The persona rail renders nothing while the site has one identity, because a filter with one option
cannot change anything. It appears when `src/data/personas.ts` has a second entry.

Measured against the reference at 1440x900: card radius 64px, card `#ffffff` on `#e9ecef` light and
`#16191d` on `#030507` dark, divider weight 100 at 40px, card title weight 900, feed column
533.906px — the same figure the reference computes. No horizontal overflow at 1440 or 390, console
clean in both themes.

What is **not** converted yet: the article reading page, `/about`, `/writing`, the account pages and
the 404, which all still render on the old register; the reference's like button and its cross-page
view transitions, neither of which is built.
