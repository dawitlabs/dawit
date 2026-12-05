# Round 02B: three visual directions

Date: 2026-12-05. Verdict: **three runnable prototypes, awaiting visual approval. Nothing on a
public route has changed.**

## Why this round exists

The round 02 homepage was rejected as a generic dark documentation theme: no distinctive identity,
no editorial sophistication, no visual richness. That is a composition problem, not an engineering
one, so the engineering foundation, the content, the font subsetting, the accessibility
infrastructure and the gates are all untouched. Only the composition is in question.

## What was studied

Seven reference sites were captured rendered, desktop at 1440 and phone at 390, rather than read
about: clerk.com, blog.maximeheckel.com, distill.pub, rauno.me, emilkowal.ski, stripe.com,
vercel.com. The captures informed three specific moves.

- **Full-bleed asymmetry over a centred measure.** Vercel distributes a headline, a mark and a
  micro-copy column across the whole viewport; the rejected homepage put everything in one 68ch
  column. Direction A takes the full-bleed grid.
- **Surfaces that carry a figure.** Clerk's bento cards each hold a real product view, not an
  ornament. Direction B takes the elevated card holding a plate.
- **Every index entry carries its own figure.** Distill's archive gives each paper a date rail, an
  abstract and a diagram from the paper itself. Direction C takes that three-zone entry.

What was deliberately not taken: Maxime Heckel's full-bleed particle hero, which this project has
already rejected once, and Rauno's flat yellow, which collides with a palette already rejected.

## What each direction is

|              | A                                                            | B                                                    | C                                         |
| ------------ | ------------------------------------------------------------ | ---------------------------------------------------- | ----------------------------------------- |
| Name         | Modern editorial studio                                      | Creative engineering journal                         | Computational research publication        |
| Composition  | Full-bleed 2-zone grid, hairlines edge to edge, no container | Centred 76rem, elevated cards, bento index           | Rail plus body, three-zone entries        |
| Type         | Geist 800 display, mono metadata                             | Geist 620, mono chrome                               | Source Serif 4 body, Geist Mono labels    |
| Colour       | Paper and ink, one vermilion plane                           | Dark-first surfaces, indigo accent, per-subject hues | Paper and ink, deep teal key              |
| Artwork      | Flat poster plate on a colour plane                          | Telemetry panel on an inset surface                  | Numbered journal plate with hairline axes |
| Reading page | Prose left, apparatus in a sticky margin                     | Centred measure, contents rail left                  | Serif measure, contents in the rail       |

Routes, all noindex and unlinked from the site:

```
/studio/round-02b/            the review index
/studio/round-02b/{a,b,c}/            home
/studio/round-02b/{a,b,c}/article/    one real article, fully rendered
/studio/round-02b/{a,b,c}/colophon/   where the performance figures now live
```

## The two content moves the brief asked for

**The radar is gone.** No direction carries `ArticleMark`. It was an ornament that encoded nothing
while sitting next to a table of real measurements. The production component still exists and is
deleted when a direction lands, because deleting it now would mean editing the rejected homepage
instead of replacing it.

**The performance figures moved to a colophon.** Each direction has its own `/colophon/` page
carrying the four tracked budgets, the per-resource byte breakdown and the build facts, with the
measurement date and the producing command named. No direction shows a performance number on its
homepage; A and B link to the colophon from a closing band, C from a note row.

## The illustrations are the articles' own measurements

`apps/web/src/data/article-figures.ts` holds three figures, every value quoted from the article it
belongs to:

| Article                                    | Figure         | Data                                                                                                    |
| ------------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------- |
| Vite 8 ships Rolldown                      | Version delta  | `vite@8.4.1` pins Rolldown `~1.3.4`; `rolldown-vite@7.3.1` pins `1.0.0-beta.53`                         |
| Why this repo pins TypeScript 6            | Support range  | Three checkers' declared peer ranges against the 5, 6 and 7 majors, with 6.0.3 inside and 7.0.2 outside |
| A monochrome palette needs a contrast gate | Contrast ratio | 3.78, 4.01, 5.54 and 5.88 against the 4.5 threshold                                                     |

