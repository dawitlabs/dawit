# Research inventory

Every accepted reference, one row in the per-category tables below, plus a numbered annotation
holding the twelve required fields. The inventory is the programme's memory: it is written as
research happens, so a context compaction cannot lose a discovery.

**Accepted references so far: 0.** R01 has not begun. The reason is the gate below.

## Mobbin connectivity gate, 2026-12-09

| Check                                             | Result                                                                                                                                  |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Mobbin MCP server present                         | Yes, `plugin:mobbin:mobbin`                                                                                                             |
| Authenticated                                     | **No**                                                                                                                                  |
| Tools exposed                                     | `authenticate`, `complete_authentication` only                                                                                          |
| Tools expected after authentication               | `search_screens`, `search_flows`, `search_sections`, per the installed Mobbin skills at `~/.claude/plugins/marketplaces/mobbin/skills/` |
| Screens, sections, flows or collections reachable | No. Nothing to inspect while unauthenticated                                                                                            |
| Saved collections inspected                       | None. Not reachable                                                                                                                     |
| Collection creation for dawit.dev                 | Unknown. No tool schema is visible until authentication succeeds                                                                        |

`authenticate` returned an OAuth authorisation URL requiring Dawit to complete the flow in a
browser. Until he does, R01 cannot start.

**Per the brief's section 4 this is reported as a blocker. No invented reference, pattern or
direction stands in for the research, and nothing in this file is written from memory.**

### Coverage expectations to test in the gate, not yet facts

Recorded here so the first real search either confirms or refutes them, rather than letting an
assumption become a finding:

- The Mobbin skills describe `platform` as `ios` or `web` only, with no Android, and describe
  `search_sections` as covering **marketing-site** sections (hero, pricing, feature grid, footer).
- If that holds, two categories in the brief's matrix, "blog and editorial layouts" (30) and
  "article reading experience" (30), target the kind of long-form technical publication that a
  product-UI and marketing-site index is least likely to hold in depth. The peer group for
  `dawit.dev` is closer to an engineering magazine than to an app.
- Should the gap be real, it is recorded as a gap and filled from the secondary sources the brief's
  section 6 permits, each labelled as secondary. The count is not padded with product screens
  relabelled as editorial references.

## Annotation schema

Each accepted reference gets one entry, numbered `MOB-nnn` for Mobbin or `SEC-nnn` for secondary:

| Field                        | Note                                                                      |
| ---------------------------- | ------------------------------------------------------------------------- |
| Source name                  | The app, site or publication                                              |
| Canonical URL                | Mobbin's own URL, or the secondary source's                               |
| Screen or section identifier | As the tool returns it                                                    |
| Category                     | One of the twelve in the brief's matrix                                   |
| Visual evidence              | What was actually looked at, and how. A link, never a redistributed image |
| Pattern                      | The design pattern, named                                                 |
| Why it works                 | The principle, not a description of the picture                           |
| Application to dawit.dev     | Concrete, naming the route or component                                   |
| Limitations                  | Where it would not transfer                                               |
| Accessibility implications   | Including anything a static capture cannot show                           |
| Mobile implications          | Researched separately from desktop, never inferred                        |
| Implementation implications  | Cost in markup, CSS, JavaScript and author effort                         |

Animation quality, runtime behaviour, responsiveness and accessibility are marked **unverified** on
every entry whose evidence is a static capture.

## Counts against the matrix

Updated as research lands. Targets are from the brief; they are targets, not quotas.

| Category                        |  Target | Accepted | Inspected | Gap recorded |
| ------------------------------- | ------: | -------: | --------: | ------------ |
| Homepage and hero composition   |      30 |        0 |         0 |              |
| Headers and navigation          |      25 |        0 |         0 |              |
| Blog and editorial layouts      |      30 |        0 |         0 |              |
| Article reading experience      |      30 |        0 |         0 |              |
| Typography and visual hierarchy |      25 |        0 |         0 |              |
| Colour systems and dark mode    |      20 |        0 |         0 |              |
| Modals, sheets and overlays     |      20 |        0 |         0 |              |
| Search and command palettes     |      20 |        0 |         0 |              |
| Mobile web and responsiveness   |      30 |        0 |         0 |              |
| Motion and interaction          |      25 |        0 |         0 |              |
| Portfolio and project showcases |      20 |        0 |         0 |              |
| Footers                         |      15 |        0 |         0 |              |
| **Total**                       | **290** |    **0** |     **0** |              |
