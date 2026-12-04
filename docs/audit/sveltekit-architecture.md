# SvelteKit architecture audit

Round 00.2 to 00.4. Source inspection plus production observation, 2026-12-04.

Installed versions, read from `node_modules`, not from the `package.json` ranges:

| Package                  | Range in `package.json` | Installed |
| ------------------------ | ----------------------- | --------- |
| `@sveltejs/kit`          | `^3.2.0`                | 3.4.1     |
| `svelte`                 | `^5.57.3`               | 5.60.0    |
| `vite`                   | `^8.3.8`                | 8.4.1     |
| `typescript`             | `^6.0.3`                | 6.0.3     |
| `@sveltejs/adapter-auto` | `^8.0.1`                | 8.0.1     |
| `mdsvex`                 | `^1.0.0`                | 1.2.0     |
| `vitest`                 | `^5.1.0`                | 5.1.2     |
| `@playwright/test`       | `^1.65.1`               | 1.65.2    |
| `tailwindcss`            | `^4.3.5`                | 4.3.5     |

Node 26.12.0, bun 1.4.4. There is **no `svelte.config.js`**: the framework is configured inside the
`sveltekit()` plugin call in `vite.config.ts`, which is valid in Kit 3 and worth knowing before
anyone goes looking for the file that does not exist.

Compiler options in force: `runes: true` for everything outside `node_modules`,
`experimental.async: true`. Kit options: `experimental.remoteFunctions: true`,
`experimental.forkPreloads: true`. All three experimental flags are enabled and **none is used** by
any source file. No remote function exists.

## Route registry

Nine route files, five route nodes, four endpoints. Node indices are from the built client
manifest.

| Route          | Node | Files                           | Load            | Rendering          | Observed |
| -------------- | ---- | ------------------------------- | --------------- | ------------------ | -------- |
| layout         | 0    | `+layout.svelte`                | none            | SSR + hydrate      | n/a      |
| error          | 1    | `+error.svelte`                 | none            | SSR + hydrate      | 404, 200 |
| `/`            | 2    | `+page.svelte`                  | none            | SSR on demand      | 200      |
| `/about`       | 3    | `about/+page.svelte`            | none            | SSR on demand      | 200      |
| `/p/[slug]`    | 4    | `p/[slug]/+page.ts` + `.svelte` | universal, sync | SSR on demand      | 200      |
| `/health`      | -    | `health/+server.ts`             | n/a             | function, no-store | 200      |
| `/robots.txt`  | -    | `robots.txt/+server.ts`         | n/a             | function           | 200      |
| `/rss.xml`     | -    | `rss.xml/+server.ts`            | n/a             | function           | 200      |
| `/sitemap.xml` | -    | `sitemap.xml/+server.ts`        | n/a             | function           | 200      |

Absent, and correctly so at this size: route groups, parameter matchers, layout resets,
`+page.server.ts`, `+layout.ts`, `+layout.server.ts`, form actions, `handleFetch`. No route
collision, no unreachable route, no ambiguous match. `/p/[slug]` is the only dynamic segment and
its 404 path is explicit.

## Rendering strategy: the central architectural fact

```
grep -rn "export const \(prerender\|ssr\|csr\|trailingSlash\|entries\|config\)" src/
NONE FOUND
```

**Not one rendering directive exists in the entire project.** Every route therefore takes Kit's
default: server-rendered on demand, fully hydrated. Production confirms it, with
`x-sveltekit-page: true` and `x-vercel-cache: MISS` on the apex.

This is the wrong default for this site, and the gap between what the site is and how it is served
is the largest single finding of the baseline:

- All content is markdown compiled into the bundle at build time by mdsvex. Nothing is read at
  request time. There is no database, no CMS and no environment variable.
- The only request-dependent value anywhere is `url.origin`, used by the three XML/text endpoints
  and by the canonical tag.
- So `/`, `/about` and every `/p/[slug]` are byte-identical for every visitor on every request, and
  each one still runs a serverless function to produce that identical output.

`/health` is the one route that legitimately must stay dynamic, and it already sets
`cache-control: no-store`.

Every page is also fully hydrated, for one interactive behaviour: the attribution capture effect in
the root layout. Nothing else on any page responds to input.

## Load functions

One, `src/routes/p/[slug]/+page.ts`:

```ts
export const load: PageLoad = ({ params }) => {
	const post = findPost(params.slug);
	if (!post) error(404, 'No post with that name');
	return { post };
};
```