Each direction draws the same data in its own language: a flat poster plate, a telemetry panel, a
journal plate. Nothing in the file is estimated, and a figure that encoded no measurement is what
got removed in the first place.

## Measured results

| Gate                                     | Result                                                         |
| ---------------------------------------- | -------------------------------------------------------------- |
| `pnpm lint`                              | **EXIT 0**                                                     |
| `pnpm fmt:check`                         | **EXIT 0**, 87 files                                           |
| `pnpm typecheck`                         | **0 errors, 0 warnings**, 37 Astro files, 758 Svelte files     |
| `pnpm build`                             | **EXIT 0**, 15 pages                                           |
| `pnpm size`                              | **15.46 kB JS, 6.64 kB CSS** gzip, unchanged by the prototypes |
| `pnpm deps:validate`                     | **0 violations**                                               |
| `pnpm knip`                              | **0 unused**                                                   |
| axe-core, 9 prototype pages, both themes | **0 violations**                                               |

The size budget is unchanged because prototype CSS is served from `public/studio/` rather than
imported, so it never enters the `_astro` bundle the budget measures. That is also what keeps each
direction visually isolated: no prototype loads `global.css`.

### Contrast, fixed by measurement rather than by eye

The first axe pass found 11 colour-contrast failures across the three palettes. Each was resolved by
computing the ratio rather than nudging the value:

| Role                  | Was                    | Now                    | Ratio                            |
| --------------------- | ---------------------- | ---------------------- | -------------------------------- |
| B muted text, light   | `#858C9C`              | `#666D7C`              | 3.37 to 5.19 on surface          |
| B muted text, dark    | `#717A8D`              | `#7F8799`              | 4.07 to 4.87 on elevated surface |
| B subject cyan, light | `#0A7F8F`              | `#0B7280`              | 4.41 to 5.25 on canvas           |
| B dock glyph, dark    | white on `#8B7BFF`     | `#0B0A1A` on `#8B7BFF` | 3.29 to 5.94                     |
| C muted ink, light    | `#797D80`              | `#6A6E70`              | 4.12 to 5.11                     |
| C muted ink, dark     | `#7D807F`              | `#8B8E8D`              | 4.75 to 5.73                     |
| A figure plane        | `#FFFAF8` on `#D93C18` | `#FFFFFF` on `#CC3714` | 4.40 to 5.09                     |

A's figure labels also dropped their 0.72 opacity, because a translucent label over a saturated
plane measures its blended colour, not its declared one. Hierarchy there is carried by size instead.

## Type

The prototypes use the **unsubsetted** Geist Variable already vendored in `apps/web/fonts-source`,
which carries the full 100 to 900 weight axis; production still ships the 400 to 600 subset and its
budget is untouched. Direction C adds Source Serif 4, the Google Fonts latin variable build, SIL OFL
1.1, licence kept beside the file. Both are served from `/studio/fonts/` and reach no public page.

If C is chosen, Source Serif 4 goes through `tooling/fonts/subset.sh` before it goes anywhere near a
reader, and the Geist `wght` clamp in `src/styles/fonts.css` widens to whatever the chosen direction
actually uses. If A or B is chosen, Source Serif 4 is deleted.

## Evidence

36 screenshots in `docs/evidence/round-02b/`: 9 pages, desktop 1440 and phone 390, light and dark.

## What happens on approval

One direction is promoted into the public routes: its composition replaces `src/pages/index.astro`,
its stylesheets replace `home.css` and the relevant parts of `site.css`, its palette goes into
`packages/design-tokens` behind the existing contrast tests, `ArticleMark` and `WeightChart` are
deleted, the colophon becomes a real route, and the other two prototypes and their fonts are
removed. None of that happens before the direction is picked.
