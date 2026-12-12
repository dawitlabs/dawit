# Gotchas

Traps found in this repository, with the evidence. Each cost real time; none should cost it twice.

## Astro 7 always daemonises its dev and preview servers

`astro dev` and `astro preview` re-exec themselves as detached background processes. When stdout is
not a TTY they also switch to JSON output and append `--json` to their own argv.

Verified: running `astro preview` under a pty (`script -qefc`) still produced
`{"message":"Preview server running at ... (pid 463837)"}`, the launcher exited, and the server kept
listening. So this is unconditional, not TTY-dependent.

Three consequences, all of which bit:

1. **A script that waits for a `ready in` line on stdout will hang and then leak a server.** The dev
   benchmark did exactly this, reported `never reported ready within 60s`, and left three servers
   listening on 4322, 4323 and 4324.
2. **Playwright's `webServer` reports `Process from config.webServer exited early`.** Its launcher
   exits 0 immediately while the daemon runs fine. `tooling/scripts/preview-server.sh` wraps it: it
   starts the daemon, polls until the port serves, blocks while it keeps serving, and stops it on
   SIGTERM.
3. **A wrapper killed with SIGKILL cannot clean up.** `tests/global-teardown.ts` runs
   `astro preview stop` unconditionally, which is the only place cleanup always happens.

The CLI provides `stop`, `status`, `logs [--follow]`, `--background` and `--ignore-lock`. A stale lock
file makes a fresh invocation print "already running" and exit 0, which is a second way to get a
silent early exit.

When killing a leaked server: use `astro preview stop` or `kill <pid>`. **Never `pkill -f astro`**
from a shell whose own command line contains the pattern, because it matches itself.

## `astro check` does not type-check `.svelte` files

It exits 0 with `const bad: Theme = 42;` sitting in a Svelte component. `svelte-check` catches it.
Both are needed. See `docs/adr/0007-check-svelte-separately.md`.

## `markdown.rehypePlugins` is silently inert without `@astrojs/markdown-remark`

Astro 7 defaults to Sätteri, which does not run unified plugins. Configuring `rehypePlugins` fails the
build with an explicit error, which is the good case. Set `processor: unified({...})` from
`@astrojs/markdown-remark`. See ADR 0006.

## `rolldown-vite` downgrades Rolldown on Vite 8

It pins `rolldown 1.0.0-beta.53`; Vite 8.4.1 ships `~1.3.4` as a direct dependency. Do not install it.
Check whether a technology is already present transitively before adding a package for it.

## The `geist` package pulls Next and React

`peerDependencies: { "next": ">=13.2.0" }` plus `auto-install-peers=true` installed Next 16.5.0, React
and React DOM for two font files. The fonts are vendored now and `auto-install-peers` is `false`.

## `getEntriesByType("largest-contentful-paint")` returns nothing

LCP is only delivered to a `PerformanceObserver`, and only with `buffered: true`, installed before
navigation. Reading it with `getEntriesByType` silently yields an empty list, so a metric that looks
measured is actually absent. Found when the performance spec reported `lcpMs: -1`.

## A `<link rel="preload">` for a font reports `initiatorType: "link"`

Classifying resources by `initiatorType` first put a 69 kB font in the CSS bucket and reported CSS as
74 kB instead of 4.3 kB. Classify by file extension first. Found because the number was implausible
against a known 4,002-byte gzipped stylesheet, which is the only reason it was caught.

## A failed `cd` sends the next relative path somewhere else

After `cd apps/web`, a plain `cd ..` lands in `apps/`, not the repo root, so a relative `cp` restore
silently failed and left an injected type error in the file. Use absolute paths in restore steps, and
verify the restore byte-for-byte rather than trusting it.

## `pnpm add` rewrites `package.json` from the copy it read at startup

Edits made to `package.json` while an install is running are discarded. Wait for the install's exit
code before editing, then count what actually landed.

## Astro 7's rehype plugins never see heading elements

`rehypeScrollableRegions` wraps tables and adds `tabindex` to `<pre>`, and both
of those land in the output, so the transformer definitely runs. Adding a
branch for `h2`/`h3`/`h4` to the same tree walk produced nothing: no anchors,
across repeated clean builds with `dist`, `.astro` and the Vite cache removed.

