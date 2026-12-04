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

**Superseded by "Colour roles are opaque" below, Round 02.** The alpha model is gone; `ink-faint`
is now `oklch(54.5% 0 0)`, which renders the same `#707070` and measures the same 4.74:1. The
reasoning above still holds, and the headroom is still about 5%. What changed is that a test now
enforces it instead of a paragraph.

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

## Colour roles are opaque, declared once per theme

Round 02, 2026-12-04.

Every colour role was an alpha tint of the ink: `ink-faint` was `oklch(19% 0 0 / 0.6)`. That is a
tidy way to build a monochrome palette and it has one serious cost. A translucent colour's contrast
depends on whatever sits behind it, so it cannot be checked from the token at all. The Round 00
audit had to composite each role through a canvas to find out whether the site passed, and an
earlier attempt at the same measurement got it wrong in a way that read as thirteen failures.

Each role is now a single opaque value per theme. The light values were picked to render the same
pixels the tints did, so this changed nothing a reader can see: paper `#fafafa`, ink `#141414`,
muted `#595959`, faint `#707070`, rule `#dcdcdc`, surface `#e9e9e9`, all verified in the browser
against the Round 00 figures.

What it buys is that a test can now assert contrast from the declared tokens, which
`src/routes/design-system.e2e.ts` does on every route in both themes.

The alternative was to keep alpha and give dark its own white tints. It would have worked and it
would have left the same problem: two sets of ratios that nobody can predict without rendering
them. Rendering them is the thing worth automating, not the thing worth preserving.

`rule-soft` was renamed `surface` in the same pass. It had never drawn a rule; it was the code
block's background, and the name said otherwise.

## Dark mode is `prefers-color-scheme` and nothing else

Round 02, 2026-12-04.

The visual audit recorded the site serving full-brightness white under a dark OS preference, with
zero `prefers-color-scheme` rules and no `color-scheme` declaration. The theme is now a media query
that redeclares the eight colour roles. That is the whole implementation.

There is no toggle, no `localStorage`, no inline script and no state module. The reasons, in order:

- **Nothing can flash.** The usual dark-mode bug is a frame of the wrong theme before a script
  reads storage. A media query is resolved before first paint, so the failure mode does not exist.
- **The header stays a wordmark.** A toggle is a control, and the design's position is that chrome
  earns its place. One control for a preference the operating system already carries is a poor
  trade on a page whose only other control is a copy button.
- **Nothing to hydrate.** Every route is prerendered. A theme toggle would be the only piece of
  client state on the site.

The cost is real and worth naming: a reader whose OS is light but who wants to read this site dark
cannot. If that turns out to matter, the toggle is additive, because the roles are already tokens.

`theme` stays a registered URL parameter in `src/lib/url-params.ts` and still selects nothing. It
is left registered because the registry's job is to decide what is safe to parse, and dropping it
would mean a `?theme=` in a shared link is passed through to the page rather than stripped. It is
documented as inert rather than quietly implied to work.

## The design system is enforced by a test, not by this document

Round 02, 2026-12-04.

The Round 00 audit found the faint roles clearing AA by about 5% and wrote down that any future
lightening would break them. That is a true sentence in a file nobody reads before changing a
colour, and the same audit was a script that ran once.

`src/routes/design-system.e2e.ts` replaces the sentence. Per theme, per route, it reads every
rendered text role off the page, composites it, and asserts its ratio against its own threshold;
then token resolution, the focus ring at 3:1, no sideways scroll at nine widths, and axe under the
WCAG 2.2 AA tags. Eighteen tests.

It was proved by mutation rather than trusted: lightening `--color-ink-faint` to `oklch(58%)` fails
all three light routes at 4.11 against 4.5 while dark stays green. Evidence is in
`docs/verification/evidence/round-02/contrast-gate-fails-before.txt`.

It reads colour off a canvas rather than out of `getComputedStyle`, because Chrome returns a
computed colour in the space it was authored in, and parsing an `oklch()` string as RGB reports
near-black for every role and a ratio of 1:1 for the whole page.

The cost is that it needs a browser, so it runs in `test:e2e` rather than in `check`. Until there
is CI, it is still a command someone has to remember.

## The code block's chrome is adopted, not replaced

