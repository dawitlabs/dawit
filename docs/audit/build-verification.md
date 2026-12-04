# Build verification

Round 00.5, 2026-12-04. Gate D, which Round 00 did not run at all.

Every command below was executed against the working tree. Exit codes and durations are recorded as
measured, `nice -n 19`, on a 2-core machine. Nothing was changed to make a command pass.

## Results

| #   | Command                                              | Exit  | Duration |
| --- | ---------------------------------------------------- | ----- | -------- |
| 1   | `bun install --frozen-lockfile --dry-run`            | 0     | 0s       |
| 2   | `bun x svelte-kit sync`                              | 0     | 2s       |
| 3   | `bun x prettier --check .`                           | 0     | 3s       |
| 4   | `bun x eslint .`                                     | 0     | 13s      |
| 5   | `bun x svelte-check --tsconfig ./tsconfig.json`      | 0     | 9s       |
| 6   | `bun x vitest --run --project server`                | 0     | 4s       |
| 7   | `bun x vitest --run --project client`                | **1** | 6s       |
| 8   | `bun run build`                                      | 0     | 9s       |
| 9   | `bun x playwright install chromium`                  | 0     | 556s     |
| 10  | `bun x playwright test --browser=all --workers=1`    | **1** | 30s      |
| 11  | `bun x vitest --run --project client` (after step 9) | 0     | 9s       |

Eight of eleven green. Both failures are tooling, not product. Neither indicates a defect in the
site.

## Type and lint gates

`svelte-check` and `eslint` both pass clean, including `typescript-eslint`'s type-checked rule set
and `eslint-plugin-svelte`. Zero Svelte compiler accessibility warnings were emitted during the
build, which is worth stating given the directive asks for them specifically.

Two suppressions exist in the source and both carry a written reason, which is the standard this
repo holds itself to:

- `svelte/no-navigation-without-resolve` in `+layout.svelte`, because the attribution rewrite passes
  an already-resolved URL that `resolve()` cannot express.
- `svelte/no-at-html-tags` in `p/[slug]/+page.svelte`, because `jsonLd()` escapes `<` before the
  payload reaches the script tag.

### The lint gate is red on the committed tree

Finding F-22. `bun run lint` passes only because of an **uncommitted** change to `.prettierignore`
that adds `/docs/audit/evidence/`. Proven by running Prettier against the committed version of that
file, scoped to the evidence directory so Paraglide's own nested ignore file is not disturbed:

```
git show HEAD:.prettierignore > /tmp/committed.prettierignore
bun x prettier --check docs/audit/evidence/ --ignore-path /tmp/committed.prettierignore
exit 1
[warn] docs/audit/evidence/lighthouse-article-mobile.html
[warn] docs/audit/evidence/lighthouse-article-mobile.json
```

The `.prettierignore` line must therefore land in the same commit as the evidence directory.
Committing the evidence without it turns the lint gate red for whoever pulls next.

An earlier attempt at this check was wrong and is recorded here because the wrong answer was
plausible. Running `prettier --check docs/audit/evidence/` without `--ignore-path` reported "All
matched files use Prettier code style" and exit 0, which looked like a clean result. It was vacuous:
the modified `.prettierignore` was still in effect and excluded the whole directory, so zero files
were checked. A second attempt that passed `--ignore-path` over the entire project overcorrected the
other way, reporting 122 files, because overriding the ignore path also disabled
`src/lib/paraglide/.prettierignore` and swept in generated code. Only the scoped run above answers
the question that was actually asked.

## Tests

| Project  | Files | Tests         | Result                        |
| -------- | ----- | ------------- | ----------------------------- |
| `server` | 2     | 13            | pass                          |
| `client` | 1     | 1             | pass, after a browser install |
| e2e      | 1     | 1 per browser | pass on chromium and firefox  |

Full inventory, four files:

