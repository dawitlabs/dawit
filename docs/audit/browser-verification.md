# Browser verification

Round 00, 2026-12-04. Chrome 143 via the DevTools protocol, against production.

Playwright could not be used: `chromium_headless_shell` is not downloaded in this environment, so
the project's own browser tests still cannot run locally. That is recorded as a gap, not worked
around.

## Console and network

| Check                | Result                                  |
| -------------------- | --------------------------------------- |
| Console messages     | **0**, all severities, home and article |
| Failed requests      | **0**                                   |
| Total requests, home | 24, all HTTP 200                        |
| Mixed content        | none, every request is HTTPS            |
| Uncaught exceptions  | none                                    |

The full request list is clean. No 404s for assets, no missing fonts, no broken preloads.

## What loads

```
1  document                     dawit.dev/
2  fonts.googleapis.com/css2    third party, render blocking
3-18 _app/immutable/*.js        16 JS chunks + 2 entry files
19 _app/immutable/assets/0.css
20 _app/immutable/assets/posts.css
21-23 fonts.gstatic.com/*.woff2 Inter 400, Newsreader roman + italic
24 _app/immutable/nodes/1.js
```

There are **no images on the site at all**. `document.images.length` is 0 on every page. So there
is no image optimisation finding, no lazy-loading finding and no `alt` finding: all three are
inapplicable rather than passing.

## Fonts actually render

Checked properly, because a computed `font-family` only reports the declared stack, not what the
browser drew:

```
document.fonts.check('400 1em Newsreader')        true
document.fonts.check('italic 400 1em Newsreader') true
document.fonts.check('400 1em Inter')             true
document.fonts.check('500 1em Inter')             true
document.fonts.status                             "loaded"
```

All four faces are real. Nothing falls back to Georgia or system-ui.

## Navigation

Every link was followed and every destination verified by its rendered title:

| From   | Link                    | Lands on    | Result                 |
| ------ | ----------------------- | ----------- | ---------------------- |
| header | `Dawit Worku`           | `/`         | 200                    |
| index  | 4 post titles           | `/p/<slug>` | 200 each               |
| footer | `About`                 | `/about`    | 200                    |
| footer | `RSS` / `Follow by RSS` | `/rss.xml`  | 200, `application/xml` |
| any    | unknown path            | 404 page    | true 404               |

Client-side navigation works: SvelteKit hydrates and `replaceState` strips attribution parameters
without a reload, which was the point of `src/routes/+layout.svelte`.

## Keyboard

| Check                    | Result                                                                        |
| ------------------------ | ----------------------------------------------------------------------------- |
| First Tab stop           | `A "Dawit Worku"`, correct                                                    |
| `:focus-visible` matches | yes                                                                           |
| Focus indicator          | `outline: oklch(0.19 0 0) solid 2px`, `outline-offset: 3px`                   |
| Focusable elements       | 12 on an article page                                                         |
| Tab order                | header link, 3 heading anchors, Copy button, body links. Matches visual order |
| Keyboard traps           | none                                                                          |

The focus ring is real and clearly visible. This is done properly.

## The code copy button works

Initially recorded as missing, which was wrong: the first selector looked inside `pre`, and the
button is a sibling in `div.code-block-actions`. Corrected after finding `BUTTON:Copy` in the tab
order.

```
text "Copy"   aria-label "Copy code"   type button   49x31px
```

It has an accessible name, it is keyboard reachable, and it meets the 24px target minimum.

## Gaps

- No non-Chrome browser was tested. Safari and Firefox are unverified, which matters for
  `oklch()` and `clamp()`, though both are widely supported now.
- No screen reader was run. The semantic structure was read from the DOM, not heard.
- INP was not measured: it needs real interaction under field conditions and there is no analytics
  installed to collect it.
