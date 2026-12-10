---
title: "A monochrome palette needs a contrast gate, not good intentions"
description: "Two of the greys in a carefully specified black-and-white palette failed WCAG AA. A thirty-line test found both, and deliberately breaking the test proved it could."
publishedAt: 2026-12-05T11:00:00Z
category: "Design systems"
tags: ["accessibility", "design-systems", "testing", "css"]
---

A monochrome design system removes hue as a tool. Everything that would normally be carried by colour has to be carried by grey value, weight and spacing instead. That makes [contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) the single most load-bearing property in the palette, and it makes eyeballing it a bad idea.

## The specification had a hole

The palette I was given was precise: nine named light values, eight dark ones, all hex. It named a muted foreground for light mode (`#737373`) but not for dark mode. The obvious move is to reuse the same grey in both themes, since that is what "muted" means.

Reusing it fails. Against the dark canvas `#101010`:

```
#737373 on #101010 -> 4.01:1   (AA normal text needs 4.5:1)
#737373 on #171717 -> 3.78:1
```

<figure class="MediaScroller">
<svg viewBox="0 0 320 180" role="img" aria-label="Four grey swatches on the dark canvas: #737373 and #8F8F8F, each shown as text and as a block.">
  <rect width="320" height="180" fill="#101010"/>
  <rect x="24" y="30" width="120" height="54" rx="8" fill="#737373"/>
  <rect x="176" y="30" width="120" height="54" rx="8" fill="#8F8F8F"/>
  <text x="84" y="104" fill="#737373" font-family="monospace" font-size="13" text-anchor="middle">#737373</text>
  <text x="236" y="104" fill="#8F8F8F" font-family="monospace" font-size="13" text-anchor="middle">#8F8F8F</text>
  <text x="84" y="128" fill="#A3A3A3" font-family="monospace" font-size="12" text-anchor="middle">4.01:1</text>
  <text x="236" y="128" fill="#A3A3A3" font-family="monospace" font-size="12" text-anchor="middle">5.88:1</text>
  <text x="160" y="158" fill="#737373" font-family="monospace" font-size="11" text-anchor="middle">AA needs 4.5:1</text>
</svg>
</figure>

Both below the threshold, the second meaningfully so. Nothing about looking at those two swatches suggests a problem. The grey reads as unmistakably muted, which is exactly the job it was given.

## Encoding the rule instead of remembering it

Rather than fix the one value and move on, the relationship goes into a test. First, the pairs that matter are declared as data next to the palette:

```ts
export const textOnSurface = [
  { text: "fg-primary", on: "canvas" },
  { text: "fg-secondary", on: "surface" },
  { text: "fg-muted", on: "canvas" },
  { text: "fg-muted", on: "surface" },
  // ...
] as const;
```

Then a parameterised test walks every pair in both themes and reports the measured ratio in the failure message:

```ts
it.each(textOnSurface)("$text on $on clears AA", ({ text, on }) => {
  const ratio = contrastRatio(scheme[text], scheme[on]);
  expect(
    ratio,
    `${name}: ${text} (${scheme[text]}) on ${on} measured ${ratio.toFixed(2)}:1`,
  ).toBeGreaterThanOrEqual(4.5);
});
```

The message is the important part. A bare "expected 4.01 to be >= 4.5" sends you hunting. Naming both roles and both hex values makes the failure self-explanatory a year later.

## Proving the gate works

A passing test suite is weak evidence. A test that has never failed might be asserting nothing at all, and parameterised tests are especially prone to this because an empty input array passes silently.

So I broke it on purpose. Setting dark `fg-muted` back to `#737373` and re-running:

```
AssertionError: dark: fg-muted (#737373) on canvas (#101010) measured 4.01:1
AssertionError: dark: fg-muted (#737373) on surface (#171717) measured 3.78:1
Tests  2 failed | 36 passed (38)
```

Two failures, the right two, with the real numbers. Restoring the file returns all 38 to passing. Now the gate has been observed working, which is a different and much stronger claim than "the suite is green".

One detail on restoring: the copy came from a file I had put aside with `cp`, not from version control. The repository had no commits yet, so `git` held no copy of anything. A `git checkout -- <path>` at that moment would have thrown the work away rather than restored it.

## What does not belong in the gate

Borders are the interesting exception. A hairline separator at `#E5E5E5` on `#FAFAFA` measures about 1.2:1 and should stay that way, because it is decoration rather than a control boundary. Forcing 3:1 on every border produces the heavy, boxy look that the design is specifically trying to avoid.

So the palette carries two roles: `border` for separators, which is exempt, and `border-strong` for boundaries that identify a control, which is tested at 3:1. Getting that distinction into the token names is what lets the test be strict without making the design ugly.

> An accessibility rule you hold in your head protects only the screens you are looking at today.