Universal, synchronous, no `fetch`, no `parent()`, no `depends()`, no `setHeaders()`. There is no
waterfall, no duplicate fetch and no N+1 query, because there is no I/O at all. It returns six
scalar fields and no secret. Serialized page data is correspondingly tiny.

One structural note. The load returns post _metadata_, but the page component separately calls
`postComponent(data.post.slug)` to get the compiled Svelte component. That call is in the component,
not the load, which is what drags the full content glob into the client graph. See
`bundle-analysis.md`; it is the root cause of the finding there.

## Server and browser boundaries

| Classification   | Modules                                                                      |
| ---------------- | ---------------------------------------------------------------------------- |
| Server only      | `hooks.server.ts`, the four `+server.ts` handlers                            |
| Browser only     | `lib/attribution.ts` (`sessionStorage`, `navigator`), the layout effect      |
| Shared universal | `lib/posts.ts`, `lib/site.ts`, `lib/seo.ts`, `lib/url-params.ts`, `hooks.ts` |
| Build time only  | the mdsvex plugin chain, the Paraglide compiler                              |

`src/lib/server/` no longer exists; it was deleted with the auth scaffold in `e277f73`.

**No secret can leak, because none exists.** The project declares zero environment variables and
imports neither `$env/static/private` nor `$env/dynamic/private`. Verified by grep and by the
absence of `src/env.ts`. The `.env` and `.env.local` files on disk are both gitignored and neither
is read by any source file.

`lib/attribution.ts` touches browser-only APIs and is reached only from a `$effect`, which never
runs during SSR, so no browser API executes on the server. Confirmed by the build completing and by
production serving without a runtime error.

## Reactivity and state

Runes throughout, no legacy syntax, no stores, no context, no `$state` anywhere. State is:

| Kind                   | Where                                                          |
| ---------------------- | -------------------------------------------------------------- |
| Derived view state     | `$derived` in layout, error page, article page                 |
| Module-level constants | `posts` array, `site`, `PARAMS`                                |
| Persistent browser     | `sessionStorage['attribution']`, first-touch, GPC/DNT honoured |
| Request state          | the locale resolved by the Paraglide hook                      |

**No dangerous server-side mutable state.** The one module-level array, `posts`, is built once at
import time from a static glob and never written to. Nothing per-request is stored at module scope,
so no user's data can reach another user's request.

One effect exists, in `+layout.svelte`:

```ts
$effect(() => {
	const { cleaned } = captureAttribution(new URL(page.url.href));
	if (cleaned) void replaceState(cleaned, {});
});
```

It reads `page.url.href` and can write it, which is the shape that usually loops. It **terminates**,
and the reason is worth recording: `replaceState` is called only when `stripTrackingParams` returned
a different URL, and the URL it writes has those parameters removed, so the next run computes
`cleaned === null` and stops. Exactly one extra run per parameterised arrival. No feedback loop, no
missing cleanup, no stale closure.

## Hydration

Checked for the usual mismatch sources:

| Source                | Status                                                                                                                                                      |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dates                 | **Handled deliberately.** `formatPostDate` pins `timeZone: 'UTC'` and parses `YYYY-MM-DD` as UTC, so server and client agree regardless of visitor timezone |
| Random values         | None                                                                                                                                                        |
| Generated ids         | None                                                                                                                                                        |
| Locale-sensitive text | `toLocaleDateString('en-GB', ...)` with a fixed locale, not the visitor's                                                                                   |
| Theme initialisation  | No theme exists, so no flash is possible                                                                                                                    |
| Browser storage       | Read inside `$effect` only, never during render                                                                                                             |

The attribution rewrite happens after hydration, so a visitor arriving with `?utm_source=` sees the
parameterised URL in the address bar until the effect runs, and keeps it permanently with JavaScript
disabled. Stripping is cosmetic rather than load-bearing, and the canonical tag already uses
`pathname` only, so no query parameter can reach a canonical URL. That is the right design.

## Hooks

`src/hooks.server.ts` runs `paraglideMiddleware` plus a `transformPageChunk` that substitutes
`%paraglide.lang%` and `%paraglide.dir%`. `src/hooks.ts` exports a universal `reroute` that strips a
locale prefix via `deLocalizeUrl`.

