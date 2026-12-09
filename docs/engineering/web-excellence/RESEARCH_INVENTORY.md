# Research inventory

Every accepted reference is one JSON record in `references/mobbin/`, carrying the twelve required
fields. The store is append-only and was written as each search landed, never batched at the end,
so a context compaction could not lose a discovery.

**Accepted references: 190, all 190 visually inspected.** Target was 290. The shortfall is real
and its causes are recorded below rather than smoothed over.

To read the inventory, open `prototypes/w-r02/dist/explorer.html` in a browser: it is filterable
by category and verdict and links every record to its canonical Mobbin page.

## Mobbin connectivity gate, 2026-12-09

The blocker recorded here before the round began is **cleared**. Authentication had completed, and
the research tools were present and answered.

| Check                              | Result                                                                                                                                                 |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mobbin MCP server present          | Yes, `plugin:mobbin:mobbin`                                                                                                                            |
| Authenticated                      | **Yes**                                                                                                                                                |
| Tools exposed                      | `search_screens`, `search_sections`, `search_flows`, `create_collection`, `save_content`, `list_collections`, `get_collection_contents`, `add_comment` |
| Platforms                          | `web` and `ios`. No Android, as expected                                                                                                               |
| Screens, sections, flows reachable | Yes, all three                                                                                                                                         |
| Collection creation                | Yes. `DAWIT.DEV — Web Excellence` created and populated with 49 items                                                                                  |
| Usage limits encountered           | No refusal. A usage notice appeared from the second call onward, reproduced in the W-R01 record                                                        |

### The coverage expectations, tested rather than assumed

Both expectations written here before the round were **confirmed by the searches actually run**.

- `search_sections` does cover marketing-site sections, and `platform` is `web` or `ios` only.
- Mobbin's catalogue is thin for long-form technical publication and editorial reading layouts.
  Across two editorial queries, thirteen of twenty-four results were application chrome: document
  editors, knowledge bases and content administration screens. Those are recorded as rejections
  with that reason and were **not** relabelled as editorial references to inflate a count.

Two further findings, recorded in `references/mobbin/METHOD.md`:

- `search_screens` deep mode measurably outperforms standard mode on register-sensitive queries,
  seven of twelve genuinely editorial results against two of twelve.
- Mobbin's `web` corpus is captured at desktop viewport, so **mobile web chrome is effectively
  absent**. The twenty-five mobile records are iOS application screens, each flagged as indirect
  evidence. Nothing in this inventory is evidence about mobile browser chrome, viewport units or
  Safari safe areas; that has to come from device testing.
- No secondary source has been used yet. The brief permits them where Mobbin cannot cover a
  category, and the four thin categories are where they should go next.

## Annotation schema

Each record is numbered `MOB-nnn`, `A-nnn` or `B-nnn` by workstream, and carries:

| Field          | Note                                                                    |
| -------------- | ----------------------------------------------------------------------- |
| `site`         | The app, site or publication                                            |
| `url`          | Mobbin's own canonical URL                                              |
| `id`           | The screen, section or flow identifier as the tool returned it          |
| `cat`, `track` | One of the twelve categories, and the brief's research track            |
| `inspected`    | True only where the image was actually looked at                        |
| `pattern`      | The design pattern, named                                               |
| `why`          | The principle, not a description of the picture                         |
| `apply`        | Concrete application, naming a route or component                       |
| `limits`       | Where it would not transfer                                             |
| `a11y`         | Accessibility implications, including what a static capture cannot show |
| `mobile`       | Researched separately from desktop, never inferred                      |
| `impl`         | Cost in markup, CSS, JavaScript and author effort                       |
| `verdict`      | adopt, adapt, experiment or reject                                      |

Animation quality, runtime behaviour, responsiveness and focus management are **unverified** on
every record, because the evidence is a static capture. No pattern was checked on its live site.

## Counts against the matrix

| Category                        |  Target | Inspected | Status                  |
| ------------------------------- | ------: | --------: | ----------------------- |
| Homepage and hero composition   |      30 |        10 | **thin — gap recorded** |
| Headers and navigation          |      25 |        30 | met                     |
| Blog and editorial layouts      |      30 |         7 | **thin — gap recorded** |
| Article reading experience      |      30 |         6 | **thin — gap recorded** |
| Typography and visual hierarchy |      25 |         4 | **thin — gap recorded** |
| Colour systems and dark mode    |      20 |        27 | met                     |
| Modals, sheets and overlays     |      20 |        15 | short                   |
| Search and command palettes     |      20 |        15 | short                   |
| Mobile web and responsiveness   |      30 |        25 | short                   |
| Motion and interaction          |      25 |        23 | short                   |
| Portfolio and project showcases |      20 |         9 | short                   |
| Footers                         |      15 |        19 | met                     |
| **Total**                       | **290** |   **190** |                         |

Verdicts: **51 adopt, 86 adapt, 21 experiment, 32 reject**, across 148 distinct sites.
2 duplicate records were dropped on identifier. 8 captures painted nothing and are excluded, listed in
`references/mobbin/not-inspected.jsonl` with the reason for each.

Rejections carry their reasons on purpose: knowing which compositions the work must not drift back
into is worth as much as knowing which to use.
