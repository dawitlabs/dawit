# 0006. Opt into the unified pipeline instead of Astro 7's default processor

Date: 2026-12-05. Status: accepted.

## Context

Astro 7 changed its default Markdown processor to Sätteri (`@astrojs/markdown-satteri`), its own
native pipeline. The build failed with an explicit error when `markdown.rehypePlugins` was configured,
because Sätteri does not run unified plugins.

This was discovered by the build breaking, not by reading release notes, which is worth recording.

## Decision

Install `@astrojs/markdown-remark` 7.3.10 and configure `processor: unified({ rehypePlugins: [...] })`.

## Consequences

Sätteri is presumably faster, and a 7.794 s build does not need the speed. What it cannot do is run
the rehype plugin this site requires.

That plugin is not decoration. At 390px and 375px the article page overflowed horizontally by 428px,
and measurement showed the cause was a table 408px wide inside a 335px column, not the code blocks as
first assumed. `rehypeScrollableRegions` wraps tables in a scrollable container and adds
`tabindex="0"` to both tables and `<pre>`, because **a scrollable region with nothing focusable cannot
be scrolled by keyboard**, which fails WCAG 2.1.1.

So the choice was a faster default processor or a keyboard-accessible, non-overflowing article. The
plugin is 30 lines and local, adding no dependency of its own.

Also removed: `markdown.gfm` and `markdown.smartypants`, which are deprecated in Astro 7 and warned on
every build. Both default to `true`; GFM tables and curly quotes were confirmed still rendering in the
output rather than assumed.
