# Decisions

## The blog renders from `.svx` files on disk, not a database

Posts live in `src/posts/*.svx` and are read with `import.meta.glob(..., { eager: true })` in
`src/lib/posts.ts`. Four posts cost nothing to bundle eagerly, and it keeps the index, the reading
view and the RSS feed on one source with no load-order problem. If the post count reaches a few
dozen, move the index and feed to a `?data` glob so only metadata is bundled, and lazy-import the
component in `src/routes/p/[slug]/+page.svelte`.

Reading time is not computed by hand: `@mdsvex/plugin-page-data` is already enabled in
`vite.config.ts` and exposes it as `plugin_data.page.minutes`.

## Visual design is the A Letter system, ported token for token

`src/routes/layout.css` carries the same `@theme` block the newsletter project uses: paper and ink
on oklch, Newsreader for reading and Inter for UI chrome, and a type scale whose `clamp()` values
all interpolate over the same 375px to 1440px range (dividing by `66.5625`). One shared range is
the point: per-token ranges drift apart the first time a breakpoint moves.

Each type role is a set of tokens that travel together, expressed as Tailwind v4's
`--text-<name>`, `--text-<name>--line-height` and `--text-<name>--letter-spacing`. Letter-spacing
is declared per size, never once on `body`, because an `em` value inherits as absolute pixels and
would leave large headings under-tracked.

There is no subscribe form. The blog has no backend to accept one, and a form that does nothing is
worse than no form, so the index offers the RSS feed instead.

## The URL parameter engine validates against a registry and strips what it captures

`src/lib/url-params.ts` holds all 55 parameters across the 8 categories, each with a kind, a
maximum length and whether it is lowercased.

- **Only registry names are read.** An unknown parameter is never parsed, stored or echoed, so a
  stray `session_token` in a query string cannot reach the attribution store.
- **Click identifiers keep their case.** `gclid`, `fbclid` and friends are case sensitive.
  Everything that names a source, channel or surface is lowercased so `Google` and `google` do not
  become two rows.
- **Nothing attaches all 55.** `buildTrackedUrl` writes only the parameters passed to it, and
  throws on a value the parser would later drop, so a bad campaign link fails at the call site.
- **Presentation parameters stay in the URL.** `lang`, `theme`, `view`, `mode` and `highlight`
  change what renders, so they survive a reload or a reshare and are read from the URL. The other
  50 are attribution: captured once, then removed from the address bar with `replaceState` from
  `$app/navigation`, never raw `history.replaceState`, which would desync SvelteKit's router.
- **First touch wins.** The campaign that brought someone in is not overwritten by a later
  internal link.
- **Parameters the registry does not own are left alone.** Stripping only removes the 50 it knows,
  because deleting arbitrary query parameters would break any other feature that uses them.

Capture is wired in `src/routes/+layout.svelte` and stores to `sessionStorage`. Global Privacy
Control and `DNT: 1` suppress storage; stripping still runs. No parameter in the registry holds an
email, a token or anything else identifying.

Nothing sends the captured attribution anywhere. The analytics database, the admin dashboard and
the experimentation and personalization engines all need a database this project does not have,
and on 2026-12-04 the unused Drizzle and Better Auth scaffold was deleted rather than left waiting
for one. `captureAttribution` returns the parameters, so a sink is one call away once there is
somewhere to send them.

The five presentation parameters are the exception to "captured once, then stripped", and they are
currently inert: nothing reads `lang`, `theme`, `view`, `mode` or `highlight`. `theme` in
particular has nothing to select, because there is only a light theme.

## `--color-ink-faint` diverges from the ported token set, for contrast

The A Letter block set it to `oklch(19% 0 0 / 0.45)`. Composited over `--color-paper` that is
`#939393` on `#fafafa`, which measures **2.97:1** and fails WCAG 2.2 AA for body text (4.5:1) and
for large text (3:1). It was carrying every metadata line on the site at 12.5px: post dates, tags,
reading time, the section labels, the footer and the error status.

It is now `0.6`, which measures **4.76:1**. `0.59` is the lowest value that clears 4.5:1, so there
is almost no room above the threshold; anything fainter cannot pass on this paper. The cost is a
narrower gap to `--color-ink-muted` at `0.7`, so the muted and faint tiers now read as closer
relatives than before.

