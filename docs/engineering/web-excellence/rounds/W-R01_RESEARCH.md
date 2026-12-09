# W-R01 — Mobbin design intelligence

**Classification: CONDITIONAL PASS.** The research ran, it is real, and it is recorded. The
numerical target was not reached, and the shortfall is concentrated in the four editorial
categories this site depends on most. That is a conditional pass rather than a pass, and the
reason is written below rather than smoothed over.

Date 2026-12-09. Branch `w01/web-excellence-research`, cut from `main` at `bd82d24`.

## 1. Classification

CONDITIONAL PASS. 190 of a 290 target, all visually inspected.

## 2. Acceptance criteria and measured outcomes

| Criterion                                           | Outcome                                                                                            |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Mobbin authenticated and reachable                  | Met. The blocker recorded in `STATUS.md` was cleared: the research tools were present and answered |
| Every accepted reference visually inspected         | Met. 190 of 190. Captures that painted nothing are excluded and listed separately                  |
| Twelve annotation fields per reference              | Met                                                                                                |
| Collection created and populated                    | Met. `DAWIT.DEV — Web Excellence`, 49 items                                                        |
| 290 references                                      | **Not met.** 190                                                                                   |
| Inventory written as research happened, not batched | Met. Appended per search to an append-only store                                                   |
| No invented reference, identifier or URL            | Met. Every record carries a Mobbin id that resolves                                                |

## 3. References inspected

**190 unique, all inspected.** 134 distinct sites and applications. 2 duplicate records dropped
on identifier. 8 captures excluded for painting nothing.

| Category                        |  Target | Inspected | Status                 |
| ------------------------------- | ------: | --------: | ---------------------- |
| Homepage and hero composition   |      30 |        10 | **thin, gap recorded** |
| Headers and navigation          |      25 |        30 | met                    |
| Blog and editorial layouts      |      30 |         7 | **thin, gap recorded** |
| Article reading experience      |      30 |         6 | **thin, gap recorded** |
| Typography and visual hierarchy |      25 |         4 | **thin, gap recorded** |
| Colour systems and dark mode    |      20 |        27 | met                    |
| Modals, sheets and overlays     |      20 |        15 | short                  |
| Search and command palettes     |      20 |        15 | short                  |
| Mobile web and responsiveness   |      30 |        25 | short                  |
| Motion and interaction          |      25 |        23 | short                  |
| Portfolio and project showcases |      20 |         9 | short                  |
| Footers                         |      15 |        19 | met                    |
| **Total**                       | **290** |   **190** |                        |

Verdicts: 51 adopt, 86 adapt, 21 experiment, 32 reject.

Rejections were recorded with reasons rather than discarded, because knowing which compositions
the work must not drift back into is worth as much as knowing which to use.

### Why the four thin categories are thin

Two causes, and they are different.

The first is the catalogue, and it is the gap `RESEARCH_INVENTORY.md` predicted before any search
ran. Mobbin's web index is weighted toward product interfaces, marketing sites and website
builders. Across two editorial queries, thirteen of twenty-four results were application chrome:
document editors, knowledge bases and content administration screens. A query for a long-form
reading page returned Superhuman Docs, Slite, Grammarly, Microsoft Loop, Intercom and
Productboard. Those are recorded as rejections with that reason, and they were not relabelled as
editorial references to make a number.

The second is this round's own shape, and it is not Mobbin's fault. The editorial and identity
track was run in the main session at high annotation depth and lower volume, while the navigation,
component, colour, motion and mobile tracks were run as parallel workstreams at higher volume.
The depth bought the creative direction; the volume bought the component evidence. Had the
editorial tracks been run the same way the totals would be closer, and the annotations shallower.

## 4. Decisions made

Three creative directions were derived from the research, recorded as DDR-0004, DDR-0005 and
DDR-0006 in `DESIGN_DECISIONS.md`. Two operational findings are recorded in
`references/mobbin/METHOD.md`:

- `search_screens` deep mode returns genuinely editorial results where standard mode returns
  keyword-matched application chrome. Measured on comparable queries: seven of twelve against two
  of twelve.
- Blank captures are not references. Where a live hero is video or lazy-loaded, the capture can
  paint nothing, and three of the first fourteen section results were empty frames.

## 5. Files changed

- `docs/engineering/web-excellence/references/mobbin/inventory.jsonl` (editorial and identity)
- `docs/engineering/web-excellence/references/mobbin/inventory-A.jsonl` (navigation and components)
- `docs/engineering/web-excellence/references/mobbin/inventory-B.jsonl` (colour, motion, mobile, footers)
- `docs/engineering/web-excellence/references/mobbin/not-inspected.jsonl` and the per-workstream equivalents
- `docs/engineering/web-excellence/references/mobbin/METHOD.md`
- `docs/engineering/web-excellence/RESEARCH_INVENTORY.md`, `STATUS.md`, this file

## 6. Commits created

`538ece9` carried the programme tree onto the creative branch. `524a027` recorded the inventory.
Later commits are listed in the W-R02 record.

## 7. Tests executed

None. This round produced research, not code. The prototypes built in W-R02 carry their own
verification, recorded there.

## 8. Tests passed, failed and skipped

Not applicable.

## 9. Actual visual verification

Every one of the 190 accepted references was looked at as a rendered image before being annotated.
No reference was accepted from metadata. The eight excluded captures were looked at too, which is
how they were identified as empty.

What was **not** verified: none of these patterns was checked on the live site it came from. Every
judgement is from the Mobbin capture plus what the pattern implies. The accessibility and
implementation fields are reasoned estimates, not measurements, and a static capture cannot show
focus management, hover behaviour, scroll models, easing or duration. Each record states this where
it applies.

## 10. Performance and accessibility evidence

None for this round. Contrast claims made against any adopted pattern are measured in W-R02
against the rendered prototype, not asserted here.

## 11. Remaining defects

None in the research itself. The inventory is uneven by category, which is item 3.

## 12. Unverified claims

- Every pattern's runtime behaviour, as above.
- Mobbin's catalogue coverage is characterised from the queries actually run, not from an
  exhaustive survey of the index.

## 13. Blockers

None remaining for this round. The Mobbin authentication blocker that opened it is cleared.

Mobbin returned a usage notice from the second call onward, stating that usage is high, that it is
unlimited during the beta, and that credits may be needed once limits take effect. It is not an
error and nothing was refused. It is reproduced verbatim in the session report.

## 14. Next-round prerequisites

W-R02 needed the adopt and adapt records, which it has. If the editorial categories are to be
filled, the next pass should run those tracks the way the component tracks were run, and should
supplement from the secondary sources the brief permits, each labelled as secondary. No secondary
source has been used yet.

## 15. Updated programme documentation

`RESEARCH_INVENTORY.md`, `STATUS.md`, `DESIGN_DECISIONS.md` and `METHOD.md`.
