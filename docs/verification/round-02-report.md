# Round 02 — design system and visual architecture

2026-12-04. Branch `engineering/round-02-design-system`, 5 commits on top of `c2a6f9a`.
Nothing was pushed, merged or deployed.

## Executive summary

The site's visual direction was already good and is unchanged. What it did not have was a system:
colour was eight alpha tints whose contrast could not be read from the token, there was no dark
theme under a dark OS preference, no skip link, no navigation landmark, no reduced-motion handling,
and the only control on the page came from a plugin and looked like it.

This round made the existing design into something that can be checked. Every colour role is now an
opaque value per theme, the dark theme exists and is engineered rather than inverted, and eighteen
browser tests assert contrast, landmarks, overflow and axe on every route in both themes. Three
defects found by measurement were fixed. The light theme renders the same pixels it did before,
which was the constraint the whole round worked under.

Cost: 480 bytes of gzipped CSS and 115 bytes of JavaScript.

## What was open coming in

From `docs/verification/round-01-report.md`'s handover and the Round 00 audits:

| Item                        | Source                  | Outcome                         |
| --------------------------- | ----------------------- | ------------------------------- |
| F-07, no dark theme         | visual audit P2         | **closed**                      |
| F-10, no `nav` landmark     | accessibility audit P3  | **closed**                      |
| F-11, no skip link          | accessibility audit P3  | **closed**                      |
| No `prefers-reduced-motion` | visual audit P3         | **closed**                      |
| Code set smaller than prose | visual audit, secondary | **closed**, 12.48px to 15px     |
| F-02, `og:image`            | round 01 handover       | open, deferred                  |
| Self-hosted fonts           | capability registry     | open, Round 03 by its own ADR   |
| Contrast headroom of 5%     | round 01 risk register  | still 5%, now guarded by a test |

## Found this round, by measurement

Four defects that no previous round had recorded. All were found by reading the rendered page, not
by reading the source.

| ID   | Area       | Finding                                                                                                                                                      | Status |
| ---- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| D-01 | Alignment  | The footer container was 760px against 640px everywhere else, putting its text 60px left of the column on every route                                        | fixed  |
| D-02 | Components | The copy button was Newsreader 12.8px on pure `Canvas` white with a 4px radius: the only serif control, the only pure white, and the only radius on the site | fixed  |
| D-03 | Geometry   | The post list drew a border under its last item, 28px above the footer's own rule, so the index ended in two parallel hairlines                              | fixed  |
| D-04 | Responsive | At 390px the copy button floated over the first line of code, covering the command it offered to copy                                                        | fixed  |

D-04 was only visible in a mobile screenshot. It does not reproduce at 1440px, where the sample
command is shorter than the panel.

## Design identity

Unchanged, and that was the instruction. The page is still a 640px column of Newsreader on milky
paper, centred, with Inter for labels and no interface around the text.

What is different is that the identity is now written down with measurements behind it
(`docs/design/design-system.md`) and that it extends to a second theme. The dark theme is the only
visual addition a reader can see, and it was chosen by sight from three candidates rendered on the
real article page at full length: neutral, warm and cool. Neutral won, which keeps the publication
at zero chroma in both themes rather than neutral in one and cast in the other.

## Design system architecture

| Layer      | What is in it                                                           |
| ---------- | ----------------------------------------------------------------------- |
| Colour     | 8 roles, opaque, one set per theme, zero chroma                         |
| Typography | 9 roles, each a size with its own line height and tracking; 2 web faces |
| Spacing    | Tailwind's default step. No bespoke scale                               |
| Geometry   | 1 radius (2px, controls only), 1px hairlines, no shadow, no elevation   |
| Layout     | 1 container, 640px, on every route                                      |
| Motion     | 2 tokens, 1 transition, 1 reduced-motion block                          |
| Components | 1 reusable component, 1 skip link, 1 adopted third-party control        |

There is no primitive ramp under the colour roles, no accent or status colours, no icon set, no
elevation scale and no component library. Each omission is listed with its reason in
`docs/design/design-system.md`, because a token nothing consumes is a liability.

### Colour, measured in both themes

