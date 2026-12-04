# Build and bundle analysis

Round 00.5. Local production build, 2026-12-04. `bun run build`, exit 0, 9 seconds wall clock
including both environments.

Measured from `.svelte-kit/output`, not estimated.

## Client bundle

20 JavaScript files, 140,824 bytes raw in total across `_app/immutable`.

| Chunk                   | Raw      | Gzip     | What it is                         |
| ----------------------- | -------- | -------- | ---------------------------------- |
| `chunks/DP8jlZh2.js`    | 55.83 kB | 21.48 kB | Svelte 5 client runtime            |
| `chunks/CWWEoGkA.js`    | 41.61 kB | 15.34 kB | Kit client runtime and router      |
| `chunks/CWbPB7IR.js`    | 14.13 kB | 5.06 kB  | **all four compiled posts**        |
| `nodes/0` (layout)      | 8.24 kB  | 2.85 kB  | root layout                        |
| `chunks/nJFv8v-E.js`    | 4.46 kB  | 2.02 kB  | shared                             |
| `nodes/4` (`/p/[slug]`) | 2.90 kB  | 1.45 kB  | article page                       |
| `nodes/2` (`/`)         | 2.47 kB  | 1.25 kB  | home page                          |
| `nodes/3` (`/about`)    | 1.89 kB  | 1.09 kB  | about page                         |
| `nodes/1` (error)       | 1.25 kB  | 0.76 kB  | error page                         |
| `assets/0.*.css`        | 34.76 kB | 6.85 kB  | Tailwind output for the whole site |
| `assets/posts.*.css`    | 1.19 kB  | 0.46 kB  | post-specific CSS                  |

The two framework runtimes are 97 kB raw and 36.8 kB gzip together, which is 69% of the client
JavaScript and is simply the cost of the chosen stack. Nothing in the project's own code is large.

CSS is 34.76 kB raw from a 143-line stylesheet, compressing to 6.85 kB. That ratio is normal for
Tailwind v4 output and is not worth acting on.

## Finding: every page ships every post

Severity P2 today, P1 on growth. New in this round.

`chunks/CWbPB7IR.js` contains the compiled body of **all four articles**, proven by searching the
built file for a phrase unique to each one:

```
shebang       -> chunks/CWbPB7IR.js
pathspec      -> chunks/CWbPB7IR.js
SendRawEmail  -> chunks/CWbPB7IR.js
86,400        -> chunks/CWbPB7IR.js
```

And both content route nodes import it:

```
nodes/2.GL2sDW0I.js  (/)           imports CWbPB7IR
nodes/4.DQXy26Sq.js  (/p/[slug])   imports CWbPB7IR
```

So:

- Reading **one** article downloads **four** article bodies.
- The **home page** downloads all four bodies too, while rendering only titles, dates, tags,
  summaries and reading times.

Root cause, in `src/lib/posts.ts`:

```ts
const modules = import.meta.glob<PostModule>('/src/posts/*.svx', { eager: true });
```

An eager glob materialises every match in whatever graph imports the module. `posts.ts` is imported
by the home page (for the list), by `p/[slug]/+page.ts` (for metadata) and by
`p/[slug]/+page.svelte` (for `postComponent`). The last of those is a _component_ import, so the
glob and all its compiled content land in the client bundle.

The cost today is 14,135 bytes raw, 5,077 gzip, roughly 3.5 kB raw per post. It is linear in post
count:

| Posts | Raw client content | Gzip, approx |
| ----- | ------------------ | ------------ |
| 4     | 14.1 kB (measured) | 5.1 kB       |
| 20    | ~71 kB             | ~25 kB       |
| 50    | ~177 kB            | ~63 kB       |

At 20 posts the content payload passes the Kit runtime; at 50 it passes both runtimes combined, and
every visitor pays it on the home page to read a list of headlines.

Two fixes, either sufficient:

1. **Prerender the content routes.** Static HTML per page means the compiled component never needs
   to reach the browser at all, and this is already roadmap item 1 for a different reason.
2. **Make the glob lazy** and resolve the single component in `+page.ts`
   (`import.meta.glob(..., { eager: false })`, then `await modules[path]()`). Keeps a metadata-only
   module for the list and loads one body per article.

Doing 1 makes 2 unnecessary for the reader-facing routes. 2 is still worth doing because it keeps
the home page honest regardless of rendering mode.

## Server bundle

`chunks/posts.js` is 18,018 bytes, the server-side twin of the same content. Expected and harmless:
the server legitimately needs every post to render any list or feed.

Largest server chunks are `chunks/internal.js` at 116.52 kB and `chunks/instance.js` at 116.19 kB,
both framework, plus `entries/hooks.server.js` at 13.85 kB, which is almost entirely the compiled
Paraglide runtime. `remote-entry.js` is emitted at 54.84 kB although **no remote function exists**;
it is produced because `experimental.remoteFunctions` is on. Turning the flag off until a remote
function is actually written removes it.

## Dependency graph

No circular import. No client/server boundary violation. No barrel file worth the name: `lib/index.ts`
is an empty comment, and every import uses an explicit path through the `#lib/*` subpath mapping
rather than a re-export hub, which is why nothing unrelated gets pulled in.

Route-level code splitting works as intended: each of the five nodes is its own chunk, 1.25 kB to
8.24 kB. The one shared module that causes unrelated download is the post content chunk above.

Tree shaking is effective elsewhere. `mermaid` is a declared devDependency at substantial size and
appears in **no** client chunk, because `@mdsvex/plugin-diagram` is build-time only and no post
contains a diagram. Confirmed by its absence from the client output.

## Adapter and deployment artefact

`bun run build` exits 0 and then prints:

```
> Using @sveltejs/adapter-auto
Could not detect a supported production environment.
```

So a local build produces Vite output and **no deployable artefact**. On Vercel the same adapter
resolves to `adapter-vercel` because `VERCEL=1` is set in the build environment, which is why
production works.

The consequence is a traceability and capability gap rather than a bug:

- `@sveltejs/adapter-vercel` is **not** a declared dependency, so the adapter version that builds
  production is unpinned and invisible to the lockfile.
- There is no `vercel.json` and no `vercel.ts`.
- Route-level platform configuration (`export const config = { runtime, regions, isr }`) cannot be
  written or type-checked against an adapter the project does not depend on. This is why a visitor
  entering at `cdg1` is served from a function in `iad1`: no region can be expressed.
- A local build cannot reproduce the production artefact, so "it builds here" is weaker evidence
  than it looks.

Installing `@sveltejs/adapter-vercel` explicitly and naming it in `vite.config.ts` costs one
dependency and makes all four of those addressable. It is a prerequisite for the prerender work.