Round 02, 2026-12-04.

`@mdsvex/plugin-code-blocks` renders the copy button, names what it copies and announces the
result in a `status` region. That is accessible behaviour worth more than the hour it would take to
rewrite, so the component stays and only its appearance changes.

It arrived as a Newsreader button on `Canvas` white with a 4px radius, which made the only control
on the site the only pure white and the only rounded thing on it. It now uses Inter, the paper, the
rule and the one `--radius-control`.

Its actions row also came out of the overlay. The plugin floats the button over the first line of
code, which is fine on a wide screen and wrong on a phone, where a shell command is always wider
than the panel and the button covered the command it offered to copy.

The override rules sit outside `@layer`, which looks wrong and is not. The plugin's stylesheet is
unlayered, and an unlayered rule beats every layered one whatever its specificity, so the same
rules inside `@layer components` lost. Outside, they win on specificity, because the plugin wraps
its own selectors in `:where()` precisely so that a site can override them.

## Post bodies cross to the browser one at a time, from a server load

Round 03, 2026-12-04.

`src/lib/posts.ts` read every article with an eager `import.meta.glob` and also exported
`formatPostDate`. Rollup keeps a module whole once anything imports it, so a component asking for
the date formatter got all four compiled articles with it: one 14,135 byte chunk, statically
imported by the index to render a list of four titles, growing with every post published.

The split is at the glob rather than around it. `src/lib/post.ts` holds what a post is and how its
date reads and imports nothing, so components can use it. `src/lib/posts.ts` keeps the glob, and
only server loads and endpoints import it. On a fully prerendered site a server load runs at build
time, so its output reaches the browser as serialised data and the glob never enters the client
graph.

The article's body is handled separately, because it is the one thing a component genuinely needs.
A universal load is not serialised, so it can hand the page a component; a lazy glob then gives
each article its own chunk. Alternatives considered: `{#await}` in the component, which risks a
hydration flash on a page whose whole value is that the text is already there; and confining the
eager glob to the article route, which would have left every article carrying every other.

Reversible by moving the four exports back into one file. The test that would fail first asserts
that the index downloads no script containing a phrase from inside an article.

## A link carries its rule at rest, in ink-faint rather than the rule weight

Round 03, 2026-12-04.

Links were `no-underline hover:underline`, so their only affordance needed a pointer. On touch
there was none, and in the footer the author's name and the About link computed identically: same
colour, same decoration, same face, same size.

Links now carry an underline at rest that darkens to `currentColor` on hover and focus-visible.
The rest colour is `--color-ink-faint` and not `--color-rule`, although the rule weight is what
"faint" suggests. `--color-rule` sits at 1.31:1 against paper, which Round 02 recorded as
acceptable for a decorative divider. In the footer this line is not decorative: it is the only
thing separating a link from plain text, so it has to be seen. `--color-ink-faint` measures 4.74:1
and still reads as quiet beside ink at 17.65:1.

Two exceptions. The index's RSS call to action keeps a full-ink rule, because it is the page's one
deliberate emphasis. The masthead keeps none, because a wordmark is identified by position and
size, and on the index it links to itself.

## Page transitions were evaluated and not built

Round 03, 2026-12-04.

The View Transition API, a crossfade and shared-element continuity were all considered for
navigation between articles.

Navigation here is already continuous and already instant. Every route is prerendered, the layout
persists across navigations so the masthead and footer never move, and `data-sveltekit-preload-data`
is set to `hover`, so the next page is usually fetched before the click. A measured client-side
navigation on this machine completes in 27ms.

A transition would therefore add time to a navigation that has none to spare, in exchange for an
effect nobody is waiting through. The directive this round answered asks for restrained
transitions and warns against animating the whole application; the restrained answer here is
nothing.

What navigation did lack was feedback when it is genuinely slow, which is a different problem and
got a different answer: a rule with a 200ms animation delay, so a navigation served from cache is
gone before it would paint.

Revisit if a route ever stops being prerendered, or if an article grows large enough that its body
chunk is a visible wait.

## Media renders through mdsvex's own pipeline, not a component authors have to remember

Round 04, 2026-12-04.