Composited through a canvas, because Chrome returns a computed colour in the space it was authored
in and parsing an `oklch()` string as RGB reports near-black for everything.

| Pair                     | Light | Dark  | Needs  |
| ------------------------ | ----- | ----- | ------ |
| body and headings        | 17.65 | 14.61 | 4.5/3  |
| lede and summaries       | 6.71  | 7.02  | 4.5    |
| metadata, labels, footer | 4.74  | 4.83  | 4.5    |
| code on its surface      | 15.17 | 12.81 | 4.5    |
| focus ring on the page   | 17.65 | 14.61 | 3      |
| text on selection        | 12.43 | 8.54  | 4.5    |
| hairline on the page     | 1.31  | 1.58  | exempt |

Every light figure matches the Round 00 measurement of the alpha tints exactly, which is the
evidence that the opaque rewrite changed no pixels.

## Component inventory

| Component          | Outcome                                                                    |
| ------------------ | -------------------------------------------------------------------------- |
| `PostList`         | retained. One class changed so the list stops short of the footer's rule   |
| Article header     | retained, unchanged                                                        |
| Prose (`.reading`) | improved: code role raised to 15px, surface token renamed from `rule-soft` |
| Code block + copy  | improved: restyled into the system, actions row lifted out of the overlay  |
| Skip link          | **new**                                                                    |
| Site `nav`         | **new**, in the footer                                                     |
| `<main>`           | **moved** from four route files into the layout, so there is one owner     |

No component was deleted and none was built speculatively.

## Dependency changes

**None.** Nothing added, removed or upgraded.

`axe-core@4.14.1` was already in `node_modules` as a transitive dependency of
`@storybook/addon-a11y`, so the accessibility gate uses it without a new entry in `package.json`.
That is worth knowing: if Storybook is ever removed, `src/routes/design-system.e2e.ts` loses its
axe scan and `axe-core` has to be declared directly.

## Performance

Measured by building `c2a6f9a` in a worktree and comparing to `HEAD`, same machine, same command.

| Asset                | Before    | After     | Delta             |
| -------------------- | --------- | --------- | ----------------- |
| Stylesheet, raw      | 16,686    | 18,605    | +1,919 (+11.5%)   |
| **Stylesheet, gzip** | **4,446** | **4,926** | **+480 (+10.8%)** |
| `posts.css`, gzip    | 492       | 492       | 0                 |
| Client JavaScript    | 135,880   | 135,995   | +115 (+0.08%)     |
| Prerendered index    | 9,127     | 9,478     | +351 (+3.8%)      |

480 gzipped bytes buys the dark theme, the skip link, the code toolbar, the reduced-motion block,
forced-colours handling, and the focus and selection roles. The JavaScript delta is the layout's
new markup. The HTML delta is the skip link, `main` and `nav` on every page.

**Not measured:** LCP, CLS and Lighthouse were not re-run. Round 01 left them stale and this round
did not fix that. Nothing here claims a field-performance number. Layout stability is unchanged by
inspection, since no element gained or lost a reserved dimension, but CLS was not re-measured.

## Visual verification

| What               | Covered                                                              |
| ------------------ | -------------------------------------------------------------------- |
| Engines            | Chromium only. WebKit cannot launch on this machine; Firefox not run |
| Themes             | light and dark, both emulated via `prefers-color-scheme`             |
| Widths, asserted   | 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920, fresh load each     |
| Widths, inspected  | 1440 light, 1440 dark, 390 dark                                      |
| Routes             | `/`, `/about`, `/p/never-move-a-virtualenv`                          |
| Interaction states | skip-link focus, copy-button hover and focus-visible                 |
| Modes              | `prefers-reduced-motion: reduce`, `forced-colors: active`            |

Screenshots in `docs/verification/evidence/round-02/`. The before pair was captured from
`https://dawit.dev`, which runs the same source as `c2a6f9a` (`git diff --stat 95d2af5..HEAD -- src/`
is empty), so it is a valid before-state rather than a local approximation.

## Accessibility

