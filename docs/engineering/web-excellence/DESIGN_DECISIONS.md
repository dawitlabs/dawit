# Design decision records

One record per substantial decision. Every record carries: the problem, the existing
implementation, supporting Mobbin references, alternatives considered, the chosen solution, why,
trade-offs, originality, accessibility, performance, and verification evidence. A record with no
reference says so and explains why none was needed.

Observed facts, assumptions and recommendations are kept apart inside each record.

---

## DDR-0001: the approved "B refined" direction is not carried forward

**Date** 2026-12-09. **Decided by** Dawit, at the opening gate.

**Problem.** The brief orders three new research-backed creative directions and forbids inventing a
direction before research. Two days earlier Dawit chose a direction by sight ("B refined") and it
was implemented, verified in three passes and shipped to production. Running the brief literally
means discarding an approved, live identity; keeping the identity means the brief's research
produces refinements only. The two readings lead to materially different work, so the question went
to him before any research began.

**Existing implementation.** `docs/design/apex/` holds the direction, the blind review that scored
it (B 74, A 70, C 67), and the implementation record `docs/engineering-journal/ROUND_03.md`. It is
live on `dawit.dev` at `origin/main` `295925a`.

**Mobbin references.** None. The decision is about scope, not about a pattern. "B refined" itself
was built from design _principles_ attributed to Clerk, Linear, Vercel and Stripe, with no Mobbin
reference behind any of its choices, which is the gap this programme exists to close.

**Alternatives considered.** (a) Refine "B refined" with Mobbin evidence, cheapest, keeps approved
work, no new approval gate. (b) Research with no commitment, then decide. (c) Full research-first
redo.

**Chosen solution.** (c). The live site is the functional baseline only. Three new directions go to
an approval gate.

**Trade-offs.** Discards a design Dawit approved by sight and that measured well (axe 0 on 16 page
and theme combinations, no overflow 320 to 1920, Lighthouse mobile 96/97/94/97 locally and 100 on
production for the article). The cost is accepted deliberately in exchange for an identity whose
every decision has a documented reference.

**Originality.** The redo must not converge back on the same magazine-in-one-ink answer by habit.
What history already rules out is recorded in `docs/design/apex/DIRECTIONS.md`: round 02's generic
dark documentation theme, round 02B's charts-as-artwork with monospace uppercase chrome, round 02D's
glass-and-gradient SaaS look.

**Accessibility, performance.** No immediate effect. Both are re-established per direction, and the
existing gates (contrast at build, axe in the browser suite, route byte budgets) apply unchanged to
whatever replaces the current design.

**Verification.** Dawit's answer at the gate, 2026-12-09.

---

## DDR-0002: this documentation tree, alongside the existing design history

**Date** 2026-12-09. **Decided by** Dawit, at the opening gate.

**Problem.** The brief's section 13 specifies `docs/engineering/web-excellence/`. The repository
already has `docs/design/apex/` serving the same purpose for the previous round, and
`docs/ROADMAP.md` already numbers rounds R00 to R03, which collides with the brief's R00 to R17.

**Alternatives considered.** (a) Rename the brief's rounds to a W prefix and extend
`docs/design/apex/`, no collision and one tree. (b) Adopt the brief's numbering and renumber the
existing roadmap. (c) The brief's tree exactly as written, separate.

**Chosen solution.** (c). The brief's numbering stays as written and is namespaced by path:
`PROGRAMME.md` carries the mapping table and the warning that an unqualified round number means
`docs/ROADMAP.md`.

**Trade-offs.** Two design-documentation trees to keep consistent, and a round number that means
different work depending on its path. Accepted for literal compliance with the brief.

**Verification.** Dawit's answer at the gate, 2026-12-09.

---

## DDR-0003: R01 hardening ships before creative work starts

**Date** 2026-12-09. **Decided by** Dawit, at the opening gate.

**Problem.** R01 production hardening (`docs/engineering-journal/BLOG_APEX_R01.md`) sat on a local
branch, 13 commits ahead of `main`: a hash-based Content Security Policy, CI, observability, account
deletion, rate limits, honest mail. New design work could branch off it, branch off `main`, or wait
for it to ship.

**Trade-offs of the alternatives.** Branching off the unmerged work entangles the new design with
whether that work ever lands. Branching off `main` leaves new markup unchecked against the CSP gate
until a later merge, which is how inline styles and scripts accumulate silently.

**Chosen solution.** Ship it first: pull request, CI green, migration 0003 applied to Neon, deploy,
then start creative work from a clean `main`.

**Why it matters to design.** The CSP is hash-based and gated: `pnpm check:csp` fails the build when
a page carries an inline block the policy does not cover. Any direction built after this lands is
verified against the rules that actually ship, so no concept can rely on inline style or script that
production will refuse.

**Verification.** In progress. `docs/runbooks/production-activation.md` is the checklist;
`rounds/R00_VERIFICATION.md` records what has been completed.