A relative markdown image was already being imported by mdsvex (`import_images` defaults to on) and
turned into a `<picture>` by `enhancedImages()`. That was implicit. `import_images: { enhanced: true }`
now says so in `vite.config.ts`, which also means the build fails if the enhanced-img plugin ever
goes, rather than quietly serving the original file at its original weight.

So `![alt](./diagram.svg)` is the whole authoring interface for an image: avif, webp and the
original in one `<picture>`, 1x and 2x, the file's own width and height on the `img`, hashed, and a
missing file fails the build. For more widths than the default pair, query the import:
`![alt](./wide.png?enhanced&w=584;1168)`.

`src/lib/media/markdown.ts` replaces the `img` element and adds the `gallery`, `compare`, `video`
and `audio` directives. Replacing the element rather than asking authors to write a component is
what keeps a post plain markdown.

## The figure and embed styles moved into the layout stylesheet

Round 04. `figures({ css: false })` and `embeds({ css: false })`.

Both plugins ship their own stylesheet, imported by their components. Since Round 03 a post's body
is imported lazily, so a stylesheet that travels with the body arrives with the body's javascript
and never arrives for a reader without it. Measured before the change: the figure and embed rules
sat in `zz-media-probe.<hash>.css`, a chunk the prerendered html did not link.

The rules are 60 lines; they now live in `src/routes/layout.css`, which every page links in its
head. `src/routes/media.e2e.ts` fetches every stylesheet the article links and fails if
`.figure-caption`, `.media-zoom` or `.embed` is missing from all of them.

The code block plugin has the same shape of problem and keeps its own stylesheet: adopting it means
porting its whole look, which is a bigger change than this round justified. Noted in
`docs/gotchas.md`.

## An image is a link to its own full size, and the lightbox is an enhancement

Round 04.

Every image with alt text is wrapped in a link to the file. Without javascript, and for anyone who
opens it in a new tab, that is the whole feature: the full size image. With javascript, the click
is intercepted and PhotoSwipe opens it over the page, with pinch and wheel zoom, and returns focus
to the image on close.

This is the one deliberate exception to the rule that every link carries a rule at rest, recorded
in this file under the link cues decision. There is no text in the link to underline, the cursor
says `zoom-in`, and the focus ring is drawn by the base layer like any other control.

An image with empty alt text is decorative, so it gets no link: a link whose only content is an
image with no accessible name has no name either.

**The lightbox is paper, not a backdrop.** A diagram is drawn in the ink of whichever theme the
reader is in, so a dark field under a light-theme diagram is unreadable. `--pswp-bg` and the icon
colours are the site's own roles.

## Three libraries, each loaded when the reader asks for it

Round 04. `photoswipe`, `embla-carousel-svelte` and `img-comparison-slider`, all dev dependencies
like everything else here, because the site is prerendered and nothing is installed at runtime.

None of them is in the initial download of any page. PhotoSwipe is imported on the first click on
an image, with its stylesheet in the same chunk. Embla is imported by the gallery once it is on the
page, and never under `prefers-reduced-motion`, where the native scroll is already the better
answer. img-comparison-slider, and the stylesheet that hides the element until it upgrades, are
imported by the comparison figure.

`src/routes/media.e2e.ts` reads the body of every script an article downloads and fails if any of
them carries PhotoSwipe before the reader has clicked.

### What was not added, and why

| Not added                             | Why                                                                                                                                                                                                       |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Video.js, Media Chrome                | A player skin for a publication with no video. `<video controls>` is 0 kB and already has keyboard support, PiP and the reader's own preferences. Revisit when a post needs chapters or a custom scrubber |
| HLS.js                                | Adaptive streaming needs a ladder of renditions and an origin that serves them. There is no video                                                                                                         |
| Threlte                               | 3D on a text publication                                                                                                                                                                                  |
| Flowbite                              | A component framework for a masonry layout that CSS columns already does                                                                                                                                  |
| Motion                                | The design system says the publication does not animate. The two motions here, the lightbox opening and the gallery drag, belong to their libraries and both stop under `prefers-reduced-motion`          |
| ThumbHash, BlurHash                   | A placeholder answers layout shift, and `enhanced-img` already stamps every raster with its width and height, so there is none. A blur that resolves is also motion                                       |
| Cloudflare R2 and a transform service | Every image is in the repo and optimised at build time. A pipeline is for uploads, and nothing here uploads                                                                                               |

