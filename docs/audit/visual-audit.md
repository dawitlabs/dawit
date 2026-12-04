# Visual audit

Round 00, 2026-12-04. Screenshots in `docs/audit/evidence/`, captured from production.

The approved visual direction is preserved. Nothing in this document proposes restyling the site.
Every item is a defect against the design's own intent, measured in the browser.

## Screenshot evidence

| Width                   | File                            | Overflow                 |
| ----------------------- | ------------------------------- | ------------------------ |
| 320px                   | `home-320.png`                  | none, `scrollWidth` 320  |
| 375px                   | `home-375.png`                  | none                     |
| 390px                   | `home-390.png`                  | none, `scrollWidth` 390  |
| 430px                   | `home-430.png`                  | none                     |
| 768px                   | `home-768.png`                  | none                     |
| 1024px                  | `home-1024.png`                 | none                     |
| 1280px                  | `home-1280.png`                 | none                     |
| 1440px                  | `home-1440.png`                 | none, `scrollWidth` 1440 |
| 1920px                  | `home-1920.png`                 | none                     |
| 1440px article          | `article-1440.png`              | none                     |
| 1440px, dark preference | `home-1440-dark-preference.png` | see below                |

**No horizontal overflow at any width, and no element extends past the viewport at 320px.** That
also satisfies WCAG 1.4.10 Reflow, which asks for content at 320 CSS px without two-axis scrolling.

## The type scale behaves as designed

The `clamp()` interpolation was checked at both ends rather than assumed:

| Width  | `h1` font-size | line-height | letter-spacing |
| ------ | -------------- | ----------- | -------------- |
| 320px  | 38.4px         | 43.008px    | -0.5376px      |
| 1440px | 64px           | 71.68px     | -0.896px       |

64px is exactly the `4rem` ceiling, so the scale reaches its maximum at the intended width and
stops. Letter-spacing tracks the size, which is what the system intends.

## Reading experience measured

| Property                | Value                                      | Verdict                        |
| ----------------------- | ------------------------------------------ | ------------------------------ |
| Reading column          | 640px                                      |                                |
| Body type               | 20px Newsreader, line-height 33.6px (1.68) |                                |
| **Characters per line** | **~60**                                    | inside the 45 to 75 ideal band |
| Drop cap                | 84px, `float: left`, line-height 68.88px   | renders correctly              |
| Heading anchors         | present with ids, 27px tall                |                                |

The reading measure is genuinely well tuned. This is the strongest part of the design.

## P1: code blocks are not in a monospaced font

The defect, proven by measuring glyph advance rather than by reading a class name:

```
.reading pre code  font-family: "Inter, system-ui, sans-serif"   font-size: 12.48px
probe at 16px:     'iiii' = 15.5px     'MMMM' = 57.8px     isMonospaced: false
```

`iiii` and `MMMM` differ by 42px, so the font is proportional. Code on this site cannot
column-align: shell flags, paths and diff output all render in a text face.

Root cause, in `src/routes/layout.css`:

- `.reading code` sets `font-family: var(--font-ui)`, which is Inter.
- `.reading pre code` resets `background`, `padding`, `font-size` and `overflow-wrap`, but **not**
  `font-family`, so it inherits Inter.
- The `@theme` block defines `--font-serif` and `--font-ui` and **no `--font-mono` at all**.

So this is not a typo in one rule, it is a missing token in the design system. The fix is to add a
monospace token and point both code rules at it. On a blog whose four posts are entirely about
shell commands, IAM actions and git invocations, this is the most visible defect on the site.

Secondary: 12.48px code against 20px body is a large drop. Worth raising once a mono face is in,
since monospaced faces read smaller at the same nominal size.

## P2: there is no dark theme

Measured, not inferred:

```
matchMedia('(prefers-color-scheme: dark)').matches   true
getComputedStyle(document.body).backgroundColor      oklch(0.986 0 0)
prefers-color-scheme rules in own stylesheets        0
meta[name="color-scheme"]                            absent
document.documentElement colorScheme                 "normal"
```

Under a dark OS preference the site serves full-brightness white. `home-1440-dark-preference.png`
is that evidence: it is indistinguishable from the light capture, which is the finding.

This matters more than a missing nicety usually would, for three reasons:

1. The brief for this platform names a near-black dark theme.
2. `theme` is a registered parameter in `src/lib/url-params.ts`.
3. `docs/decisions.md` states that presentation parameters change what renders. For `theme` that is
   currently false. **Docs and code disagree, and the code is what ships.**

## P3: no reduced-motion handling

`prefers-reduced-motion` appears in zero rules. In practice nothing on the site animates, so there
is nothing to suppress today. It is latent, and becomes real the moment motion is added.

## What is right

Worth recording so a later round does not "fix" it:

- Zero layout shift. `CLS: 0` with an empty shift list on every run, desktop and throttled mobile.
- The paper and ink palette renders consistently at every width.
- Vertical rhythm holds from 320px to 1920px with no collapsed or doubled spacing.
- The index at 1920px does not stretch: the measure stays fixed and the page centres.
