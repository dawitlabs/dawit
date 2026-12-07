# Independent review: the implemented redesign

You are reviewing rendered screenshots and measurement files only. Do not read any source code
(HTML, CSS, JS, TS, Astro or Svelte files). Judge what is on screen.

## The product

dawit.dev is a personal engineering publication. The author is an AI and software engineer; the
pieces are long-form technical articles, each built around a measurement that can be re-run.
Readers are engineers. The core job is **reading long technical articles**; secondary jobs are
browsing the index, searching, and signing in to save articles and comment.

## What the owner asked for

A distinctive, internationally competitive engineering publication with a recognisable identity,
not a generic AI-designed site. No unnecessary gradients, glass or glow; no SaaS landing patterns;
no excessive cards, badges, pills or rounded containers; no fake content. Editorial typography,
asymmetric composition, distinctive article artwork, refined monochrome with restrained support
colour. Light mode warm and paper-like; dark mode cinematic, restrained and intentional. WCAG 2.2
AA and performance must not be sacrificed.

The chosen direction, picked by the owner by sight from four candidates: an engineering magazine
printed in one ink. Each article's cover is its key number as a monochrome ink object with numbered
callouts quoting the article's own values; the accent (ultramarine) marks only state and the value
that matters.

## Files

Under `docs/design/apex/evidence/after/<page>-<theme>/` for page in home, writing, article, about,
account, tag, privacy, 404 and theme in light, dark:

- `w1440-full.png` and `w390-full.png`: full-page captures.
- `w320.png`, `w375.png`, `w430.png`, `w768.png`, `w1024.png`, `w1920.png`: first screen at each
  width.
- `metrics.json`: axe (WCAG 2.2 AA tags) at desktop and phone, horizontal overflow at 320 to 1920,
  console errors, keyboard tab stops and whether each showed a visible focus indicator, lab LCP and
  CLS, and animations running under reduced motion.

The design as it was before this work is at `docs/design/apex/evidence/before/` with the same
layout, for comparison.

## Known capture artefacts: do not score these

- At phone widths a fixed bottom tab bar appears part-way down full-page captures, and the paper
  grain may stop at a hard horizontal line. Chromium pins fixed layers to the first viewport when
  it stitches a full-page image; on a device both sit at the screen edges.
- The 768 px captures in this set predate a fix: between 640 and 900 px the masthead now keeps the
  Writing and About links and an icon search button. Judge 768 on everything else.
- Lab LCP comes from a local, uncompressed preview server under load and is not a field number.

## What to return

1. A score on the 100-point scorecard in
   `/home/dave/.claude-2/skills/design-engineer/references/critique.md`, every line labelled
   measured or judged, citing the file you looked at.
2. A 1-10 rating on originality, readability, accessibility, responsiveness, performance and
   long-term maintainability, with one sentence of evidence each.
3. The ten most important weaknesses you can see, most important first, each with the file and
   the location in it, and what would fix it.
4. A comparison with the before state: what is better, what is worse.

Be blunt; an inflated score is useless to the owner.
