# Capability registry

Round 00 baseline, 2026-12-04, with Round 01 outcomes folded in the same day. Status of every
capability this publication actually has, needs, or should decline.

Round 01 is deployed, so a row marked **existing** was verified against `dawit.dev` unless it says
otherwise. `docs/verification/round-01-ledger.json` carries the evidence per finding.

**Round 02 rewrote the Design system section and nothing else.** Those rows were verified against a
local production build, not against `dawit.dev`, because Round 02 did not deploy. Their evidence is
`docs/design/design-system.md` and `src/routes/design-system.e2e.ts`.

`docs/architecture.md` holds the longer prose catalogue and the reasoning behind each verdict. This
file is the structured register. Where the two disagree, this one is newer.

Statuses: **existing** (built and verified working) · **partial** (built, incomplete or unproven) ·
**needs improvement** (built, measured defect) · **required** (absent, must be built) ·
**optional** (absent, defensible either way) · **unnecessary** (absent, and should stay absent).

No capability is listed as existing unless it was exercised: against production in Round 00, or
against the local build and preview in Round 01. The
register is deliberately not padded to a round number: a 4-post blog that invents 100 subsystems to
fill a table is the exact anti-goal the directive names.

## Content and rendering

| Capability               | Status      | Evidence / note                                                                                    |
| ------------------------ | ----------- | -------------------------------------------------------------------------------------------------- |
| Markdown authoring       | existing    | mdsvex, 4 `.svx` posts                                                                             |
| Frontmatter schema       | existing    | title, summary, date, category, slug                                                               |
| Build-time content glob  | existing    | `import.meta.glob`, no runtime file IO                                                             |
| Syntax highlighting      | existing    | verified on the article page                                                                       |
| Code copy button         | existing    | `aria-label="Copy code"`, 49x31px, keyboard reachable                                              |
| Heading anchors          | existing    | ids plus anchor links, 27px targets                                                                |
| Drop cap                 | existing    | 84px, `float: left`, renders correctly                                                             |
| Footnotes                | existing    | mdsvex plugin configured                                                                           |
| Monospaced code font     | existing    | Round 01: `--font-mono` token; `iiii` == `MMMM` measured on the live site                          |
| Table of contents        | partial     | plugin configured, not rendered on any page                                                        |
| Reading time             | required    | absent; cheap and expected on a text site                                                          |
| Post series / sequencing | optional    | 4 posts do not need it                                                                             |
| Related posts            | optional    |                                                                                                    |
| Draft state              | required    | no way to write without publishing. See state machine below                                        |
| Scheduled publishing     | optional    |                                                                                                    |
| Content versioning       | unnecessary | git is the version history                                                                         |
| CMS / admin UI           | unnecessary | author writes files in Neovim; a CMS adds a deploy dependency and an attack surface for one writer |

## Design system

Round 02 rewrote this section. Evidence for every "existing" row below is a measurement in
`docs/design/design-system.md` or an assertion in `src/routes/design-system.e2e.ts`.

