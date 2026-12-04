# Gotchas

## Better Auth and the database are gone, and why

The `sv create` scaffold put `handleBetterAuth` in `hooks.server.ts`, where it called
`auth.api.getSession()` on **every** request. That reaches Drizzle, which reaches Neon, using
`DATABASE_URL`. A fresh scaffold leaves that variable unset, so the connection threw and SvelteKit
answered 500 for every page, including ones that never touch a database. The error never reached
the dev server log, which printed only `500 GET /`, so it read like a routing fault.

The hook was cut back to Paraglide only, which left `src/lib/server/auth.ts`, the Drizzle schema
and the `/demo/better-auth` routes on disk as dead code. Those routes still imported the database
client, so they threw on import and 500'd for anyone who found the URL, and `robots.txt` allows
every path. On 2026-12-04 they were deleted, along with `src/lib/server/`, `src/env.ts`,
`drizzle.config.ts`, `.env.example`, the `db:*` and `auth:schema` scripts, and five packages:
`better-auth`, `auth`, `drizzle-orm`, `drizzle-kit` and `@neondatabase/serverless`.

The blog is markdown on disk. It needs no database, and now it declares no environment variables
at all, so there is nothing to configure on a host and no secret to leak.

To add auth back, run `bun x sv add better-auth drizzle` rather than rebuilding it by hand: that
regenerates `src/env.ts`, the adapter wiring and the schema in the shapes the current versions
expect. Then keep the session lookup out of the global hook, and read it per route instead.

## Posts are `.svx`, not `.md`

`mdsvex` is configured in `vite.config.ts` without an `extensions` option, and its default is
`['.svx']`. A post saved as `.md` is served as a plain file and never compiled. To allow both, pass
`mdsvex({ extensions: ['.svx', '.md'] })`.

Reading time comes from `@mdsvex/plugin-page-data`, which exposes it as `plugin_data.page.minutes`
on each compiled document. Frontmatter stays untouched on `metadata`.

## `storybook tools test run` cannot start Vitest

`@storybook/addon-vitest` is listed in `package.json` and in `.storybook/main.ts`, but the Vitest
half was never set up: there is no `.storybook/vitest.setup.ts`, and `vite.config.ts` defines only
the `client` and `server` test projects, with no Storybook one. The command fails with a bare
`Error: Failed to start Vitest` and no further detail.

Story files still type-check through `bun run check`, and the components render in the Storybook UI.
Wiring the runner means adding a third project to `test.projects` in `vite.config.ts` using
`@storybook/addon-vitest/vitest-plugin` plus a setup file.

## Storybook does not load `src/app.html`

Fonts linked in `app.html` therefore do not reach stories. `.storybook/preview-head.html` carries
the same Newsreader and Inter links, and `.storybook/preview.ts` imports `src/routes/layout.css`,
so a story renders in the real design rather than in Times New Roman.

## Stopping `bun run dev` can orphan Vite and leave the port held

`bun run dev` spawns `vite` as a child. Killing the `bun` wrapper does not always take the child
with it: Vite keeps running, keeps port 5173, and the next `bun run dev` dies with
`Found another Vite dev process for this project at http://localhost:5173/ (PID …)` from the
`vite:command-lock` plugin, even though the HTTP server is still answering normally.

Find the PID in that error message and kill it directly rather than by command pattern, because a
`pkill -f vite` run from a shell whose own command line contains `vite` matches itself. If the
advisory lock at `node_modules/.vite/lock` ever outlives the process, `--bypass-lock` skips the
check. I did not confirm whether that file clears itself on a clean exit.

## `eslint-plugin-storybook` cannot be enabled under ESLint 10

The scaffold imported it in `eslint.config.js` and never added it to the config array, so the
import sat unused and `eslint .` failed on its own `no-unused-vars` rule. Spreading
`storybook.configs['flat/recommended']` fixes the lint error and replaces it with a `svelte-check`
error: the plugin's `RuleModule` type is not assignable to ESLint 10's `RuleDefinition`, because
its `create(context)` signature expects the old `RuleContext`. The rules run correctly; only the
types disagree.

Enabling it therefore costs a `@ts-expect-error` in `eslint.config.js`. With one real story file
and no play functions, the fifteen rules buy nothing yet, so the import is removed instead. Put it
back with a suppression, or when upstream types catch up, if play functions start appearing.

## TypeScript `include` ignores a dot-prefixed directory

`"include": [".storybook"]` resolves to zero files: TypeScript's glob expansion skips path
segments beginning with a dot. `tsc --showConfig` lists the directory in `include` and no
`.storybook` file in `files`, so it looks like it worked. ESLint's `projectService` then reports
`was not found by the project service` for `.storybook/main.ts` and `.storybook/preview.ts`.