| File                                             | Tests | What it is                                                                                                                                                                                                                      |
| ------------------------------------------------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/url-params.test.ts`                     | 12    | Real, and good: registry size and category counts, parsing, normalisation, rejection of oversized and control-character values, build-time rejection, round-trip, and the strip/keep split between attribution and presentation |
| `src/lib/vitest-examples/greet.spec.ts`          | 1     | `sv` scaffold                                                                                                                                                                                                                   |
| `src/lib/vitest-examples/Welcome.svelte.spec.ts` | 1     | `sv` scaffold                                                                                                                                                                                                                   |
| `src/routes/page.svelte.e2e.ts`                  | 1     | `expect(page.locator('h1')).toBeVisible()`                                                                                                                                                                                      |

So of 15 tests, **12 cover one module** and three are scaffold or trivial. The URL parameter engine
is the only part of this codebase with real test coverage, and it is the part least likely to break.

### Correction to the Round 00 report

Round 00 stated that "Playwright is configured but `chromium_headless_shell` is not installed, so
the project's browser tests cannot run locally at all." That is too strong and is withdrawn.

`test:e2e` is `playwright install && playwright test`, so the end-to-end suite installs its own
browser before running. It could always have run. It had simply never been run. The only suite that
genuinely fails on a clean machine is the Vitest `client` project, which has no install step: that
is finding F-23, and step 7 above is the measured failure.

```
Error: browserType.launch: Executable doesn't exist at
  ~/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell
```

After `playwright install chromium` (step 9, 556 seconds on a roughly 705 KB/s line for 125.7 MiB),
step 11 shows the same command passing. The repository state is unchanged by this; a fresh clone
still fails until someone runs the install.

### Cross-browser result

Run with `--browser=all`, which works because `playwright.config.ts` declares no `projects`:

```
✓ [chromium] has expected h1 (1.9s)
✓ [firefox]  has expected h1 (3.2s)
✘ [webkit]   has expected h1 (4ms)
2 passed, 1 failed (19.2s)
```

**Firefox rendering is verified for the first time**, which closes most of the "only Chrome 143 was
tested" gap in Round 00.

The e2e test itself asserts only that an `h1` is visible on the home page, so passing on two engines
is evidence the page renders and hydrates without throwing. It is not coverage. The computed-style
probe below is the part that actually compares engines.

### Cross-engine rendering probe

A standalone Playwright script loaded `https://dawit.dev/p/ses-sendrawemail` at 1440x900 in each
engine and read computed styles off the live page, compositing the faint colour through a 1x1 canvas
so the engine's own colour pipeline does the alpha maths rather than a regex.

| Measured                          | Firefox 159.0                  | Chromium 159.0.8154.6          |
| --------------------------------- | ------------------------------ | ------------------------------ |
| `h1` font-size, from `clamp()`    | 57.6px                         | 57.6px                         |
| body colour, authored `oklch()`   | `oklch(0.19 0 0)`              | `oklch(0.19 0 0)`              |
| faint metadata, canvas-composited | `rgb(112, 112, 112)`           | `rgb(112, 112, 112)`           |
| `.reading code` font-family       | `Inter, system-ui, sans-serif` | `Inter, system-ui, sans-serif` |
| Newsreader loaded                 | yes                            | yes                            |
| Inter loaded                      | yes                            | yes                            |
| `scrollWidth` vs `innerWidth`     | 1440 / 1440                    | 1440 / 1440                    |
| console errors, page errors       | 0, 0                           | 0, 0                           |

Three results matter.

1. **`oklch()` and `clamp()` resolve identically on both engines.** The fluid type scale lands on the
   same 57.6px and the colour pipeline produces the same pixel.
2. **The faint metadata role composites to `rgb(112, 112, 112)` on Firefox as well**, which is the
   same `#707070` Round 00 measured in Chrome 143. The 4.74:1 contrast finding therefore holds
   cross-engine and was not a Chrome artefact.
3. **The code font defect is confirmed on Firefox too**, so F-01 is a stylesheet fact rather than an
   engine quirk. It is also visible in the screenshot: the inline spans render in a proportional
   sans with a tinted background.

Full-page screenshots at 1440: `docs/audit/evidence/article-1440-firefox.png` and
`article-1440-chromium.png`.

### WebKit: installed, and blocked by the host OS