`--color-rule` at `0.13` (1.31:1) is left alone: it draws hairline dividers, not text or controls,
and a decorative divider is outside 1.4.11. That is a judgement, not a measurement.

## The domain was taken back from a dead Vercel project

`dawit.dev` sits in Cloudflare DNS (`arvind`/`ligia.ns.cloudflare.com`) and its apex was attached
to a Vercel project in an account this machine is not logged into. That project was
payment-disabled, so the apex and `www` both answered `402 DEPLOYMENT_DISABLED`.

Ownership moved without touching the other account, because controlling the zone is enough.
Vercel's project-level domain endpoint issues a `_vercel` TXT challenge where the account-level
`domains add` only returns `domain_not_owned`. Verification then fails while a _different_ TXT
still claims the same hostname, so exactly one stale record had to go per hostname: the old apex
claim and the old `www` claim. The other fourteen `_vercel` TXT records are left alone, because
they claim subdomains (`lineup`, `suq`, `meda`, `pixel` and the rest) that may still be in use.

Both the apex and `www` CNAME now point at this project's own target,
`8faf082ffe5b12c4.vercel-dns-017.com`, rather than the old project's. They resolved correctly
through the old target too, but a hostname belonging to a foreign project is a latent outage.

`MX` (`mx.seefun.dev`), SPF and the Google site verification TXT on the apex were not touched.

Nothing in the app reads the domain: canonical URLs, RSS, the sitemap and `robots.txt` are all
derived from `url.origin` at request time, so moving the domain again needs no code change.

The personal Cloudflare credential is `.local/cloudflare.env` in the desta project.
`~/.config/cloudflare/ph.env` is Client Reach's and must not be used here.

## The production origin is a constant in the repository, not an environment variable

Round 01, 2026-12-04.

`site.origin` is `'https://dawit.dev'`, written in `src/lib/site.ts` and read by `kit.paths.origin`
in `vite.config.ts`.

An environment variable would be the reflex. It is the wrong tool here for two reasons. Prerendering
runs at build time, so the value has to exist when the build starts, which means it would be a build
variable configured in a dashboard and invisible in the repository. And the origin is not a secret
and not per-environment: a preview build that branded itself `preview-xyz.vercel.app` would be
reintroducing F-03, which is the defect this closes.

The cost is that a fork serving the blog on another domain edits one line. That is the right price
for a value that is part of the publication's identity rather than its configuration.

## Internationalisation was removed rather than finished

Round 01, 2026-12-04.

The repository carried Paraglide with four locale catalogues, `am`, `ar`, `en` and `es`. Every one
held a single scaffold message and no source file ever called a message function.

It was not free. The locale strategy was `[cookie, globalVariable, baseLocale]` with no `url`
strategy, so the prefixed links the layout wrote into every page were never read back: `reroute`
stripped the prefix and the base locale served English. That is four self-canonicalising URLs for
every page, 18 in total, all serving identical content. The cookie strategy also set `Vary: Cookie`,
which fragments a shared cache and would have defeated the prerendering work in the same round.

Two P1 defects for a feature with no content behind it. If the blog is ever translated, `sv add
paraglide` regenerates the scaffold in the shape the then-current versions expect, which is a better
starting point than a year-old one.

## Response headers live in `vercel.json`, not in a `handle` hook

Round 01, 2026-12-04.

A `handle` hook is the portable way to set headers in SvelteKit, and it is the wrong one here. Every
page is now prerendered, so there is no function in the request path to run a hook: the CDN serves a
file. Headers set in a hook would apply to `/health` and to unknown paths, and to nothing a reader
ever loads.

`vercel.json` sets them in the routing layer, which runs for static responses too. The trade is
portability: moving off Vercel means rewriting this file. The blog is pinned to
`@sveltejs/adapter-vercel` anyway, so that dependency is already declared rather than hidden.

CSP is deliberately not among them. The site loads Inter and Newsreader from `fonts.googleapis.com`
and `fonts.gstatic.com`, so a useful policy would have to allow a third-party origin for both styles
and font files. Self-hosting the fonts first makes the policy shorter and stricter. That is Round 03.