`".storybook/*.ts"` matches. An explicit extension glob is the fix for any dotted directory.

## WebKit cannot run on this machine, and the error message misleads twice

`bun x playwright install webkit` succeeds and the browser still refuses to launch. Playwright ships
a WebKit built for Ubuntu 24.04; this is Arch. The binary wants `libicudata.so.74`,
`libicui18n.so.74`, `libicuuc.so.74` and `libxml2.so.2`. Arch has `icu 78.3` and `libxml2.so.16`.

Two traps in diagnosing it.

Playwright's own message names only some of the libraries and changes as each one is satisfied, so
it reads like a moving target. `ldd` on the binary is the authority.

And `ldd` has to be run on the **right** binary. `pw_run.sh` picks `minibrowser-gtk` for headed runs
and `minibrowser-wpe` for `--headless`. They have different dependencies: the GTK one resolves
`libxml2.so.16` happily, the WPE one needs `libxml2.so.2`. Checking the GTK binary and concluding
the dependency message was wrong cost a round trip here.

Three libraries that `ldd` reports as not found are false alarms: `libbacktrace.so.0`,
`libjavascriptcoregtk-6.0.so.1` and `libwebkitgtk-6.0.so.4` ship inside the bundle and resolve at
runtime through the wrapper's own `LD_LIBRARY_PATH`. Setting `LD_LIBRARY_PATH` yourself does not
help, because that wrapper overwrites it; put the libraries in the bundle's `sys/lib` instead.

Ubuntu's `libicu74` extracted into `~/.cache/ms-playwright/webkit-2388/minibrowser-{wpe,gtk}/sys/lib`
clears the ICU half with no system change, and those files are sitting there now. `libxml2.so.2`
still needs a `sudo` install. Until then, Chromium and Firefox are the only engines that run here.

## Page options in `+layout.ts` do not reach `+server.ts` endpoints

`export const prerender = true` in `src/routes/+layout.ts` applies to pages. It does **not** cascade
to endpoints: `robots.txt`, `rss.xml` and `sitemap.xml` kept building as serverless functions across
a full rebuild until each `+server.ts` declared `export const prerender = true` itself.

Nothing warns. The build succeeds either way and the only symptom is a function in
`.vercel/output/functions` that should have been a file. Check the build output, not the config.

## `bun audit fix` cannot fix an exactly pinned transitive dependency

It reported `Fixed 0 of 20 vulnerabilities` on a `postcss-selector-parser` advisory, which reads like
a tool failure. It is not: `@tailwindcss/typography@0.5.20` depends on `postcss-selector-parser@6.0.10`
with no range, and the advisory needs `>=6.1.5`. There is no resolution to pick.

The fix was to notice the plugin had never been used. Before reaching for an override, grep the
source for whatever the dependency provides.

## Rollup will not tree-shake a post body out of the bundle

`moduleSideEffects` defaults to true, so importing _anything_ from a module keeps the whole module.
An eager `import.meta.glob` over the posts therefore pulls every compiled article in, and so does
any other export living in the same file: `formatPostDate` sat beside the glob, so a component
asking for the date formatter imported four articles.

Measured in Round 01: all four post bodies stayed in one 14,752-byte chunk, statically imported by
`app.js` and referenced in the prerendered `index.html`. Still 14,135 bytes at the Round 02 head.
Making the body glob lazy while an eager glob remains does nothing, because the eager glob is a
static import of the same modules.

Fixed in Round 03 by splitting at the glob rather than around it. `src/lib/post.ts` holds the type
and the date formatter and imports nothing. `src/lib/posts.ts` keeps the eager glob and is imported
only by server loads and endpoints, which on a prerendered site run at build time, so the data
crosses as serialised JSON. The body comes from a lazy glob in the route's universal load, which is
not serialised and so may return a component.

If you add an export to `posts.ts`, check who imports it. The gate that catches a regression is in
`src/routes/frontend-runtime.e2e.ts`: the index may download no script containing a phrase from
inside an article.

## An unlayered rule beats a layered one, whatever the specificity

`@mdsvex/plugin-code-blocks` ships `code-blocks.css` with every selector wrapped in `:where()`, so
its specificity is zero and a site is meant to override it freely. Overrides written inside
`@layer components` in `src/routes/layout.css` did not apply at all: the copy button kept
Newsreader, `Canvas` white and its 4px radius, and `getComputedStyle` confirmed it.

The cascade compares layers before specificity, and an unlayered declaration wins against every
layered one. Tailwind v4 puts `@layer theme, base, components, utilities` around everything in that
file, and the plugin's stylesheet is unlayered, so the plugin was always going to win.

The fix is to put the overrides outside `@layer` too, where specificity decides again and a plain
class selector beats `:where()`. Not `!important`, which would have worked for the wrong reason and
hidden the mechanism.