No `handleError` hook exists. **A runtime exception in production is therefore logged nowhere and
reported to nobody.** This is the mechanism behind the "production failure is silent" risk in the
Round 00 report, named precisely: the hook that would catch it is absent.

The per-request cost of `handle` is one middleware pass and two string replacements. Negligible in
isolation. Its real cost is the response header it forces, below.

## The locale layer: four URLs for every page

Severity P1, new in this round, and the most serious defect found.

`+layout.svelte` ends with this block, which is scaffold left in place:

```svelte
<div style="display:none">
	{#each locales as locale (locale)}
		<a href={resolve(localizeHref(page.url.pathname, { locale }) as Path)}>{locale}</a>
	{/each}
</div>
```

`localizeHref` writes a URL prefix per locale. The Paraglide `strategy`, however, is
`["cookie", "globalVariable", "baseLocale"]`, which **omits `"url"`**, so the prefix it writes is
decorative: nothing reads it back. `reroute` then strips the prefix and the route resolves to the
English page. Measured on production:

```
/about                  200  canonical https://dawit.dev/about                  "Who writes this"
/es/about               200  canonical https://dawit.dev/es/about               "Who writes this"
/am/about               200  canonical https://dawit.dev/am/about               "Who writes this"
/ar/about               200  canonical https://dawit.dev/ar/about               "Who writes this"
/es/p/pathspec-commits  200  canonical https://dawit.dev/es/p/pathspec-commits  "A pathspec commit..."
/zz/about               404
```

Every page is served at four URLs. The three extra copies are identical English content, each
**declaring itself canonical**, each linked from a hidden `<div>` on every page of the site,
all crawlable under `Allow: /`. Six canonical URLs in the sitemap; eighteen duplicates outside it.
`hreflang` count on `/about`: **0**. And `<html lang>` is `en` on all four, so `/ar/about` claims
Arabic in its path, serves English, declares `lang="en" dir="ltr"` and points search engines at
itself.

This is strictly worse than the `.vercel.app` duplicate already recorded as P1 #3, because it is on
the production domain and it is fed by internal links.

Contributing fact: there is **zero translated content**. All four message catalogues hold only the
scaffold's `hello_world`, and no source file calls a message function.

The cheapest complete fix is deleting the hidden block, which removes eighteen indexable duplicates
and every internal link to them in one deletion. Adding `"url"` to the strategy plus `hreflang`
would be the alternative, and is only worth it if the site is actually going to be translated.

## `Vary: Cookie`: the root cause of the uncacheable HTML

Round 00 recorded `vary: Cookie` on production HTML as an observation. Its cause is the locale layer:

```
src/lib/paraglide/server.js:124    const vary = getVaryFields(strategy);
src/lib/paraglide/server.js:183    response = withVary(response, responseVary);
```

`strategy` includes `"cookie"`, so Paraglide marks every HTML response as varying by cookie.
Production header, captured: `vary: Cookie`, alongside `cache-control: public, max-age=0,
must-revalidate` and `x-vercel-cache: MISS`.

So the chain behind P1 #5 is: no `prerender` export, therefore a function per view; plus
`Vary: Cookie` from a cookie locale strategy that resolves a locale nobody has translated into,
which would fragment a shared cache even if `max-age` allowed one. The i18n layer costs
cacheability and delivers nothing.

## Error handling

`+error.svelte` is deliberately careful, and the comment in it says why: only the 404 copy is
rendered, and `page.error.message` never reaches the page, so an unexpected error cannot print
internals to a visitor. It sets `noindex`. Verified: `/zz/about` and other unknown paths return a
real 404 status with that page.

The gap is the other side of the same concern. Nothing is captured server-side either, because there
is no `handleError`. Errors are invisible in both directions.

## Endpoint semantics

| Probe          | Result                                                      |
| -------------- | ----------------------------------------------------------- |
| `GET /health`  | 200, `{"status":"ok","posts":4}`, `cache-control: no-store` |
| `HEAD /health` | 200                                                         |
| `POST /health` | 403                                                         |

A 403 rather than the conventional 405 for an unhandled method. Kit's CSRF origin check is the
likely mechanism, but the request carried no `Origin` header so that is **not confirmed**, and it is
recorded as observed behaviour only. Either way the refusal is safe.

`/health` reports what the blog needs to serve a page, which is that posts resolved. It is a
readiness signal for content and nothing more: it checks no dependency, because there is no
dependency to check, and it exposes no internals. Honest for what it is.
