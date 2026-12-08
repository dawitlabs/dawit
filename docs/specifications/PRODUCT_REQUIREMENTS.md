# Product requirements

`dawit.dev` is a personal engineering publication and a blog-first portfolio. The writing is the
product. The portfolio is a consequence of the writing, not a parallel section competing with it.

Statuses below use the vocabulary in `docs/ROADMAP.md`: IMPLEMENTED (in the code), VERIFIED
(implemented and proven by a named check), PARTIAL, PLANNED, SUPERSEDED, BLOCKED, DEFERRED. Last
reconciled against the code on 2026-12-08 (R01, branch `r01/production-hardening`).

## What this is not

Stated first because these are the failure modes that would make the site generic:

- Not startup marketing. No hero with a value proposition, no feature grid, no call-to-action band.
- No hire-me buttons, no skill bars, no percentage proficiencies, no logo walls.
- No testimonials, no fabricated client list, no invented timeline of professional experience.
- No empty sections waiting to be filled, and no placeholder cards standing in for real work.

The last point is a structural rule, not a stylistic one: **a section that has no real content does
not render.** The same rule covers promises: a control or a sentence that offers something the
deployment cannot do (an email it cannot send) does not render either.

## Content types and routes

| Type                                 | Route                | Status                                                                                                                  |
| ------------------------------------ | -------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Article                              | `/writing/[slug]`    | VERIFIED. 3 articles (560 to 704 words), all dated 2026-12-05                                                           |
| Writing index                        | `/writing`           | VERIFIED                                                                                                                |
| Tag page                             | `/tags/[tag]`        | IMPLEMENTED. Tags with one article are noindexed and left out of the sitemap on purpose                                 |
| Tag index                            | `/tags/`             | PLANNED (R03). Currently a 404                                                                                          |
| About                                | `/about`             | IMPLEMENTED, from Dawit's own words. Thin; repeats the front page (R00 B6)                                              |
| Account                              | `/account`           | VERIFIED. Sign-in, saved and read lists, account deletion; reply-email setting only when mail works                     |
| Privacy, terms                       | `/privacy`, `/terms` | IMPLEMENTED                                                                                                             |
| RSS                                  | `/rss.xml`           | PARTIAL: excerpts only (`rss.xml.ts` sends `description`), not full text. Full text R03                                 |
| Series                               | `/series/[slug]`     | PLANNED (R03)                                                                                                           |
| Note, experiment, research, bookmark | various              | DEFERRED until there is content for them                                                                                |
| Project                              | `/projects/[slug]`   | DEFERRED, and absent from navigation until real projects exist                                                          |
| Authoring studio                     | `/studio`            | DEFERRED. The `/studio/` URLs that existed were rejected design prototypes; since R01 they are not in production builds |
| Old SvelteKit posts                  | `/p/[slug]`          | BLOCKED on Dawit: port, redirect or retire (R00 D17). Currently 404                                                     |

## The reading experience, which is the actual product

| Requirement                                 | Status and evidence                                                                                                                             |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Article readable with JavaScript disabled   | VERIFIED: 715 words of `main` present with scripting off, production, 2026-12-08 (R00 `screens/report.json`)                                    |
| Measure of 60 to 75 characters              | **Discrepancy.** The token is `58ch` (APEX "B refined", 2026-12-07). Dawit to confirm whether 58ch replaces the requirement                     |
| Code highlighted in both themes, no JS      | VERIFIED: Shiki CSS variables, browser suite                                                                                                    |
| Code blocks readable on a phone             | VERIFIED: code wraps rather than scrolls (ADR 0012)                                                                                             |
| Theme follows the system, override persists | VERIFIED: `prefers-color-scheme` plus localStorage; the stored choice applies before first paint under the CSP (R01)                            |
| No layout shift from fonts                  | VERIFIED: self-hosted, subset, preloaded; CLS 0 in the R00 and R01 browser suites                                                               |
| Reading time shown                          | IMPLEMENTED: derived from word count                                                                                                            |
| Works at 390, 768 and 1440 px               | VERIFIED: no horizontal overflow on 8 routes x 2 themes x 3 widths, production, 2026-12-08 (R00)                                                |
| WCAG 2.2 AA                                 | VERIFIED by automated check only: 0 axe violations, 8 routes x 2 themes (R00) and the R01 suite. Screen readers, zoom and text spacing untested |
| Reading survives backend failure            | VERIFIED by construction: articles are prerendered and the middleware does not run for them; `/api/health` 503 does not touch reading           |

## Participation, and its constraints

| Feature              | Status   | Constraint, and how it is enforced                                                                                                   |
| -------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Sign-in              | VERIFIED | GitHub and Google. Email and password is off unless `EMAIL_PASSWORD_SIGN_IN=on` **and** mail works (R01)                             |
| Comments             | VERIFIED | Sanitized on write (`rehype-sanitize` allowlist), confirmed address required, 5 per 10 minutes per reader (atomic, R01), depth 3     |
| Reactions            | VERIFIED | One per reader per article per kind (unique index); 60 a minute per reader (R01)                                                     |
| Saved and read lists | VERIFIED | Private to the reader; identity from the session only                                                                                |
| Moderation           | VERIFIED | Owner only (`MODERATOR_USER_IDS`): hide and restore, each with an audit row (R01). No queue, no dashboard: not needed at this volume |
| Account deletion     | VERIFIED | Self-serve, confirmed, recent sign-in; other readers' replies survive (R01, `docs/runbooks/data-migrations.md`)                      |
| Reply emails         | BLOCKED  | Built and tested with a mocked provider. Production has no mail configured, so the setting and the promise are not shown (R01)       |
| Newsletter           | PLANNED  | R03, after mail. A subscribe box that posts nowhere is a lie told to a reader, so it ships with the backend that serves it           |

## Success criteria

The site succeeds if an engineer reading one article on a slow connection gets the full text quickly,
can read it in their preferred theme, can navigate it by keyboard, and finds nothing on the page that
was invented to fill space. Every performance and accessibility budget exists to serve that sentence.
