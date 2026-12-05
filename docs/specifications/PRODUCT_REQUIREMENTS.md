# Product requirements

`dawit.dev` is a personal engineering publication and a blog-first portfolio. The writing is the
product. The portfolio is a consequence of the writing, not a parallel section competing with it.

## What this is not

Stated first because these are the failure modes that would make the site generic:

- Not startup marketing. No hero with a value proposition, no feature grid, no call-to-action band.
- No hire-me buttons, no skill bars, no percentage proficiencies, no logo walls.
- No testimonials, no fabricated client list, no invented timeline of professional experience.
- No empty sections waiting to be filled, and no placeholder cards standing in for real work.

The last point is a structural rule, not a stylistic one: **a section that has no real content does
not render.** The projects showcase is architected and deliberately absent from navigation until real
projects exist. An empty state that says "projects coming soon" is a worse outcome than no section.

## Content types

| Type          | Route              | Purpose                               | Status                 |
| ------------- | ------------------ | ------------------------------------- | ---------------------- |
| Article       | `/writing/[slug]`  | Long-form engineering writing         | **Built**, 3 articles  |
| Writing index | `/writing`         | Chronological index                   | **Built**              |
| Note          | `/notes/[slug]`    | Short observations, not full articles | Round 06               |
| Experiment    | `/lab/[slug]`      | Reproducible benchmark or experiment  | Round 06               |
| Research      | `/research/[slug]` | Longer investigations with citations  | Round 06               |
| Series        | `/series/[slug]`   | Ordered multi-part sequences          | Round 06               |
| Project       | `/projects/[slug]` | Real engineering work                 | Architected, hidden    |
| Bookmark      | `/bookmarks`       | Annotated external references         | Round 06               |
| About         | `/about`           | Who is writing this                   | **Blocked**, see below |
| Account       | `/account`         | Reader preferences                    | Round 05               |
| Studio        | `/studio`          | Authoring and administration          | Round 06               |

Round 01 ships `/`, `/writing`, `/writing/[slug]` and `/rss.xml`. Navigation links only `/writing`,
so no link in the built site 404s. Routes appear in navigation when they have content.

## The `/about` page and the homepage introduction are blocked, deliberately

Both require biographical facts: what Dawit works on, what he has built, what he is interested in.
Those are not inferable from a repository, and writing them would mean inventing a professional
history for a real person. That is the single thing the positioning directive forbids most directly.

So they are blocked pending Dawit's own words rather than filled with plausible copy. The current
homepage introduces the _publication_ instead of the person, which is truthful and needs no
biographical claim.

What is needed, in his words: what he builds, what he is learning, what the writing is for, and
whatever he wants a reader to know. Two sentences would unblock the homepage; a paragraph unblocks
`/about`.

## The reading experience, which is the actual product

| Requirement                                 | Status                                                     |
| ------------------------------------------- | ---------------------------------------------------------- |
| Article readable with JavaScript disabled   | **Verified**: 917 words asserted present, JS off           |
| Measure of 60 to 75 characters              | **Verified**: 68ch cap, asserted in tests                  |
| Code blocks highlighted, both themes, no JS | **Verified**: Shiki CSS variables, 128 occurrences         |
| Code blocks keyboard-scrollable             | **Verified**: `tabindex="0"` plus a visible focus ring     |
| Tables do not overflow on a 375px viewport  | **Verified**: fixed by a rehype plugin, asserted           |
| Theme follows the system, override persists | **Verified**: `prefers-color-scheme` + localStorage        |
| No layout shift from fonts                  | **Verified**: `font-display: swap`, self-hosted, preloaded |
| Reading time shown                          | **Verified**: derived from word count, never hand-written  |
| Full-text RSS                               | **Verified**: `/rss.xml`, 3 items                          |
| Works at 375, 390, 430, 1440                | **Verified**: no overflow at any width                     |
| WCAG 2.2 AA                                 | **Verified**: 0 axe violations, 3 routes, 2 themes         |

## Community features, and their constraints

Planned for Rounds 05 to 07. Each carries a non-negotiable constraint:

- **Comments**: moderated, rate-limited, sanitized. The build pipeline currently trusts its input
  because the only author is the owner; accepting comments ends that, and `rehype-sanitize` becomes
  mandatory rather than optional.
- **Reactions**: one per user per article, enforced by a unique constraint rather than by UI state.
- **Bookmarks and reading progress**: private by default, synced only through an authorized shape.
- **Newsletter**: a form is deliberately absent today. A subscribe box that posts nowhere is a lie
  told to a reader, so it ships with the backend that serves it.

## Success criteria

The site succeeds if an engineer reading one article on a slow connection gets the full text quickly,
can read it in their preferred theme, can navigate it by keyboard, and finds nothing on the page that
was invented to fill space. Every performance and accessibility budget exists to serve that sentence.