| Check                         | Result                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| axe, WCAG 2.2 AA tag set      | 0 violations, 3 routes, both themes                                                   |
| Contrast, every rendered role | passes, both themes, asserted per run                                                 |
| `nav` landmarks               | 0 before, 1 now                                                                       |
| Skip link                     | absent before; now first in tab order, 137 by 39 when focused                         |
| `<main>`                      | one per route, owned by the layout                                                    |
| Target size 2.5.8             | skip link and copy button both over 24 by 24                                          |
| Reflow 1.4.10                 | no sideways scroll at 320px on any route in either theme                              |
| `prefers-reduced-motion`      | 0 rules before; site-wide block now, asserted                                         |
| `forced-colors: active`       | probed. Controls and focus keep system colours; code panel gets a `CanvasText` border |

**Limitations, unchanged from Round 00:** no screen reader was run, so announcement quality is
unverified and the DOM being correct does not guarantee it. Browser zoom to 400% was not driven
directly; the 320px reflow pass is the usual proxy. Safari is unverified.

## Test results

Every command run from the project root on the final tree.

| Command                           | Exit | Result                                          |
| --------------------------------- | ---- | ----------------------------------------------- |
| `bun run build`                   | 0    | 9 prerendered files, same route set as Round 01 |
| `bun run check`                   | 0    | 1037 files, 0 errors, 0 warnings                |
| `bun run lint`                    | 0    | prettier and eslint clean                       |
| `bun run test:unit --run`         | 0    | 3 files, 25 tests passed                        |
| `npx playwright test --workers=1` | 0    | 19 passed (18 new, 1 pre-existing)              |

The contrast gate was proved by mutation rather than assumed: lightening `--color-ink-faint` to
`oklch(58% 0 0)` fails all three light routes at 4.11 against 4.5 while dark stays green. Recorded
in `docs/verification/evidence/round-02/contrast-gate-fails-before.txt`.

## Engineering decisions

Four, written up in `docs/decisions.md`:

1. **Colour roles are opaque, one set per theme.** Alpha made contrast unreadable from the token.
2. **Dark mode is `prefers-color-scheme` and nothing else.** No toggle, no storage, no script, so
   there is no flash and no client state on an otherwise fully prerendered site.
3. **The design system is enforced by a test, not by a document.** The previous round wrote the 5%
   headroom down in a file; this one fails the build.
4. **The code block's chrome is adopted, not replaced.** Its accessible copy behaviour is worth
   keeping; only its appearance was wrong.

Two traps are in `docs/gotchas.md`: an unlayered rule beats a layered one whatever the specificity,
which is why the plugin overrides sit outside `@layer`; and rebuilding while `vite preview` serves
the directory produces measurements that look like real findings.

## Risks and gaps

| Item                            | Note                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Nothing is deployed**         | Production still runs `95d2af5`. None of this is live                                                        |
| **Nothing is pushed**           | 23 commits now sit unpushed across three local branches. F-08 is worse again                                 |
| **Contrast headroom is 5%**     | Unchanged at 4.74 against 4.5. Now guarded, not fixed                                                        |
| **Fonts are still third party** | 4 render-blocking requests to Google, a visitor IP leak, and the reason a screenshot baseline would be flaky |
| **The gate needs a browser**    | It runs in `test:e2e`, not `check`, and there is still no CI to run it                                       |
| **axe is transitive**           | Removing Storybook silently removes the accessibility scan                                                   |
| **No screen reader**            | None available here. Announcement quality is unverified                                                      |
| **Chromium only**               | WebKit cannot launch on this machine; Firefox was not run this round                                         |
| **Vitals are stale**            | LCP, CLS and Lighthouse all predate the Round 01 deploy and were not re-run                                  |

### Project workflow not followed

`AGENTS.md` requires the `/component-docs` and `/write-stories` skills to be invoked **before**
editing any file that changes a component, story, style, theme or design token. They were not.

What that costs here is small but it should not be hidden: no story was added or updated this
round. `.storybook/preview.ts` imports `src/routes/layout.css`, so the existing `PostList` stories
pick up the new tokens automatically, and no component API changed. Storybook was not opened, and
`storybook tools test run` cannot start Vitest in this project anyway (`docs/gotchas.md`).