## Diagrams are svg, authored in the repository

Round 04. `src/posts/media/*.svg`.

Four posts carry a diagram each, and the SES post carries a before and after pair. They are written
by hand as svg because the text in them stays sharp at any zoom, each file is under 2 kB, and a
`prefers-color-scheme` block inside the file gives them the dark theme's ink without a second asset.

Two consequences, both recorded in `docs/gotchas.md`: the page's webfonts do not reach an image, so
labels are set in the reader's own `system-ui`, and vite inlines a small asset as a data uri, which
for a figure means the whole file twice in the html. `build.assetsInlineLimit` in `vite.config.ts`
excludes `src/posts/media` from inlining for that reason.

## Two accessibility judgements, both suppressed warnings with a reason

Round 04.

**The gallery strip is focusable.** A scrolling region that cannot be focused cannot be scrolled
from a keyboard, which is what axe's `scrollable-region-focusable` is about. Svelte's
`a11y_no_noninteractive_tabindex` warns about exactly the markup that fixes it, so the warning is
suppressed on that element and the strip is a named `group`.

**A video carries captions only when the author passes a file.** 1.2.2 covers prerecorded speech,
and a silent screen recording has none to caption, so `a11y_media_has_caption` is suppressed on the
element. A clip with speech and no track is a bug, not a preference.

## The highlighter was already in the repository, and it needed a theme, not a library

Round 04, 2026-12-04.

mdsvex 1.2 ships its own build-time highlighter, twinkleplop, with grammars for 25 languages and
annotation verbs of its own. It had been running since the blog was scaffolded: the one fence in
the publication came out as `<pre class="twinkleplop">` with a line span per line, in plain ink,
because nothing in `layout.css` styled a single token class.

So the work was a stylesheet, not a dependency. Shiki, Prism, Highlight.js, Expressive Code and
rehype-pretty-code would each have added a second engine for a job the toolchain already does at
build time, and brought an editor theme's palette with them. Shiki's own `[!code ++]` notation is
even available here, as `shiki_notation` from `mdsvex/highlight`; it did not consume its own syntax
in a probe, and mdsvex's verbs cover the same ground, so it is not wired.

The authoring interface is the fence:

| Written in the fence            | What it does                                          |
| ------------------------------- | ----------------------------------------------------- |
| ` ```ts [app.ts] `              | the language, and a title above the code              |
| `caption="…"`                   | a caption below it, in the figure's voice             |
| `{2,5-7}`                       | highlights those lines                                |
| `// [!add]` `[!del]` `[!mod]`   | diff states on one line, with a gutter glyph          |
| `// [!hl]` `[!dim]`             | emphasise a line, or step one back as context         |
| `// [!err]` `[!warn]` `[!info]` | mark a line as the failure, the risk or the note      |
| `src=../lib/media/picture.ts`   | quotes a real file, and fails the build when it moves |
| `nocopy`                        | no copy button for this fence                         |
| `:::tabs` around fences         | a code group, one tab per file                        |

`src=` is the one worth remembering: a snippet quoted from a path cannot drift from the code it
quotes, because the build stops when the file is gone.

## The syntax palette is derived, not imported

Round 04. Both a monochrome set and a muted colour set were built and rendered on a real post in
both themes; the colour set was chosen by sight.

The hues are `--tok-keyword`, `-string`, `-function`, `-number`, `-type` and `-property`, written
in oklch at one lightness per theme, 45% on paper and about 78% on ink. They lean on Vitesse the
way an editor theme leans on its own background, but no value is copied from it: each was placed
at a lightness that clears AA against `--color-surface`, which is the panel they sit on.

`/p/ses-sendrawemail` joined the routes the contrast gate walks, so every one of those colours is
measured in both themes on every run, rather than trusted.

## The copy button is an icon with three states, so the publication owns its own `pre`

Round 04. `src/lib/code/Pre.svelte`, exported as `pre` from `src/lib/markdown.ts`.

The plugin's button says "Copy" and announces "Copied" in a live region beside it. The replacement
keeps the live region and the announcement, and gives a sighted reader a clipboard icon that
becomes a check on success and a cross on failure, then returns to the clipboard after two seconds.

