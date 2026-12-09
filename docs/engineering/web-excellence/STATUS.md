# Status

Last updated 2026-12-09. Rewritten whenever a round closes or a blocker changes.

## Active round

**R01, Mobbin design intelligence. BLOCKED before it begins.**

## Completed

| Round                                | Outcome                                                    |
| ------------------------------------ | ---------------------------------------------------------- |
| R00, foundation and repository audit | CONDITIONAL PASS, 2026-12-09, `rounds/R00_VERIFICATION.md` |

The opening gate's three decisions are recorded as DDR-0001 to DDR-0003 in `DESIGN_DECISIONS.md`:
full research-first redo, this documentation tree, and ship the R01 hardening branch before any
creative work.

## Blockers

### 1. Mobbin is not authenticated. This blocks R01 entirely.

`plugin:mobbin:mobbin` exposes only `authenticate` and `complete_authentication`, which is what an
unauthenticated server looks like. `authenticate` returns an OAuth URL that Dawit must open in a
browser; the research tools appear by themselves once he does. If the redirect page errors, the full
address-bar URL goes to `complete_authentication`.

Nothing substitutes for this. Per the brief's section 4, inventing references or a direction instead
is prohibited, and no part of R01 can run without the catalogue.

### 2. Shipping R01 hardening is unfinished

Decided at the gate (DDR-0003). Progress against `docs/runbooks/production-activation.md`:

- [x] Branch pushed, pull request opened: `dawitlabs/dawit#1`
- [x] Read-only production checks: 0 authorless comments, 0 email-and-password accounts, 3
      migrations applied
- [x] Vercel preview built
- [x] CI's first execution ever, and the two defects it exposed, fixed in `1d92104` and `1c73050`
- [ ] **CI fully green.** The `Dependency security` job's second step, `dependency-review-action`,
      gets Forbidden from GitHub's dependency-graph API; `repos/dawitlabs/dawit/dependency-graph/*`
      returns 404, so the dependency graph is off for this repository. Needs a decision: enable it
      in repository settings, or drop the step and rely on `pnpm audit`, which already gates high
      advisories in production dependencies
- [ ] Manual checks on the preview: no-JS reading, `/studio/` and `/motion/` returning 404, no CSP
      error in the console, theme applied before first paint, `/api/health`
- [ ] Neon restore point branch `pre-0003-2026-12-09`
- [ ] Apply migration 0003 to production, then verify the constraint exists
- [ ] Merge, which deploys, then verify production health and a signed-in round trip

### 3. Field measurement does not exist

No real-user data, so the brief's field targets (LCP p75 <= 1.5 s, INP p75 <= 150 ms, CLS p75
<= 0.05) cannot be claimed at any point in this programme until vitals are switched on. That needs
Dawit to approve the privacy wording in `docs/runbooks/observability.md` and set
`PUBLIC_WEB_VITALS=on`.

### 4. Content is the real constraint on an award claim

Three articles, 560 to 704 words, all dated 5 December 2026. No design can compensate. This is
Dawit's, and it is named here because the brief targets "the world's finest digital publications".

## Exact next steps

1. **Dawit:** open the Mobbin OAuth URL. Everything in R01 waits on it.
2. **Dawit:** choose between enabling the dependency graph and dropping the dependency-review step,
   so CI can go green.
3. **Then, on R01:** run the connectivity gate properly, recording the real tool list, platforms and
   whether collections can be created; test the coverage expectations written in
   `RESEARCH_INVENTORY.md` against actual searches before trusting them.
4. **Then:** research category by category, writing each accepted reference into
   `RESEARCH_INVENTORY.md` as it is inspected, never in a batch at the end, so a compaction cannot
   lose it.
5. **In parallel, once Dawit answers on CI:** finish the production-activation checklist in its
   documented order, migration before deployment.

## Not started

R02 to R17. R02 is gated on R01's research and then on Dawit's explicit visual approval of one of
three directions. No production component is touched before that approval.