| Capability                  | Status       | Evidence / note                                                                                            |
| --------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------- |
| Type scale                  | existing     | `clamp()` verified: 38.4px at 320, 64px at 1440, hits the ceiling exactly                                  |
| Spacing scale               | existing     | Tailwind's default step; no bespoke scale, and none was needed                                             |
| Colour roles                | existing     | eight, opaque, one set per theme. Round 02 replaced the alpha tints                                        |
| Fluid interpolation         | existing     | one 375 to 1440 range, every `clamp()` dividing by 66.5625                                                 |
| Reading measure             | existing     | 640px column, 72 characters per line measured from this site's own glyphs                                  |
| Serif / UI font roles       | existing     | Newsreader and Inter, all 4 faces confirmed loaded                                                         |
| Mono font role              | existing     | `--font-mono`, proven monospaced by glyph advance in the design-system spec                                |
| Code type role              | existing     | `--text-code` at 15px. Was 12.48px against 20px prose                                                      |
| **Dark theme**              | **existing** | `prefers-color-scheme` only, no toggle, no script. Every role AA-verified in both themes                   |
| `color-scheme` declaration  | existing     | in `src/app.html` and the base layer                                                                       |
| Focus role                  | existing     | `--color-focus`, measured at 17.65 light and 14.61 dark against 3 required                                 |
| Selection role              | existing     | `::selection` was the browser's blue, the one colour from outside the palette                              |
| Radius scale                | existing     | one value, `--radius-control: 2px`, on controls only. Asserted by test                                     |
| Elevation / shadow scale    | unnecessary  | one inset surface, no overlays. Zero shadows on the site                                                   |
| Icon system                 | unnecessary  | there are no icons                                                                                         |
| Motion system               | existing     | two tokens, one transition, on the only control                                                            |
| `prefers-reduced-motion`    | existing     | site-wide block, asserted by test                                                                          |
| `forced-colors` handling    | existing     | probed, not assumed. Code panel gets a `CanvasText` border; controls keep system colours                   |
| Contrast enforcement        | existing     | 18 tests per run, proved by mutation. Replaces a paragraph in an audit                                     |
| Self-hosted fonts           | required     | 4 requests to Google, render blocking, leaks visitor IP. Blocks a strict CSP and pixel baselines. Round 03 |
| `og:image`                  | required     | F-02's remaining half, still unmade                                                                        |
| Syntax highlighting         | optional     | the one fenced block on the site declares no language                                                      |
| Screenshot regression suite | optional     | network-dependent fonts make a pixel baseline flaky until they are self-hosted                             |
| Print stylesheet            | optional     |                                                                                                            |

## Delivery and performance

| Capability               | Status      | Evidence / note                                                                 |
| ------------------------ | ----------- | ------------------------------------------------------------------------------- |
| Immutable asset caching  | existing    | `/_app/immutable/*` content-hashed                                              |
| HTTP/2                   | existing    |                                                                                 |
| Layout stability         | existing    | CLS 0 with fonts cached; 0.02 on a cold load, all of it the 3 Google font files |
| Lean payload             | existing    | 72.7 KB over 24 requests                                                        |
| Per-article code split   | existing    | Round 03: each article its own chunk, index carries none. −4.0 KB gzip          |
| Route-level data loading | existing    | Round 03: server loads keep the post glob out of the client graph               |
| Hover preloading         | existing    | `data-sveltekit-preload-data="hover"` on `<body>`, scaffolded, verified         |
| Static prerendering      | existing    | Round 01: 9 static files, 3 functions, live on dawit.dev                        |
| Edge caching of HTML     | existing    | `x-vercel-cache: HIT` on dawit.dev; Round 00 measured MISS three times running  |
| `preconnect` for fonts   | required    | only while fonts stay third party                                               |
| Image optimisation       | unnecessary | the site has zero images                                                        |
| Service worker / offline | optional    |                                                                                 |
| Bundle analysis in CI    | optional    |                                                                                 |

## SEO and distribution

| Capability                                | Status       | Evidence / note                                                                               |
| ----------------------------------------- | ------------ | --------------------------------------------------------------------------------------------- |
| Unique titles                             | existing     | all 6 pages                                                                                   |
| Meta descriptions                         | existing     | written, not templated                                                                        |
| Canonical tags                            | existing     | absolute, self-referential, correct                                                           |
| `og:title` / `og:description` / `og:type` | existing     | `website`, `profile`, `article` correctly varied                                              |
| JSON-LD                                   | existing     | `BlogPosting`, parses, escaped against tag breakout                                           |
| `sitemap.xml`                             | existing     | 6 URLs, all 200                                                                               |
| `robots.txt`                              | existing     |                                                                                               |
| RSS                                       | existing     | 4 items, `application/xml`                                                                    |
| True 404 with `noindex`                   | existing     | not a soft 200                                                                                |
| **`og:image`**                            | **required** | Round 01 set `twitter:card: summary`, so no card is broken. There is still no image. Round 02 |
| **Single trusted origin for URLs**        | **required** | `url.origin` branded the `.vercel.app` host, creating a self-canonicalising duplicate. P1     |
| `x-robots-tag` on non-production hosts    | required     | cheap belt-and-braces for the above                                                           |
| `hreflang`                                | unnecessary  | Round 01 removed the 4 unused locales entirely; the site is English and says so in `lang`     |
| Newsletter                                | optional     | the removed subdomain had one. A real decision, not an oversight                              |
| Comments                                  | optional     | the removed subdomain used giscus                                                             |
| Search                                    | optional     | 4 posts are navigable without it                                                              |

