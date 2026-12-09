# Research method notes

Operational findings about the Mobbin MCP tools, recorded as they were observed so later rounds
do not repeat the same mistakes.

## `search_screens` mode matters, measurably

`mode: "deep"` and `mode: "standard"` were both run against editorial queries on 2026-12-09.

| Query                                                     | Mode     | Genuinely editorial results |
| --------------------------------------------------------- | -------- | --------------------------- |
| "blog index page for a technology publication"            | deep     | 7 of 12                     |
| "long-form article reading page with a table of contents" | standard | 2 of 12                     |

`standard` matched the words and returned document editors and knowledge bases: Superhuman Docs,
Slite, Grammarly, Microsoft Loop, Intercom, Productboard. `deep` interpreted the intent and
returned The New York Times, Quartz, Substack and Codecademy's publication. Use `deep` for anything
where register matters, and accept the AI-credit cost.

## Blank captures are not references

Three of fourteen section captures in the first search returned an empty frame, because the live
hero is video or lazy-loaded and the capture ran before it painted. These are listed in
`not-inspected.jsonl` with the reason and are excluded from every count. Metadata alone is not
visual research.

## The coverage gap is real, and it is the one the inventory predicted

Mobbin's web index is weighted toward product interfaces, marketing sites and website builders.
For the two categories this site depends on most, long-form technical publications and editorial
reading layouts, the catalogue is thin: across two editorial queries, thirteen of twenty-four
results were application chrome rather than publishing design.

This is recorded as a gap rather than filled by relabelling product screens as editorial
references.
