# Web Excellence Programme

Award-calibre creative direction, editorial experience and engineering craftsmanship for
`dawit.dev`. Brief received 2026-12-09, kept verbatim at `BRIEF.md`. Mobbin is the primary
UI/UX research source; APEX is the quality and certification framework and imposes no aesthetics.

## This tree is not `docs/ROADMAP.md`

Two programmes run in this repository and both number their rounds from R00. They are different
work and must not be confused.

|           | `docs/ROADMAP.md`                                          | this tree                                                 |
| --------- | ---------------------------------------------------------- | --------------------------------------------------------- |
| Subject   | The site as a system: hardening, article engine, discovery | Creative direction, editorial experience, award readiness |
| Rounds    | R00 to R03, R00 and R01 complete                           | R00 to R17, defined below                                 |
| Authority | The repository's own specs                                 | Mobbin references and documented design decisions         |

When a round number appears without a path, it means `docs/ROADMAP.md`. Rounds in this tree are
always written with this tree's path or as "W" in conversation.

`docs/design/apex/` holds the superseded December 2026 design round (the "B refined" direction now
in production). It stays as history and evidence. It is not edited by this programme.

## Rounds

| Round | Purpose                                                                                   | Status                                            |
| ----- | ----------------------------------------------------------------------------------------- | ------------------------------------------------- |
| R00   | Foundation and repository audit. Reuse and verify existing audit work                     | Verified 2026-12-09, `rounds/R00_VERIFICATION.md` |
| R01   | Mobbin design intelligence: research, curation, comparative analysis, pattern extraction  | BLOCKED on Mobbin authentication                  |
| R02   | Creative direction and visual identity: three original concepts, explicit visual approval | Not started. Gated by R01                         |
| R03   | Universal design system                                                                   | Not started                                       |
| R04   | Navigation and website architecture                                                       | Not started                                       |
| R05   | Homepage excellence                                                                       | Not started                                       |
| R06   | Editorial and reading excellence                                                          | Not started                                       |
| R07   | Portfolio and professional identity                                                       | Not started                                       |
| R08   | Interactive engineering experiences                                                       | Not started                                       |
| R09   | Mobile and responsive excellence                                                          | Not started                                       |
| R10   | Motion and interaction excellence                                                         | Not started                                       |
| R11   | Publishing and content infrastructure                                                     | Not started                                       |
| R12   | Performance and systems excellence                                                        | Not started                                       |
| R13   | Accessibility and inclusive design                                                        | Not started                                       |
| R14   | Creative signature and originality                                                        | Not started                                       |
| R15   | Cross-browser and device certification                                                    | Not started                                       |
| R16   | Independent award-readiness evaluation                                                    | Not started                                       |
| R17   | Production and award submission readiness                                                 | Not started                                       |

## Decided at the opening gate, 2026-12-09

Three questions were put to Dawit before any research or implementation. His answers:

1. **Full research-first redo.** The live site is the functional baseline only. The "B refined"
   direction he approved by sight on 2026-12-07 is not the identity this programme must keep.
   Three new research-backed directions go to an approval gate.
2. **This docs tree**, as the brief's section 13 specifies, separate from `docs/design/apex/`.
3. **Ship R01 hardening first**, so creative work starts from a clean `main` with CI green,
   migration 0003 applied and the Content Security Policy live.

Records: `DESIGN_DECISIONS.md`, DDR-0001 to DDR-0003.

## Quality targets

Field targets (LCP p75 <= 1.5 s, INP p75 <= 150 ms, CLS p75 <= 0.05) cannot be claimed today: the
site has no real-user measurement. Field vitals are built and switched off, pending Dawit's approval
of the privacy wording in `docs/runbooks/observability.md`. Until they run, every performance number
in this tree is laboratory data and is labelled as such.

Lab and process targets: WCAG 2.2 AA, 100% of critical journey tests passing, zero known critical
defects, zero unintentional horizontal overflow, zero broken internal links, zero unsupported
accessibility claims, zero fabricated verification evidence.

## Layout

```text
docs/engineering/web-excellence/
├── PROGRAMME.md             this file
├── BRIEF.md                 the brief, verbatim
├── STATUS.md                active round, blockers, exact next steps
├── RULES.md                 evidence rules, round closure protocol
├── RESEARCH_INVENTORY.md    every accepted reference, one row each
├── DESIGN_DECISIONS.md      design decision records
├── VERIFICATION_MATRIX.md   routes x viewports x themes x variations, and what was actually looked at
└── rounds/                  one record per closed round
```

`references/mobbin/`, `references/secondary/`, `concepts/`, `screenshots/`, `benchmarks/` and
`certification/` are created when they first hold something. Git stores no empty directory, and a
directory of placeholders is not programme state.
