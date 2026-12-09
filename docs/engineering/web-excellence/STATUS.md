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
- [x] Vercel preview built and probed: `/studio/round-02c/` and `/motion/` both 404, `/api/health`
      200 with `database: ok`, CSP headers present. Previews sit behind Vercel Authentication, so
      `vercel curl` is required
- [x] CI's first execution ever, and the two defects it exposed, fixed in `1d92104` and `1c73050`
- [x] GitHub's dependency review dropped, Dawit's decision. It returned Forbidden because this
      repository's dependency graph is off, and `pnpm audit --prod --audit-level high` is the
      substantive gate. Reasoning and how to restore it: `docs/runbooks/ci-and-branch-protection.md`
- [ ] **CI fully green.** Static gates and the database job pass; the browser suite is the last
      unknown, and it has never run on a GitHub runner
- [ ] Remaining preview checks by hand: an article reading with JavaScript off, no CSP error in the
      console, a stored theme applied before first paint. The signed-in path **cannot** be checked
      on a preview: that environment has no auth variables, so every auth route answers 503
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
2. **Then, on R01:** run the connectivity gate properly, recording the real tool list, platforms and
   whether collections can be created; test the coverage expectations written in
   `RESEARCH_INVENTORY.md` against actual searches before trusting them.
3. **Then:** research category by category, writing each accepted reference into
   `RESEARCH_INVENTORY.md` as it is inspected, never in a batch at the end, so a compaction cannot
   lose it.
4. **In parallel:** finish the production-activation checklist in its documented order, migration
   before deployment. It needs Dawit present for the migration and the merge.

## Known risks carried forward

| Risk                                                 | Note                                                                                                                                                                                                      |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Preview and production share one Neon database       | Previews cannot write only because the preview environment has no auth variables. Recorded in `docs/gotchas.md`. Dawit's decision 2026-12-09: leave it, do not touch the integration before the migration |
| The dependency graph is off, so no Dependabot alerts | A future advisory like today's tar ones is caught only when CI next runs                                                                                                                                  |

## Not started

R02 to R17. R02 is gated on R01's research and then on Dawit's explicit visual approval of one of
three directions. No production component is touched before that approval.