## Accessibility

| Capability                    | Status   | Evidence / note                                                     |
| ----------------------------- | -------- | ------------------------------------------------------------------- |
| Contrast AA                   | existing | every text role passes in both themes, asserted per run             |
| Focus indicator               | existing | 2px solid at 3px offset, `:focus-visible`, both themes              |
| Heading hierarchy             | existing | H1 to H2 to H3, no skips                                            |
| Semantic landmarks            | existing | Round 02: one `main`, one `nav`, header and footer                  |
| Skip link                     | existing | Round 02: first in tab order, 137 by 39 focused                     |
| Target size 2.5.8             | existing | Round 02: every standalone control over 24 by 24                    |
| Reflow at 320px               | existing | no horizontal scroll at any of 9 widths, both themes                |
| Keyboard operability          | existing | no traps, tab order matches visual order                            |
| Link affordance without hover | existing | Round 03: a rule at rest on every link but the masthead, asserted   |
| Heading permalinks            | existing | Round 03: mark out of the accessible name, 32px scroll padding      |
| Status announcements          | existing | copy uses `role="status"`; SvelteKit announces route changes itself |
| Readable without JavaScript   | existing | Round 03: article body, headings, code and the index list, asserted |
| `prefers-reduced-motion`      | existing | Round 02: site-wide block, asserted                                 |
| `forced-colors` support       | existing | Round 02: probed; controls and focus keep system colours            |
| `alt` text                    | existing | 0 images, so vacuously true                                         |
| Screen reader verification    | required | **never performed**. DOM correctness is not an announcement         |

## Frontend runtime

| Capability                                 | Status      | Evidence / note                                                                   |
| ------------------------------------------ | ----------- | --------------------------------------------------------------------------------- |
| Client-side routing                        | existing    | SvelteKit's router; no parallel router was built                                  |
| Scroll restoration                         | existing    | native; measured restoring 900px on back navigation                               |
| Navigation feedback                        | existing    | Round 03: 2px rule, 200ms delay, so a fast navigation never paints it             |
| Reactive state                             | existing    | one `$effect`, for attribution; settles after a single write-back                 |
| Event listeners                            | unnecessary | the app source registers none                                                     |
| Observers (Intersection, Resize, Mutation) | unnecessary | nothing in the product needs element geometry                                     |
| Timers                                     | existing    | one, in the code-block plugin, cleared on destroy and on re-entry                 |
| Workers                                    | unnecessary | no computation leaves the main thread because there is none                       |
| Gesture handling                           | unnecessary | a reading column with no draggable or swipeable surface                           |
| View transitions                           | declined    | navigation measured at 27ms; see `docs/decisions.md`                              |
| Keyboard shortcuts                         | unnecessary | none exist, so none to register or document                                       |
| Loading and skeleton states                | unnecessary | every route is prerendered; there is nothing to wait for                          |
| Runtime error tracking                     | required    | `handleError` exists in `hooks.server.ts` only: a client-side error is unreported |

## Security and privacy

