# Rules

The brief is kept verbatim at `BRIEF.md`. This file is the operating contract distilled from it,
plus the rules this repository already enforced before the programme began.

## Evidence

- A measurement without the command behind it does not go in a document. Record the command, the
  date, the commit and the machine's load where load can change the result.
- **Laboratory is not field.** Lighthouse, Playwright timings and local captures are laboratory
  data and are labelled so. Field targets are claimed only from real-user measurement, which this
  site does not yet collect.
- An automated pass is not a visual approval. A screenshot that was generated but not looked at is
  not evidence; say which captures were actually inspected.
- A static screenshot cannot prove animation quality, runtime behaviour, responsiveness or
  accessibility. Those stay **unverified** until inspected directly.
- Never claim to have inspected an image that was not inspected. Never claim a reference, version,
  integration, score or reviewer opinion that does not exist.
- Separate observed fact from assumption and from recommendation, in every report.
- A gate is not trusted until it has been made to fail. Record the negative control.
- Where an environment could not be tested (a browser, a device, a screen reader), record it as
  unverified rather than omitting it.

## Research

- Mobbin is the primary source. Secondary sources fill gaps Mobbin cannot cover, and never displace
  it.
- Metadata alone is not visual research. A reference is accepted only once its screen or section has
  been looked at.
- Every accepted reference carries the twelve fields listed in `RESEARCH_INVENTORY.md`.
- Reference targets are targets. Quality beats count, and a short honest inventory beats a padded
  one. Where Mobbin's coverage of a category is thin, record the gap instead of filling it.
- Respect third-party image licensing. Store canonical links and written annotations; do not
  redistribute reference imagery in this repository.

## Design

- No visual direction before research. No arbitrary typography, colour, layout or component choice.
- Personal aesthetic preference is not design evidence. Neither is a component library's default.
- No generic AI-style interface, unnecessary gradient, glass effect, decorative glow or rounded-card
  pile. No fake statistic, testimonial or placeholder article.
- Do not copy a reference. Extract the principle.
- No application-wide change without explicit visual approval from Dawit.
- Never invent a professional achievement or a project metric.

## Engineering

- Change only what the round's scope names. Flag adjacent problems; do not fix them unasked.
- No new dependency without flagging what it is, why, and whether a platform feature would do.
- Do not rewrite a working system for aesthetic reasons alone. Do not remove functionality without
  documenting the impact and getting approval.
- Preserve existing content and every valid URL.
- Small, coherent commits inside the approved scope. Gate each commit on the project's own check
  target's exit code, read in its own call.
- Accessibility and security are never traded for appearance. Neither is reading.
- **No push, merge, deploy, publish, production migration or award submission without Dawit's
  explicit authorisation at the time.**

## Mandatory visual verification

Every affected route, before and after, at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px, in
both light and dark. Plus these variations, which is where real defects live: long titles, long
paragraphs, large code blocks, missing images, loading, empty, error, slow network, keyboard-only,
reduced motion and browser zoom. Record what was inspected in `VERIFICATION_MATRIX.md`.

## Round closure protocol

A round closes only with all fifteen items. Classification is **PASS**, **CONDITIONAL PASS**,
**FAIL** or **BLOCKED**, and implementation being finished is never by itself a PASS.

1. Classification. 2. Acceptance criteria and measured outcomes. 3. References inspected.
2. Decisions made. 5. Files changed. 6. Commits created. 7. Tests executed. 8. Tests passed, failed
   and skipped. 9. Actual visual verification. 10. Performance and accessibility evidence.
3. Remaining defects. 12. Unverified claims. 13. Blockers. 14. Next-round prerequisites.
4. Updated programme documentation.

Each closed round gets a file under `rounds/`, and `STATUS.md` is rewritten at the same time.
