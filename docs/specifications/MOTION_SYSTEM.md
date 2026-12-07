# Motion system

Motion on this site says one of three things: **where something went** (continuity between pages),
**what changed** (state), or **that a press landed** (feedback). Nothing moves to decorate, nothing
waits on motion to become readable, and nothing loops. The rules below are what the code does;
the e2e tests named at the end hold it to them.

## Principles

- **Nothing hides content.** No element starts invisible and waits for a scroll or a script to
  appear. The scroll reveal that did so was removed ([ADR 0010](../adr/0010-no-motion-library-on-public-pages.md)).
- **CSS first.** Transitions on tokens, `linear()` springs, cross-document View Transitions and one
  scroll-driven animation. Script drives motion in exactly one place, the front-page cover's
  pointer turn, because CSS cannot read a pointer position.
- **Compositor properties only.** `transform`, `translate`, `scale`, `rotate` and `opacity`. No
  layout property is ever transitioned.
- **Interruptible.** Everything that responds to input is a transition, so a reversed gesture
  retargets from where it is instead of finishing first. Keyframes are used only for the one
  one-off arrival, the theme glyph's turn.
- **Unequal pairs.** A control answers fast and settles slower: press 80 ms against release
  180 ms, hover 100 ms against hover-out 160 ms. Equal durations both ways read as cheap.

## Tokens

Durations, from `packages/design-tokens/src/scales.ts`:

| Token       | Value | Used for                                                    |
| ----------- | ----- | ----------------------------------------------------------- |
| press       | 80ms  | a surface compressing under a press                         |
| release     | 180ms | the surface springing back                                  |
| hover       | 100ms | the pointer arriving                                        |
| hover-out   | 160ms | the pointer leaving                                         |
| icon        | 150ms | the theme glyph's quarter turn                              |
| navigation  | 150ms | the contents rail's current-section bar                     |
| interaction | 200ms | the theme thumb, the read link's accent wipe, the tab bar   |
| enter       | 220ms | the page crossfade on navigation, the account menu arriving |
| exit        | 140ms | something leaving                                           |
| dialog      | 300ms | named elements travelling between pages                     |
| theme       | 450ms | the page crossfade on a theme change                        |
| settle      | 800ms | the cover object coming to rest                             |

Curves: `standard` `cubic-bezier(0.33, 1, 0.68, 1)` for ordinary state changes, `entrance` for
arrivals, `exit` for presses and departures, and two springs, `spring-soft` and `spring-snappy`,
rendered as `linear()` from damped-spring solutions by `tooling/motion/spring.py`, so a spring is
an ordinary interruptible transition. Every `linear()` use is paired with an `@supports` test.
Press scales: `0.985` for ordinary surfaces, `0.97` for the primary read link.

## Choreography

| Moment                   | What moves                                                                                                     | Timing                                                 |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Following a link         | The page crossfades; an index title travels into its article's headline, the front-page cover onto its article | 220 ms crossfade; named elements 300 ms, `entrance`    |
| Pointer over a cover     | Front page: the object follows the pointer. Elsewhere: it turns 10° toward the reader on hover                 | follows at 200 ms; returns on `spring-soft` over 800ms |
| Changing theme           | The page crossfades; the thumb travels to the other segment; both glyphs turn a quarter                        | 450 ms; thumb 200 ms `spring-snappy`; glyphs 150 ms    |
| Pressing any control     | Its painted surface compresses and changes colour; its hit area does not move                                  | 80 ms `exit` down, 180 ms `spring-snappy` back         |
| Hovering the read link   | An accent fill wipes in from the left; the arrow moves 3 px                                                    | 200 ms; 150 ms                                         |
| Hovering a nav link      | The current-page rule previews under it at 35%                                                                 | 200 ms                                                 |
| Reading down on a phone  | The tab bar tucks away; any upward scroll, the end of the page, or focus inside it brings it back              | 200 ms                                                 |
| Scrolling an article     | The reading rule fills left to right, driven by the scroll itself                                              | scroll-driven, no script                               |
| Opening the account menu | It scales up from 0.97 and fades in, from the corner of its trigger                                            | 220 ms `entrance`                                      |

Two details that are easy to undo by accident:

- **The theme switch's transition names exist only during a theme change.** The masthead is on
  every page, so names present all the time would make the sun and moon spin on every
  cross-document navigation. `ThemeToggle.svelte` sets `data-theme-transition` before calling
  `startViewTransition` (the old state is captured then) and removes it when the transition
  finishes, counting transitions so a second press does not strip the names from the first.
- **Scroll timelines use longhands.** Lightning CSS folds an `animation` shorthand and an
  `animation-timeline` into one declaration no browser accepts, and the animation silently never
  runs. The first APEX build shipped exactly that on the reading rule.

## Reduced motion

`prefers-reduced-motion: reduce` sets every duration token to `1ms` at the token layer, so CSS
motion is removed in one place. On top of that:

- each pressable surface sets `scale: 1`, so the press keeps its colour change and loses its
  movement;
- cross-document View Transitions are switched off (`@view-transition { navigation: none }`), and
  the theme toggle skips `startViewTransition` in script;
- the cover's turn is off, and the cover-tilt script never binds;
- the theme thumb changes segment without travelling, and the glyphs do not turn.

What survives is the information: which page is current, which theme is on, that a press landed.

## What tests hold it

`tests/e2e/interaction.spec.ts`: every pressable surface compresses and its hit area does not
move; reduced motion keeps the colour and drops the scale; the theme thumb travels on a
`translate` transition and the glyph turns with `theme-icon-arrive`; under reduced motion nothing
on the switch animates. `tests/e2e/article-navigation.spec.ts`: the reading rule carries a
scroll-driven animation and is empty at the top, part-filled half way and full at the foot.

## Removed: the cover's entrance

The first APEX build stepped each cover's 26 layers back from flat into depth on load, staggered
6 ms apart. Measured on the article at a 4x CPU slowdown, removing it cut total main-thread work
by 3 to 30% across three experiments (always the same direction), and the article's mobile
Lighthouse score sat at 94. Animating the whole object once instead cost more, not less. The
object now arrives with its depth already in place.
