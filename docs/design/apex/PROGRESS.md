# APEX progress log

Branch `feat/apex` (from `feat/sign-in-icons` @ a0bfe39, which is what production runs).
Brief: `docs/design/apex/BRIEF.md`. **No push, no deploy without Dawit's authorisation.**

## Tools (durable)

- `tooling/apex/capture.sh <label> [base] [pages]`: measure.mjs over 8 pages x light/dark against a running server.
- `tooling/apex/capture-directions.sh [a,b,c]`: same over the direction mockups (file://).
- `tooling/apex/summarize.sh <label>`: one table from every metrics.json under evidence/<label>.
- `tooling/apex/lighthouse.sh <label> <url...>`: Lighthouse 12.6.0 (cached by npx), mobile + desktop.
- Preview server: build with `PREVIEW_ADAPTER=node pnpm build`, run `pnpm preview` from apps/web with
  DATABASE_URL, BETTER_AUTH_SECRET, GITHUB_*, GOOGLE_* exported from apps/web/.env (grep single keys,
  never source the file). Port 4321. Stop it by PID from `ss -ltnp`.

## Phase 1: baseline (done 2026-12-07)

Evidence: `docs/design/apex/evidence/before/<page>-<theme>/` (8 widths, axe, keyboard, LCP/CLS).

- axe 0 everywhere; no overflow 320-1920; lab LCP 204-1308 ms; CLS <= 0.0022.
- Console errors were 429s from three islands each fetching the session: fixed in ffa4e53.
- Home "Latest writing" is blank in a full-page capture: the GSAP data-reveal hides content until a
  scroll event fires. Motion must be non-blocking.
- Focus heuristic: /writing/ 12/15 and /tags/ 13/14 stops without a visible indicator (unverified).
- Article runs 9 animations under reduced motion (likely scroll-driven code-block edges; unverified).
- Size gate: public JS 98.68/100 kB (GSAP+ScrollTrigger+Lenis ~53 kB of it), article HTML 10.3/11 kB.
- No newsletter exists; Resend domain unverified, so an email newsletter cannot send. RSS is real.
- GFM footnotes supported by the pipeline; one is used (`vite-8-ships-rolldown.md`, corrected 2026-12-08 in R01). No diagram tooling.
- About colophon claims "one Svelte 5 island"; false since accounts/tab bar/comments. Fix content.

## Phase 2-3: directions

Mockups `docs/design/apex/directions/{a,b,c}/{home,article}.html`, gallery `directions/index.html`.
A "Sheet" (Swiss), B "Issue" (Editorial, 3D typographic covers), C "Bench" (Lab, dithered specimens).
Rejected before (do not repeat): 02 generic dark docs; 02B charts-as-artwork x3 with mono caps chrome.
Independent review brief: `docs/design/apex/review/REVIEW_BRIEF.md` (labels P=c, Q=a, R=b).

## Phase 4: gate

One question to Dawit to confirm the direction (his own rule after 02B: agree the composition before
implementation). Everything else is decided without asking.

## Phase 5+: implementation, verification, docs

(filled in after the gate)

## Lighthouse (lab, v12.6.0 cached; not the current 13.x)

Production baseline 2026-12-07 ~15:00, host load average 6-10 on 2 cores:

| Page      | Mobile perf | Desktop perf   | A11y | BP  | SEO | Mobile TBT |
| --------- | ----------- | -------------- | ---- | --- | --- | ---------- |
| /         | 85          | 100            | 100  | 100 | 100 | 581 ms     |
| /writing/ | 93          | 100            | 100  | 100 | 100 | 310 ms     |
| article   | 99          | 98 (CLS 0.085) | 100  | 100 | 100 | 99 ms      |
| /about    | 77          | 100            | 100  | 100 | 100 | 1042 ms    |

Local baseline discarded: host load average reached 20, desktop TBT 1.4-1.5 s, preview server
uncompressed, and the local build is noindex (SEO 66). **Method for the final comparison:** build
before and after the same way, measure back to back, median of three runs per page, record the load
average, and report production separately as context.

## Gate: decided 2026-12-07

Dawit chose **B refined** (`directions/b2/`). Independent review: B 74, A 70, C 67; B refined was built
from the reviewer's prescription. From here on, decide everything else and document it.

## Status (2026-12-07, end of round)

Implemented, verified in three passes, documented. Not pushed, not deployed. The round's record is
`docs/engineering-journal/ROUND_03.md`; open items are its "Remaining weaknesses" and "Release
readiness" sections. Next steps need Dawit: review on a device or a preview deployment, decide on
the article's mobile Lighthouse 94, and approve or decline a higher `/get-session` rate limit.

Gotchas found this round: the browser suite's global teardown stops whatever preview server is
running; `capture.sh` now fails loudly when a run writes no metrics; the local Lighthouse SEO
score is 66 by design (local builds are noindex).