The same trap applies to any third-party stylesheet imported by a component.

## Rebuilding while `vite preview` is serving gives nonsense measurements

A contrast pass run against port 4173 during a rebuild reported body text at a ratio of 1:1 and the
light theme passing a mutation it should have failed. Nothing was wrong with the page or the test:
the server was reading a directory being rewritten underneath it, so some requests got the new
hashed stylesheet and some the old index.

A ratio of exactly 1 on body text is the signature. It means the measured foreground and background
came out identical, which on this site is impossible if the stylesheet loaded.

Stop the preview server, rebuild, start it again. Four seconds, and it removes a class of result
that looks like a real finding.

## Playwright will not reuse a preview server unless told to

`playwright test` against an already-running 4173 fails with "http://localhost:4173 is already
used" rather than reusing it. `reuseExistingServer: !process.env.CI` is now set in
`playwright.config.ts`, which keeps a local verification pass from rebuilding the site each run
while still making CI start its own.

## A computed style read in the same tick as a transition is the start value

Focusing the heading anchor and reading `getComputedStyle(el, '::after').opacity` straight after
returns `0`, because the 120ms opacity transition has only just started and computed style reports
the currently animated value, not the target. It reads exactly like a selector that does not match.

Check `el.matches(':focus-visible')` and the selector itself before believing the number, or poll
the value instead of sampling it once. Playwright's `expect.poll` is the right tool in a test.

## `boundingBox()` is viewport relative, so a click that scrolls looks like a layout shift

A test asserting that the copy confirmation does not move the button compared the box before and
after the click and saw `y` go from 1212 to 360. Nothing moved: Playwright scrolled the button into
view in order to click it, and the box is relative to the viewport.

Call `scrollIntoViewIfNeeded()` and let the scroll settle before taking the before measurement.

## `event.currentTarget` is null after the first `await`

The zoom handler read `event.currentTarget` after `await import('./zoom.js')` and threw
`Cannot read properties of null (reading 'closest')`. The event had finished dispatching by then,
and the DOM nulls `currentTarget` when it does. `target` survives, but it is whatever was clicked,
which for an image link is the `img`, not the anchor.

Read the element out of the event synchronously, before any `await`.

## PhotoSwipe binds its keyboard when the opening animation ends

A test that opened the lightbox and pressed Escape immediately watched nothing happen, while the
close button worked. PhotoSwipe dispatches `bindEvents` inside its `openingAnimationEnd` handler,
so for the first few hundred milliseconds there is no `keydown` listener and no focus trap: the
keypress goes to the page behind.

Wait for the effect, not the element. `document.activeElement.classList.contains('pswp')` is true
once the focus trap is up, which is the same moment the keyboard starts working.

## PhotoSwipe declares its variables on `.pswp`, so a `:root` override does nothing

`--pswp-bg` and friends are set in `photoswipe.css` on `.pswp` itself. A value declared on the
element beats one inherited from `:root`, whatever the inheritance chain, so overriding them at the
root changes nothing at all.

Its stylesheet is also unlayered and loads late, with the chunk that opens the lightbox, so an
override inside `@layer` loses on layer order and an unlayered `.pswp` rule loses on source order.
`html .pswp` wins on specificity, which does not depend on load order. Same shape as the code block
override above.

## Vite inlines a small image as a data uri, and a figure carries it twice

A 1.9 kB svg sat under `assetsInlineLimit` (4 kB), so the build put the whole file in the html as
base64. A figure references its image twice, once as the picture and once as the link to the full
size, so each diagram rode in the page twice and could never be cached.

`build.assetsInlineLimit` in `vite.config.ts` is a function: it returns `false` for anything under
`src/posts/media`, and `undefined` for everything else, which keeps vite's own threshold for the
favicon.

## An `<img>` svg gets the reader's fonts, not the page's

An svg in an `<img>` is a separate document. The page's `@font-face` rules do not reach it, so
Newsreader and Inter are not available: label text in `src/posts/media/*.svg` is set in
`system-ui` and renders in whatever the reader's system sans is.

`@media (prefers-color-scheme: dark)` inside the file does work, which is what gives the diagrams
their dark theme. Verified in Chromium at both schemes.

## The code block stylesheet still arrives with javascript

`@mdsvex/plugin-code-blocks` ships its stylesheet with its component, and a post's body is imported
lazily, so a reader with javascript off gets the site's overrides from `layout.css` and none of the
plugin's own rules. The figure and embed plugins were switched to `css: false` in Round 04 and
their rules moved into `layout.css`; the code block was not, because adopting it means porting its
whole look rather than sixty lines.

The symptom is subtle: the code panel reads correctly either way, it is just missing the plugin's
own layout rules without javascript.