| Capability                   | Status            | Evidence / note                                                                                          |
| ---------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
| HTTPS with valid certs       | existing          | both hosts, auto-renewed                                                                                 |
| HSTS                         | partial           | `max-age=63072000`, **no `includeSubDomains`, no `preload`**                                             |
| No source maps in production | existing          | `.map` 404s, no `sourceMappingURL`                                                                       |
| No secret exposure           | existing          | zero env vars declared; dotfile probes all 404                                                           |
| No injection vector          | existing          | one `@html`, correctly escaped; all content author-written                                               |
| Safe error responses         | existing          | `+error.svelte` shows fixed copy                                                                         |
| Host-header hardening        | existing          | by platform, not by code. Forwarded-host canonical poisoning not exploitable                             |
| GPC / DNT honoured           | existing          | `src/lib/url-params.ts`                                                                                  |
| **CSP**                      | **required**      | absent. Sequence after self-hosting fonts                                                                |
| `x-content-type-options`     | required          | absent. Clearest cheap gap                                                                               |
| `referrer-policy`            | required          | absent, inheriting the browser default                                                                   |
| `permissions-policy`         | required          | absent                                                                                                   |
| Frame protection             | optional          | nothing to clickjack without controls                                                                    |
| Dependency auditing          | partial           | 1 moderate advisory, devDependency only, build-time. P3                                                  |
| Project-scoped credentials   | needs improvement | a work Global API Key sits alongside the personal token with nothing in the filename to distinguish them |
| Rate limiting                | unnecessary       | no mutating endpoint exists                                                                              |
| Auth                         | unnecessary       | deliberately deleted in `e277f73`. Restore via `bun x sv add better-auth drizzle` if ever needed         |
| Database                     | unnecessary       | content is files; adding one would add a failure mode and no capability                                  |

## Operations

| Capability                      | Status                | Evidence / note                                                                                                 |
| ------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------- |
| Version control                 | existing              | `dawitlabs` identity verified                                                                                   |
| Health endpoint                 | existing              | `/health` returns `{"status":"ok","posts":4}`                                                                   |
| Production deploys              | existing              | Vercel git integration plus CLI                                                                                 |
| Type checking                   | existing              | svelte-check, 1421 files                                                                                        |
| Linting                         | existing              | ESLint 10 flat config, gate green                                                                               |
| Formatting                      | existing              | Prettier                                                                                                        |
| Unit test runner                | partial               | Vitest present; only scaffold example specs exist                                                               |
| **Browser tests runnable**      | **required**          | Playwright configured but `chromium_headless_shell` is not installed, so they cannot run locally at all         |
| Storybook                       | partial               | installed; `eslint-plugin-storybook` cannot be enabled under ESLint 10                                          |
| **CI**                          | **required**          | no pipeline. Nothing blocks a broken push                                                                       |
| **Error tracking**              | **required**          | Round 01 added `handleError` structured logging; nothing alerts and nothing is tracked. Sentry is Round 04      |
| **Analytics / RUM**             | **required**          | no field data exists, so LCP, CLS and INP for real users are unknown and INP is unmeasurable                    |
| Uptime monitoring               | required              | `/health` exists and nothing polls it                                                                           |
| **Remote parity of production** | **needs improvement** | production runs `ab713d8`, which is on no remote branch. P2                                                     |
| Backup / disaster recovery      | partial               | content is in git; the Vercel project is not reproducible from code                                             |
| Publishing state machine        | required              | no draft state, no preview of unpublished work                                                                  |
| Stale `tsconfig` include        | needs improvement     | `include` still lists `drizzle.config.ts`, deleted in `e277f73`. Silent, since TypeScript ignores missing globs |
| Scaffold leftovers              | needs improvement     | `src/lib/vitest-examples/` still ships example specs                                                            |

## Declined on purpose

Recorded so no later round treats them as gaps:

- **Database, auth, sessions.** Deleted in `e277f73` with the reasoning in `docs/gotchas.md`. The
  blog renders files from disk and declares zero environment variables. That is the feature.
- **A CMS.** One author who writes in Neovim and commits. A CMS would add an admin surface, a
  second deploy path, and a hostname to defend, which is exactly the situation
  `adminblog.dawit.dev` is now in.
- **Image pipeline.** Zero images. `enhanced-img` is installed and unused.
- **i18n content.** Resolved in Round 01 by removing Paraglide: four catalogues held one scaffold
  message each, no source file called a message function, and the machinery cost two P1 defects.
  See `docs/decisions.md`.
