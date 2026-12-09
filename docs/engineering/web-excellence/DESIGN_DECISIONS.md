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

---

## DDR-0004: three directions derived from the research, not from preference

**Date** 2026-12-09. **Decided by** the W-R01 evidence, for Dawit's approval at the W-R02 gate.

**Problem.** The brief requires three genuinely distinct directions, each with its own creative
identity, typography, colour, composition philosophy, navigation, editorial architecture,
interaction and motion language, mobile identity and signature experience, and forbids three
colourways of one layout.

**Existing implementation.** The live site is the "B refined" direction, set in Geist Sans and
Geist Mono on a monochrome palette, with a conventional header, a card-based writing index and no
signature interaction. It is the functional baseline and nothing more, per DDR-0001.

**How the three were separated.** Each direction is anchored to a different answer to one
question: _what kind of object is this site?_ An instrument, a publication, or a poster series.
That choice then forces typography, colour, navigation and motion, rather than those being picked
and rationalised afterwards. Each direction takes a disjoint set of adopted references, so no two
are built from the same evidence.

|             | Instrument                                  | Press                                       | Field                                 |
| ----------- | ------------------------------------------- | ------------------------------------------- | ------------------------------------- |
| The site is | measuring apparatus                         | a publication of record                     | a poster series                       |
| Type        | grotesque + monospace chrome                | Didone + serif body + small caps            | one grotesque at extreme scales       |
| Colour      | near-monochrome, one signal red             | warm paper and ink, printer's red           | saturated category fields             |
| Navigation  | fixed instrument bar, bottom tabs on mobile | masthead compressing to a rule              | full-screen overlay                   |
| Editorial   | numbered hairline list with provenance      | contents page with folios and month spines  | full-width colour bands               |
| Images      | generated figures in a window               | figures with caption and credit             | none at all, ever                     |
| Signature   | X-ray contrast measurement                  | the edition and its corrections             | the field, with a live contrast meter |
| Anchored to | MOB-031, MOB-010, MOB-016, MOB-023          | MOB-016, MOB-005, MOB-022, MOB-018, MOB-026 | MOB-003, MOB-030, MOB-029, MOB-032    |

**Alternatives considered.** Three variations on the editorial list, which is what the evidence
most supported and what the brief explicitly forbids. Rejected.

**Originality.** Each signature is tied to something true about this author rather than bolted on.
He published an article about a contrast gate, so Instrument measures contrast. He writes from
measurements against specific versions, so Press publishes editions and corrections. His work has
no screenshots to show, so Field removes images entirely rather than inventing mockups.
`docs/design/apex/DIRECTIONS.md` records what history already rules out, and none of the three
returns to it.

**Accessibility.** Every direction's palette was measured against its rendered pixels rather than
assumed, in both appearances. Results are in the W-R02 record.

**Verification.** Prototypes at `prototypes/w-r02/`, screenshots and measurements in the W-R02
record. **Not yet approved by Dawit.** No production component has been touched.

---

## DDR-0005: prototypes are self-contained files, not a served application

**Date** 2026-12-09.

**Problem.** The prototypes need ES modules for a sane architecture, but `file://` blocks module
imports, and starting a local server needs Dawit's permission, which was not sought because he was
not present to give it.

**Chosen solution.** Sources stay modular under `prototypes/w-r02/<direction>/`. A twenty-line
bundler inlines the shared content, the direction's CSS and its renderer into one self-contained
HTML file per page under `dist/`. Every prototype and the laboratory open by double-clicking.

**Trade-offs.** `dist/` is generated output committed to the repository, which is normally wrong.
It is accepted here because the deliverable is something Dawit opens, and requiring him to run a
build first would defeat that. The sources remain the thing that is edited.

**Verification.** `node prototypes/w-r02/bundle.mjs` regenerates everything.

---

## DDR-0006: no project statistic appears unless the repository states it

**Date** 2026-12-09.

**Problem.** The brief requires a project listing and a project showcase. This site has no projects
section, and the author's public work is mostly command-line tooling with no interface to
photograph. The obvious filler, download counts, adoption claims, benchmark figures or screenshot
mockups, is forbidden.

**Chosen solution.** The projects pages are built from the eleven public repositories on
`github.com/dawitlabs`, using the descriptions their owner wrote. The listing is a typographic
index rather than a grid of screenshots, following MOB-030. A headline figure appears for a
project only where its own description states one: APEX states fifteen targets and thirty policy
rules, pixelfield states twenty-six effects. Every other project shows no figure rather than a
filled slot.

**Trade-offs.** The index has less visual appeal than a grid of mockups. It is also true, and it
suits work that is genuinely text and code.