The three states are not decoration. A copy can fail, on any page without a secure context or when
the reader refuses the clipboard, and a check for a failed copy would be a lie. So the icon carries
the success, where the check is unambiguous, and the failure keeps its words: the live region stays
visible for `failed` and is hidden visually for `copied`, where the icon already says it.

The registry moved from `src/lib/media/markdown.ts` to `src/lib/markdown.ts` with that change,
because it now names components from two folders.

### What was not added, and why

| Not added                           | Why                                                                                                                                    |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Shiki, Prism, Highlight.js          | mdsvex highlights at build time already, in the same pass that parses the markdown                                                     |
| Expressive Code, rehype-pretty-code | wrappers around a highlighter this project does not use                                                                                |
| Shiki Magic Move                    | an animation between two code states, in a publication whose design system says it does not animate                                    |
| CodeMirror, Monaco                  | an editor, for snippets nobody can run. The pasted brief says it too: do not ship an IDE to a reader                                   |
| xterm.js                            | a terminal emulator for a transcript that is already text. `shellsession` tokenises the prompt and the output, which is the whole look |
| Twoslash                            | available as an optional peer of mdsvex and worth enabling the day a post carries TypeScript worth hovering. Nothing here does yet     |
| Geist Mono                          | the decision above about the third webfont still holds: code sets in the reader's own monospace                                        |

## Round 06: searching the writing

Pagefind indexes the built site, and Bits UI gives the dialog its behaviour. Both were named in the
brief, and for a publication of four articles that is already prerendered they are the only two
pieces that are not written here.

### Why an index built from the pages, not a search engine

Meilisearch, Typesense and Orama all want a service or a bundle of the whole corpus. Pagefind reads
the HTML that the build has already written and emits a fragment per page, which the reader's
browser fetches a piece at a time. Nothing runs on a server, nothing is configured, and the index
cannot drift from the pages, because it is made from them.

`pagefind --site .vercel/output/static` runs after `vite build`, against the artifact that Vercel
deploys. The same output is copied into `.svelte-kit/output/client/` so that `vite preview`, which
the whole test suite runs against, serves the index the deployment will serve.

### What the index covers

`data-pagefind-body` on the article and on the about page. With one such element anywhere on the
site, nothing without it is indexed, so the masthead, the footer and the related links at the foot
of an article are out of every result without a single exclusion.

The tag carries `data-pagefind-filter`, the summary and the date carry `data-pagefind-meta`, and
the article carries `data-pagefind-sort` with its ISO date. The index page is not indexed: it is a
list of links to pages that already are.

### What the reader sees before they type

`search(null, { sort: { date: 'desc' } })` asks the index for everything it holds, newest first,
which makes the empty state the archive rather than an instruction. The excerpt a result carries
without a query is the opening of the page, which for an article is its own title again, so the
summary is shown instead. With a query the excerpt is the indexer's own: the match, in context,
with the words that matched marked.

A page with no date carries no sort key and so is absent from that first list, which is why About
appears when its words match and not before.

### Where it lives

Below the RSS link on the index page, as a field the width of that column, and nowhere else. The
dialog, the component library it is built with and the index itself are all fetched on the first
open: a reader who never searches downloads none of it, and the gate in `search.e2e.ts` holds that.

### What was not added, and why

| Not added                             | Why                                                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Fuse.js, MiniSearch, FlexSearch, Lunr | they index in the browser, which means shipping the corpus to every reader to search four articles                              |
| Meilisearch, Typesense, Orama Cloud   | a service, its keys and its sync, for a site that has no server at all                                                          |
| Tantivy, Quickwit                     | log-scale engines; the whole corpus here is 550 indexed words                                                                   |
| Pagefind's own UI bundle              | it brings its own stylesheet and its own look. The index is the part worth having                                               |
| Filters in the dialog                 | the tag is indexed and filterable, but four articles across four tags makes a filter a second way to say the same thing         |
| Recent searches in localStorage       | storage, a clear control and a privacy line in exchange for retyping one word                                                   |
| A `?q=` parameter and a search page   | the dialog answers in single-digit milliseconds; a shareable search URL for a four-article archive is a link to a list of links |
