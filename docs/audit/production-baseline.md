# Production baseline

Round 00, 2026-12-04. Target `https://dawit.dev`, Vercel project `blog`
(`prj_8pV8f0podUtH6KB4LJmTmOwKMZ2U`) in scope `dawits-projects-866ea979`.

Every number here was measured. Where something could not be measured it is listed as unverified
rather than estimated.

## Deployment identity

| Fact       | Value                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Deployment | `dpl_Ath9RSPxJDkGKGb2r5UaLKpLNLQ2`, state `READY`, target `production` |
| Source     | `cli` (not the git integration)                                        |
| Commit     | `ab713d8` on branch `blog`                                             |
| Remote tip | `e277f73`                                                              |
| Local HEAD | `1b5cfc8`                                                              |

### P2: production is built from a commit that exists only on one laptop

`git branch -r --contains ab713d8` finds nothing. The deployed commit was never pushed, so nobody
else can fetch the source of what is serving traffic.

The divergence is bounded, and that was checked rather than assumed. `git diff e277f73..ab713d8`
touches exactly one file, `.gitignore`. Every build input is byte-identical between the deployed
commit and the remote tip:

```
src: identical      package.json: identical    bun.lock: identical
vite.config.ts: identical    tsconfig.json: identical    static: identical
```

So the served application is reproducible from the remote. The defect is traceability, not
correctness. It closes when the two local commits are pushed.

### The two unpushed commits

| Commit    | Scope                                                                                                                |
| --------- | -------------------------------------------------------------------------------------------------------------------- |
| `ab713d8` | `.gitignore` only: restores the `!.env.example` / `!.env.test` negations that Vercel's blanket `.env*` line overrode |
| `1b5cfc8` | `docs/architecture.md`, `docs/decisions.md` only                                                                     |

`git diff --name-only origin/blog..HEAD` returns exactly `.gitignore`, `docs/architecture.md`,
`docs/decisions.md`. No source file differs. Not pushed: the repository is connected to Vercel, so
a push to `blog` is a production deploy, and that needs authorisation.

## Route verification

All requests are real HTTP against production.

| Route                        | Status | Note                                             |
| ---------------------------- | ------ | ------------------------------------------------ |
| `/`                          | 200    | `<title>Dawit Worku</title>`                     |
| `/about`                     | 200    | unique title and description                     |
| `/p/ses-sendrawemail`        | 200    |                                                  |
| `/p/pathspec-commits`        | 200    |                                                  |
| `/p/the-quota-you-disabled`  | 200    |                                                  |
| `/p/never-move-a-virtualenv` | 200    |                                                  |
| `/health`                    | 200    | `{"status":"ok","posts":4}`                      |
| `/rss.xml`                   | 200    | `application/xml`, 4 items, correct origin       |
| `/sitemap.xml`               | 200    | 6 URLs, correct origin                           |
| `/robots.txt`                | 200    | `Allow: /`, sitemap line carries the live origin |
| `/this-page-does-not-exist`  | 404    | true 404, not a soft 200                         |
| `/demo/better-auth`          | 404    | intentional, see below                           |
| `/demo`                      | 404    |                                                  |

There is no article archive route beyond `/`, and none was ever built. The index is the archive at
four posts.

### The 404 page is correct

Returns HTTP 404 with `<title>404 · Dawit Worku</title>`, the heading "That page is not here", and
`<meta name="robots" content="noindex">`. It does not leak an error message: `+error.svelte`
deliberately shows fixed copy, because an unexpected error's message can carry internals.

### `/demo/better-auth` is an intentional removal, not a regression

Asked directly, answered from history rather than guessed:

- `git log --all -- src/routes/demo` shows the path added in `1c2ed12`, formatted in `17ab31a`, and
  **deleted in `e277f73`**, "refactor: delete the auth and database scaffold the blog never used".
- `git ls-tree -r ab713d8 | grep -c routes/demo` returns **0**. It was never present in the
  deployed commit, so production never served it and nothing regressed.
- It was `sv create` scaffold. It imported a Drizzle/Neon client that throws on an unset
  `DATABASE_URL`, so it returned 500 in every environment it ever existed in.
- Rationale is recorded in `docs/gotchas.md`, with the command to restore auth properly.

No implementation was invented to make the 404 go away. The 404 is the correct answer.

## Caching

### P1: the HTML is never cached at the edge

Three consecutive requests to `/p/ses-sendrawemail`:

```
x-vercel-cache=MISS  age=0  cache-control=public, max-age=0, must-revalidate
x-vercel-cache=MISS  age=0  cache-control=public, max-age=0, must-revalidate
x-vercel-cache=MISS  age=0  cache-control=public, max-age=0, must-revalidate
```

`vary: Cookie` is also set. Every single page view invokes a serverless function to render markdown
that was fixed at build time. Nothing on this site is dynamic: there is no database, no session, no
personalisation, and `+page.ts` only looks a post up in a build-time glob.

Adding `export const prerender = true` would make every route a static file on the CDN. That is the
single highest-value change available and it is one line.

## Status

No P0. The site is correct, complete and serving. See `docs/verification/round-00-report.md` for
the full finding list and final status.