**Use the `/ui-review` skill to see the changed components in Storybook.**

## Gates

| Gate | Area                 | Verdict              | Condition                                                                                         |
| ---- | -------------------- | -------------------- | ------------------------------------------------------------------------------------------------- |
| A    | Design baseline      | **PASS**             | Before screenshots and a computed-style dump from production                                      |
| B    | Visual identity      | **PASS**             | Light renders the same pixels; dark chosen by sight from 3 variants                               |
| C    | Token integrity      | **PASS**             | All 8 roles resolve in both themes, asserted per run                                              |
| D    | Colour               | **PASS**             | Every rendered text role AA in both themes; rule exemption recorded                               |
| E    | Typography           | **PASS**             | Scale unchanged and re-measured; code role raised; 72 chars per line                              |
| F    | Geometry             | **PASS**             | One radius asserted; footer delta 0; double rule closed                                           |
| G    | Layout               | **PASS**             | 9 widths, 3 routes, 2 themes, fresh load each, no sideways scroll                                 |
| H    | Components           | **CONDITIONAL_PASS** | Contracts hold, but no story was written and Storybook was not opened                             |
| I    | CSS architecture     | **PASS**             | One stylesheet, 275 lines. The unlayered block and the one `!important` block are each documented |
| J    | Motion               | **PASS**             | Reduced motion asserted; one transition, on one control                                           |
| K    | Editorial quality    | **PASS**             | Composition preserved; two visible defects fixed                                                  |
| L    | Technical content    | **CONDITIONAL_PASS** | Code legible and responsive; syntax highlighting still unexercised                                |
| M    | Accessibility        | **CONDITIONAL_PASS** | axe clean and gates asserted; no screen reader, no WebKit, zoom not driven                        |
| N    | Performance          | **PASS**             | +480 B gzip CSS, +115 B JS, measured against a worktree build. Vitals not re-run                  |
| O    | Visual verification  | **PASS**             | Rendered pages inspected in both themes at 1440 and 390                                           |
| P    | Round 01 guarantees  | **PASS**             | Same 9 prerendered files, canonical URLs and `lang` unchanged                                     |
| Q    | Documentation        | **PASS**             | Design system, 4 ADRs, 3 gotchas, capability registry rewritten                                   |
| R    | Build and regression | **PASS**             | build, check, lint, 25 unit and 19 e2e all exit 0                                                 |

15 PASS, 3 CONDITIONAL_PASS, 0 FAIL, 0 BLOCKED.

## Git state

- Branch: `engineering/round-02-design-system`, 5 commits ahead of `c2a6f9a`
- Working tree: clean
- **Nothing pushed, nothing merged, nothing deployed.** Production is unchanged

## Deployment status

**No deployment occurred.** Production serves `95d2af5`. Everything in this round is local.

## Round 03 handover

In the order the evidence supports.

1. **Self-host the fonts.** It is the single blocker behind three separate open items: a strict CSP
   (`docs/decisions.md` already defers CSP for exactly this reason), four render-blocking requests
   on every page, and a deterministic screenshot baseline. It is also a privacy fix.
2. **Push, and reconcile the production branch.** 23 commits across three branches exist only on
   this machine, and the Vercel project still names a production branch the remote does not have,
   so deploys stay CLI-only.
3. **CI.** Every gate in this round was run by hand, and the contrast gate is worth more inside a
   pipeline than in a developer's memory.
4. **`og:image`.** The last half of F-02 and the only remaining design asset.
5. **Re-measure vitals against production.** Stale since before the Round 01 deploy.
6. **Motion, properly.** The tokens and the reduced-motion contract are in place and nothing uses
   them. That was deliberate; Round 03 is where interaction belongs.

## Final verdict

**CONDITIONAL PASS.** Release readiness: **READY_FOR_DEPLOYMENT_REVIEW**.

The three conditions: no story was written and Storybook was not opened, against the project's own
`AGENTS.md` workflow; accessibility is verified by tooling but not by a screen reader or a second
engine; and syntax highlighting remains unexercised because no post declares a code language.

Nothing is live. The local build is verified, not the site.