WebKit was authorised and downloaded successfully: `webkit-2388`, WebKit 27.2, 101.2 MiB, install
exit 0 in 29 seconds. It still cannot launch on this machine, and the reason is the host, not the
site or the project.

Playwright ships a WebKit build linked for Ubuntu 24.04. This machine is Arch. The headless WPE
binary wants sonames Arch does not carry:

```
ldd minibrowser-gtk/bin/WebKitWebProcess | grep "not found"
  libicudata.so.74   libicui18n.so.74   libicuuc.so.74
```

Arch has `icu 78.3-1`, providing `libicuuc.so.78`. Extracting Ubuntu's `libicu74` into the browser
bundle's own `sys/lib` cleared all three without touching the system, and the launch then failed one
step later on `libxml2.so.2`: Arch ships `libxml2 2.15.4-1` as `libxml2.so.16`.

Two corrections belong here, because both wrong answers were stated before being checked.

- An earlier reading of `ldd` on `minibrowser-gtk/bin/WebKitWebProcess` showed `libxml2.so.16`
  resolving, and I concluded Playwright's dependency message was wrong to name `libxml2`. It was
  right. The **headless** path uses `minibrowser-wpe`, a different binary, and that one needs
  `libxml2.so.2`. Checking one binary and generalising to the bundle was the error.
- Playwright's message is still not a reliable list. It named `libicu74` and `libxml2` and omitted
  nothing only by luck; `ldd` on the correct binary is the authority. Three other libraries that
  `ldd` reports as "not found", `libbacktrace.so.0`, `libjavascriptcoregtk-6.0.so.1` and
  `libwebkitgtk-6.0.so.4`, ship inside the bundle and resolve at runtime.

State left behind: the three ICU 74 libraries were copied into
`~/.cache/ms-playwright/webkit-2388/minibrowser-{wpe,gtk}/sys/lib/`. That is a Playwright cache
directory, not a system path and not in this repository. They are harmless, they are one step
towards a working WebKit, and `playwright install --force` would replace the directory anyway.

To finish the job someone would need Ubuntu's `libxml2.so.2` alongside them, or an AUR compatibility
package, installed with `sudo`. That is a change to the machine rather than to the project and was
not made. **Safari and WebKit behaviour therefore remains unverified.** The residual risk is low but
real: `oklch()` and `clamp()` are long-supported in Safari and both now confirmed on two other
engines, so the untested surface is narrow.

## Test gaps worth closing, with the failure each would catch

Per the directive's requirement that a proposed test name the actual failure it prevents. Listed in
order of what the absence risks.

| Test                                                | Failure it prevents                                                                                                                  |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `jsonLd()` escapes `<` in every field               | A post title containing `</script>` breaks out of the JSON-LD block. This is the codebase's only XSS boundary and it has **no test** |
| `escapeXml()` in `rss.xml`                          | An ampersand or angle bracket in a title produces an invalid feed that readers reject. Also untested                                 |
| Sitemap and RSS contain exactly the published posts | A post added, renamed or removed silently drops out of distribution                                                                  |
| `/p/[slug]` returns 404 for an unknown slug         | The one error path in the one load function                                                                                          |
| `formatPostDate` is timezone-stable                 | The deliberate UTC pinning regresses and dates shift by a day for some visitors                                                      |
| Attribution effect terminates and strips once       | The `$effect` that writes `page.url` begins looping                                                                                  |
| No locale-prefixed URL returns 200                  | Regression guard for F-18 once it is fixed                                                                                           |
| A client chunk never contains an unrendered post    | Regression guard for F-19                                                                                                            |

## Reproducing this gate

```sh
cd /home/dave/Projects/blog
bun install --frozen-lockfile
bun x playwright install chromium          # once, ~126 MiB
bun run lint                               # prettier --check . && eslint .
bun run check                              # svelte-kit sync && svelte-check
bun x vitest --run                         # both projects
bun run build
bun x playwright test                      # starts a preview server on port 4173
```

Known limitations: `bun run build` emits no deployable artefact locally, because `adapter-auto`
cannot detect the platform outside Vercel (F-20). `bun x playwright test --browser=all` fails on
WebKit until `webkit-2388` is installed. Neither affects the other steps.