**Verification.** `prototypes/w-r02/shared/content.js` carries the data and its provenance in a
header comment. Repository facts read from the GitHub API on 2026-12-09.

---

## DDR-0007: the askpalette register, dark by default, warm neutral ramp

**Date** 2026-12-09.

**Problem.** Three built directions were rejected in one line. The cause was recorded in STATUS.md:
the directions were built without first reading the recorded taste file, and without agreeing a
reference. Rebuilding from another inferred composition would have repeated it.

**Chosen solution.** A reference shortlist of sixteen real sites was captured and shown; the pick
was askpalette.com, and the site was rebuilt in that register. The stored capture of that site
described a white page and was wrong, so its palette was re-measured live: dark, zero borders,
zero shadows. The neutral ramp was retuned warm by holding each step's relative luminance while
moving its channels, so no contrast ratio moved more than 0.003. Dark is unconditional; the
`prefers-color-scheme` auto-flip was removed and the toggle is the only route to light.

**Trade-offs.** Ignoring the system's light preference is a real cost, paid because the design is
drawn for the dark page and the light theme is a derivative of it, not a peer.

**Verification.** `node tooling/scripts/design-verify.mjs` measures 80 page/width/theme
combinations: 0 failures, worst contrast 4.53:1 dark and 4.54:1 light, no overflow at 320-1920.
Contrast is read off a painted canvas rather than parsed from `getComputedStyle`, which returns
the authored colour space. The gate was proved able to fail by mutating a token: 2.44:1, exit 1.

---

## DDR-0008: one flat band colour, chosen by sight, and no gradient

**Date** 2026-12-09.

**Problem.** The band above the footer shipped as an orange-amber-blue gradient. It was rejected
twice, the second time naming both the gradient and the colour.

**Chosen solution.** Six candidates, four flat and two gradient, were rendered on the real page and
shown as one sheet. Sand `#EFE1C9` flat was chosen. The `from`/`via`/`to` tokens were replaced by a
single `beacon.surface` rather than left in place pointing at one value.

**Trade-offs.** A flat band is quieter than a gradient. That is the point; the figures carry the
colour on this site.

**Verification.** Ink measures 14.76:1 on the band. Removing the gradient also removed the gate's
need to skip gradient-backed nodes and measure them separately: that count is now 0, so every node
in the band is measured directly.

---

## DDR-0009: surface fills carry hierarchy, not outlines

**Date** 2026-12-09.

**Problem.** The participation block and the footer were built from outlined boxes: hairline
reaction pills, a bordered sign-in card, and a second bordered card below it repeating the same
sign-in ask. The recorded taste file rejects outline-first hierarchy.

**Chosen solution.** Reactions and the save control became one filled chip family. A set reaction
reads as a filled accent chip rather than a heavier border. The sign-in panel lost its outline. The
duplicate card under Comments became a quiet line, since the panel making that ask is a few hundred
pixels above it. Brand marks were added to the provider buttons through a build-time icon
compiler, so only the marks used are shipped.

**Trade-offs.** Three build-time dev dependencies, flagged when added. Lucide carries no Google
mark, which is why simple-icons is among them.

**Verification.** Rendered signed-out in both themes. Two real WCAG 2.2 target-size failures were
found and fixed in the same pass: the footer brand link and "All writing" measured 22.75px tall.

---

## DDR-0010: the sign-in character, and the shell bug it exposed

**Date** 2026-12-09.

**Problem.** The sign-in form rendered flush against the viewport edge at `x=0`.

**Chosen solution.** The cause was not styling. `.shell` places children with `.shell > *`, but
Astro wraps every island in `<astro-island>`, which is `display: contents`. The selector matched a
box-less element, so the island's real child was auto-placed into column 1, the gutter track.
Fixed with `.shell > astro-island > *`, which covers any island placed directly in a shell.

A character was added above the form: it follows the caret while a reader types their name or
address, and raises its hands over its eyes for a password. It is drawn in the band's two colours
and the artwork's flat geometric vocabulary, because this site has no illustration language and a
cartoon would have been the only drawing of its kind on it. It is `aria-hidden`: the one thing it
reacts to that carries meaning, a field being masked, is already stated by the field.

**Trade-offs.** Decoration on a utility page. Reduced motion drops the travel but keeps the state,
since the eyes being covered is the whole point of it.

**Verification.** Measured in both themes rather than asserted: pupils travel `-4.58px` to
`2.08px` across typing, hands `0` to `24px -80px` on password focus. The form box moved from
`x=0 width=294` to `x=467 width=401`. Confirm-password was added with the match checked before
`signUp.email` is called, so a mismatch creates no account.