## A line span per line doubles the leading in a `pre`

The highlighter writes one `<span class="l">` per line with a newline between the spans. Making
those spans `display: block` so a highlighted line can carry a band across the panel then renders
the newlines too, as a blank line between every line of code: the snippet comes out double spaced.

`display: flex; flex-direction: column` on the `code` element fixes it, because a flex container
drops a whitespace-only text run instead of making an anonymous item for it.

## `vite preview` serves a stale entry after a rebuild, and nothing hydrates

Rebuilding while a preview server is running leaves it serving html that names the new chunk
hashes from a manifest it read at startup. Every module 404s, the console fills with
`Failed to fetch dynamically imported module …/start.<hash>.js`, and the page renders perfectly
while no component is interactive: a click does nothing at all.

It reads exactly like a broken event handler. Check the console for 404s before debugging the
handler, and restart the preview server after every build. Find its pid with `ss -ltnp | grep 4173`
and kill that pid: `pkill -f "vite preview"` matches the shell running it and kills the whole chain.

## The annotation verbs are on by default, and shiki's are not the ones to use

`create_highlight({ annotations: [...default_annotations] })` is what mdsvex already does when the
`highlight` option is absent, so passing it changes nothing. The eleven verbs (`hl em focus dim add
del mod err warn info eval`) work in any fence without configuration.

`shiki_notation` is exported too, for `// [!code ++]`. Wiring it with `shiki_notation()` left the
notation in the rendered output as a literal comment, so it is not used here.

## A fence's `src=` is relative to the document, not the project root

`src=./src/lib/media/picture.ts` in a post fails the build with `Could not resolve`. The path is
resolved against the `.svx` file, so from `src/posts` it is `src=../lib/media/picture.ts`.

That the build fails at all is the point: a quoted snippet cannot outlive the file it quotes.

## Storybook's story tests cannot start in this project

`npx storybook tools test run <file>` answers `Failed to start Vitest`, for every story file,
including the ones written before this round. `@storybook/addon-vitest` is installed but
`@vitest/browser` is not, and `vite.config.ts` defines only the node test project the unit tests
use, so there is no browser project for the runner to start.

Running stories as tests needs that dependency and a second test project. The stories themselves
type-check and render in Storybook; it is only the CLI runner that has nothing to start.

## `vite preview` does not serve what the adapter wrote

The Vercel adapter writes the deployable site to `.vercel/output/static`, which is where Pagefind
must index. `vite preview` serves `.svelte-kit/output` instead, so an index written only into the
adapter's output answers 404 under preview and under every Playwright test.

The build therefore indexes the deployed artifact and copies the result into
`.svelte-kit/output/client/`. Both paths are in the `build` script; changing one without the other
breaks either production or the tests, and the test is the one that tells you.

## The indexer's urls end in `.html`

Pagefind reads files from disk, so it returns `/p/never-move-a-virtualenv.html` while the site's
own route is `/p/never-move-a-virtualenv`. `toRoute()` in `src/lib/search/pagefind.ts` drops the
extension; linking to the raw value works but puts a second url for every article into the wild.

## Pagefind matches prefixes and stems, not typos

`typescrpt` returns nothing. The index is built on stems and prefixes, so `deploy` finds
`deployed` and `deploys`, but a transposed letter finds nothing at all. Typo tolerance is a
property of the engines this project chose not to run, and no amount of configuration adds it here.

## The index module cannot be imported by name

`import('/pagefind/pagefind.js')` fails the build: vite resolves a literal path at build time and
the file does not exist until after the build. The import has to go through a variable, with
`/* @vite-ignore */`, which is why `INDEX_URL` exists.

## `let state = $state(...)` does not compile

`svelte-check` answers "Block-scoped variable '$state' used before its declaration" and two more
errors from the same line. A variable named `state` shadows the rune inside its own initialiser.
The dialog's variable is called `status`.

## Bits UI gives the input its combobox role but no `aria-controls`

`Command.Input` renders `role="combobox"` with `aria-autocomplete` and `aria-activedescendant`,
and `Command.List` renders `role="listbox"`, but nothing points the one at the other. ARIA requires
it, and axe fails the dialog with a critical `aria-required-attr`.

The dialog gives the list an `id` of its own and names it from the input. Any other Bits UI
component used here is worth running axe against before it is trusted.

## Faint ink does not survive a surface

`--color-ink-faint` is tuned against the paper, where it measures 4.74. On `--color-surface`, which
is what a selected row and a code panel carry, it drops to 4.08 and fails AA. Code blocks solved it
with `--tok-faint`; the search dialog uses `--color-ink-muted` for the one role that sits on a
selected row. Any new text on a surface needs measuring, not assuming.