Three things were established before giving up on it:

- The table and `<pre>` transforms appear in the built markup, so `visit()`
  reaches element nodes.
- Headings in the output carry ids (`<h2 id="the-general-lesson">`), so
  something assigns them, but not before this plugin runs: assigning the id in
  the plugin changed nothing either.
- An unconditional `throw` placed after `visit()` in the returned transformer
  did **not** fail the build, and `console.log` from inside the walk never
  reached the build output.

The last point is the odd one and is unexplained. Heading anchor links are
therefore **not implemented**. The table of contents is the working way to
link a section, and it is generated from Astro's own `headings` export rather
than from the HTML, so it is unaffected.

Worth trying next: render anchors in the article layout from the `headings`
array that `render()` already returns, which avoids the rehype pipeline
entirely.

## Lightning CSS folds `animation-timeline` into the `animation` shorthand

Written as two declarations, which is the only valid form:

```css
animation: code-edge-start linear;
animation-timeline: --code-scroll;
```

Lightning CSS emits one:

```css
animation: linear code-edge-start --code-scroll;
```

`animation-timeline` is reset by the `animation` shorthand but is **not** accepted as a value
inside it, so that declaration is invalid and the browser drops all of it. Measured in Chromium 159
by setting each form on an element and reading it back:

| Declaration set on the element                       | `animation-name` | `animation-timeline` |
| ---------------------------------------------------- | ---------------- | -------------------- |
| `animation: linear myname --tl`                      | `none`           | `auto`               |
| `animation: linear myname scroll(self inline)`       | `none`           | `auto`               |
| `animation: myname linear; animation-timeline: --tl` | `myname`         | `--tl`               |

Nothing warns. The build succeeds, the rule is present in the shipped CSS, `CSS.supports(
"animation-timeline: scroll(self inline)")` returns `true`, and the effect simply never happens.
Both scroll-driven affordances on the article page were dead on arrival this way and were only
found by scrolling a code block in a browser and reading the edge opacity, which stayed at 0.

**Write scroll-driven animations as longhands**: `animation-name`, `animation-timing-function`,
`animation-fill-mode` and `animation-timeline`, which Lightning CSS leaves alone. Verified in the
built CSS, not in the source. `tests/e2e/interaction.spec.ts` asserts the edge opacity changes with
scroll position, and that assertion was proven to fail against the shorthand form.

Also set `animation-fill-mode: both` on them. With the default `none` the animation stops applying
at the exact ends of its range, where it is in its before or after phase, so the edge the reader
has just scrolled away from blinks off at the extremes.

## A page-specific stylesheet silently inverts the cascade layer order

Layer order is fixed by **first appearance across the whole document**, not by
the `@layer` statement in any one file. Two things combine to break it:

1. Lightning CSS drops a `@layer a, b, c;` statement as redundant when every
   layer block in that file already appears in that order. The built
   `BaseLayout.css` therefore contained the six blocks and no statement.
2. Astro links a page-specific stylesheet **before** the shared one.
   `home.css` is nothing but `@layer components { … }`, and on the homepage it
   is the first sheet in the document.

So on the homepage the registration order became `components`, then `tokens`,
`reset`, `base`, `layout`, `utilities`: **`components` was the lowest-priority
layer**, and `* { margin: 0 }` in `@layer reset` beat every margin a component
declared. Measured on the built site:

| Declaration (in `@layer components`)        | `/`   | `/writing/` |
| ------------------------------------------- | ----- | ----------- |
| `.site-footer a { margin-inline-start: … }` | `0px` | `-12px`     |
| `.navdock { margin-block-end: … }`          | `0px` | `48px`      |

Only margins went missing, because the reset sets nothing else on `*`. Padding,
colour and layout all worked, so the page looked almost right and the failure
read as "that one margin is not applying".

**Declare the layer order in the document, ahead of the first stylesheet**, in
an `is:inline` style tag so nothing can bundle or drop it:

```astro
<style is:inline>
  @layer tokens, reset, base, layout, components, utilities;
</style>
```

`tests/e2e/cascade.spec.ts` asserts a components-layer margin survives on every
page, and that the statement is present with `components` after `reset`.

## `input[type="search"]` swallows the first Escape inside a dialog

