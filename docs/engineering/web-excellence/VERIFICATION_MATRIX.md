# Verification matrix

What has actually been looked at, per route, viewport and theme, and what has not. A generated
screenshot that nobody opened is not evidence and is not recorded as inspected.

## Routes in scope

Nine route shapes, from `apps/web/src/pages/`:

| Route              | Note                                                                     |
| ------------------ | ------------------------------------------------------------------------ |
| `/`                | Home                                                                     |
| `/writing/`        | Article index                                                            |
| `/writing/<slug>/` | Article. Three exist, all 560 to 704 words, dated 5 December 2026        |
| `/tags/<tag>/`     | Tag listing. No tag index page exists                                    |
| `/about`           |                                                                          |
| `/account/`        | Signed out and signed in behave differently and count as separate states |
| `/privacy`         |                                                                          |
| `/terms`           |                                                                          |
| `/404`             |                                                                          |

## Viewports and themes

320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px, each in light and dark: 18 captures per route
state. Nine route shapes with `/account/` counted twice is ten states, so a full pass is 180
captures.

## Status, 2026-12-09

**Nothing in this programme has been captured yet.** No creative direction exists to capture, and
the brief forbids producing one before research.

The current design does have evidence, from the superseded round: 8 pages in both themes at 8 widths
in `docs/design/apex/evidence/`, which recorded 0 axe violations, no horizontal overflow from 320 to
1920, and a visible focus indicator at every keyboard stop. That evidence belongs to the design this
programme intends to replace, so it is the **before** baseline, and it covers 8 of the 9 widths
(430 px was not in that run) and 8 of the 10 route states.

A fresh, complete before baseline at all nine widths is a prerequisite of the first round that
changes a rendered page, not of the research round.

## Variations

These are where defects actually live, and none has been inspected for this programme:

| Variation          | How it will be produced                                                                        | Status                        |
| ------------------ | ---------------------------------------------------------------------------------------------- | ----------------------------- |
| Long article title | Test-only fixture article. None exists yet; listed as an R02 prerequisite in `docs/ROADMAP.md` | Not inspected                 |
| Long paragraphs    | Same fixture                                                                                   | Not inspected                 |
| Large code blocks  | Same fixture. Code wraps rather than scrolls per ADR 0012                                      | Not inspected                 |
| Missing images     | Cover objects are CSS and markup, not images, so this needs a deliberate failure case          | Not inspected                 |
| Loading states     | Islands: comments, reactions, saved list, account                                              | Not inspected                 |
| Empty content      | Zero comments, empty library, a tag with no articles                                           | Not inspected                 |
| Error states       | API failure in each island, and `/404`                                                         | Not inspected                 |
| Slow network       | Throttled profile in the browser suite                                                         | Not inspected                 |
| Keyboard only      | Every interactive stop, with a visible indicator                                               | Baseline only, previous round |
| Reduced motion     | `prefers-reduced-motion: reduce`. The previous round left one scroll-linked animation          | Baseline only, previous round |
| Browser zoom       | 200% and 400%. Never tested on this site                                                       | Not inspected                 |
| Screen reader      | Never tested on this site                                                                      | Not inspected                 |

## Environments

Recorded as unverified until run, per the brief's section 15:

| Environment    | Status                                  |
| -------------- | --------------------------------------- |
| Chromium       | Available. The browser suite runs on it |
| Firefox        | Not run                                 |
| WebKit         | Not run                                 |
| Safari, macOS  | No device. Unverifiable here            |
| Android Chrome | No device. Unverifiable here            |
| iOS Safari     | No device. Unverifiable here            |

Dawit has an iPhone, so iOS Safari can be verified by him on a preview deployment. Nothing else on
that list can be certified from this machine, and no round may claim otherwise.
