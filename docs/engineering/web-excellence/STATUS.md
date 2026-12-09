# Status

Last updated 2026-12-09. Rewritten whenever a round closes or a blocker changes.

## Active round

**W-R02, creative direction. REJECTED. Reopened at the reference gate.**

Three directions were built as working prototypes and all three were rejected on sight:
"i saw 3 you created all look shit". Both layers were called wrong, look and structure, with an
instruction to start over.

No further design work happens until Dawit has approved a set of reference sites **and** a page
composition, in writing. That gate is now the active task.

## Completed

| Round                                | Outcome                                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| R00, foundation and repository audit | CONDITIONAL PASS, 2026-12-09, `rounds/R00_VERIFICATION.md`                                                    |
| W-R01, Mobbin design intelligence    | CONDITIONAL PASS, 2026-12-09, `rounds/W-R01_RESEARCH.md`. 190 references, all inspected, against a 290 target |
| W-R02, creative direction            | **FAIL.** Three directions built and rejected                                                                 |

## Why W-R02 failed

The root cause is recorded so the next attempt does not repeat it.

1. **`~/.claude/memory/user_design_taste.md` was not read before building.** That file states
   plainly that Dawit is not a monochrome person and hates monochrome, dislikes hard black and
   near-black borders, wants hierarchy from surface fills rather than outlines, dislikes
   zero-padding cards and hairline grids, and had already rejected warm clay. Direction 1 was
   near-monochrome and built almost entirely from hairlines and outline chips. Direction 2 was warm
   paper. Four documented rejections were stacked before a single pixel was judged.
2. **The reference gate was skipped.** The execution order forbade asking before presenting visual
   evidence, and that was read as licence to build three finished directions first. Visual evidence
   means references he can react to. A shortlist of real sites costs minutes; three prototypes cost
   hours and were rejected in one line.
3. That same file also says, from an earlier identical failure: never pick colours or style from
   abstract choices, show him real sites or screenshots first, let him pick, then build from that
   reference's principles with our own values.

This is the fourth design rejection on this repository and the cause was the same each time.

## Blockers

### 1. No approved creative direction. Blocks all W-R03 work.

A reference shortlist of sixteen real sites has been captured live and sits at
`~/.claude/designs/_shortlist-dawit-dev/index.html`, outside the repository because the programme
rules forbid redistributing reference imagery. Eleven were captured today against the taste file's
stated preferences; five were already in Dawit's curated folder.

Needed from Dawit, in writing, before anything is built:

- which reference numbers are right, and which are wrong
- agreement on a page composition, section by section

### 2. Shipping R01 hardening is unfinished

Unchanged. See `rounds/` and `docs/runbooks/production-activation.md`. Pull request
`dawitlabs/dawit#1` is open and migration 0003 has not been run.

## What survived W-R02

The research is independent of the rejected directions and is kept:

- 190 inspected references with twelve annotation fields each, in `references/mobbin/`
- the Mobbin collection, 49 adopt-verdict items
- a browsable research explorer, generated from the inventory

The three rejected prototypes stay out of the repository.