Chrome gives a search input its own Escape handling: the first press clears the
field and the event never reaches the `<dialog>`, so a reader pressing Escape
to leave a search palette just empties the box and the palette stays open. The
second press closes it.

Measured in Chromium 159 against the built site, same dialog, same markup, only
the input's `type` changed at runtime:

| Input type | Press 1                   | Press 2 |
| ---------- | ------------------------- | ------- |
| `search`   | value cleared, still open | closes  |
| `text`     | closes, value intact      | n/a     |

`type="search"` is worth keeping for the semantics and the phone keyboard, so
close the dialog explicitly from the input's own `keydown`.
`tests/e2e/search.spec.ts` asserts one press is enough.

## `.env` lives in `apps/web`, not the repository root

Astro loads env files from its own project root and `astro:env` ignores Vite's
`envDir`, so a root `.env` is read by nothing. The symptom is participation
reporting itself unconfigured while the database it needs is running and
`drizzle-kit`, which does read the root, migrates happily. `apps/web/.env` is
where both look now, since the Drizzle config sits beside the schema.

## `pnpm build` output cannot be previewed

The Vercel adapter writes the Build Output API directory, which `astro preview`
cannot serve: the browser suite fails with "preview server stopped responding"
and nothing says the build was the reason. `tooling/scripts/preview-server.sh`
rebuilds with `PREVIEW_ADAPTER=node` before serving, so running the suite never
depends on which adapter built last.

## Lightning CSS folds `animation-timeline` into the shorthand

Adjacent animation longhands are collapsed into `animation`, and the timeline
is written in with them. `animation-timeline` is not part of that shorthand, so
the browser drops the whole declaration and no animation attaches. Write the
longhands. The dev server does not minify, so this is invisible in development
and shipped twice before it was caught.

## A failed verification email does not fail the sign-up

Better Auth creates the account and returns 200 whether or not the confirmation
went out. With a wrong `RESEND_API_KEY` a reader signs up, is told to check
their inbox, and nothing arrives; the error appears only in the server log.
The account page carries a resend action, which is both the reader's way out
and the only place that error is visible to anyone else.

## A second 0003 migration will be skipped without saying so

`main` carries `0003_nasty_meltdown` (the `page_event` table) stamped
`1796825662205`. The open R01 branch carries its own
`0003_account_deletion_and_hardening` stamped `1796759780886`, which is
eighteen hours earlier.

drizzle-orm 0.x skips a migration whose timestamp is older than the latest one
already applied, and says nothing when it does. Once `0003_nasty_meltdown` has
run on Neon, merging R01 as it stands applies none of its account-deletion
hardening, reports success, and leaves the journal looking complete.

Regenerate R01's migration as `0004` after rebasing onto `main`, and confirm
with `drizzle-kit check` plus a look at the journal before deploying it. Do not
renumber by hand: the snapshot in `meta/` has to match.

## React puts its first stylesheet above the layer pin

The glass kit ships its CSS as `<style href precedence="default">`, which React
hoists into `<head>`. React inserts it after the last element carrying the same
`data-precedence`, and when there is none, as the **first child of `<head>`**:
above the pinned layer order. The kit's sheet opens with `@layer components`,
so `components` becomes the lowest layer and the reset beats every component
rule on the page.

It only happens when a React root mounts before a server-rendered island has
put such a style in the page, so it depends on which island hydrates first. The
dev server hid it; the production build showed it on the comment section.

The pin in `TimelineLayout.astro` carries `data-precedence="default"` for this
reason alone. Keep it there, and keep it on the pin of any layout that mounts
React.

## Astro keeps an article's old HTML after a Markdown plugin changes

Rendered articles are kept between builds in `node_modules/.astro/data-store.json`, which Vercel restores.
Astro throws them away when an article or `astro.config.ts` changes, but a plugin is a function, and
functions are not part of what it compares. A fix in `src/rehype/` can be deployed and reach no article
that was already there.

The `build` script runs `astro build --force`, which renders them all again. The dev server does not:
after editing a plugin, start it with `pnpm --filter @blog/web exec astro dev --force`.

## The formatter rewrites articles

`oxfmt` formats Markdown, and turned the tabs of a pasted table into spaces. `.oxfmtrc.json` leaves
`src/content/` out, because what an author wrote is not ours to tidy.
