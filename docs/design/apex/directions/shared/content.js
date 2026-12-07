/*
 * Real content only, read from the repository on 2026-12-07:
 *   apps/web/src/content/articles/*.md   (titles, descriptions, dates, categories, tags, the contrast body)
 *   apps/web/src/site.ts                  (tagline, description, intro, wordmark)
 *   apps/web/src/pages/about.astro        (colophon, with the island claim corrected)
 * Nothing here is invented. Every direction renders this same data, so the comparison is fair.
 */
window.SITE = {
  wordmark: "Dawit Worku",
  domain: "dawit.dev",
  tagline: "Engineering notes on AI, systems, performance and architecture.",
  description: "Engineering notes on systems, performance, architecture and the tools in between.",
  intro: [
    "I'm Dawit, an AI and software engineer exploring intelligent systems, software architecture, and performance engineering.",
    "This is where I document what I learn, investigate how technology works, and share reproducible experiments.",
  ],
  github: "https://github.com/dawitlabs",
};

window.ARTICLES = [
  {
    slug: "contrast-as-a-build-gate",
    title: "A monochrome palette needs a contrast gate, not good intentions",
    description: "Two of the greys in a carefully specified black-and-white palette failed WCAG AA. A thirty-line test found both, and deliberately breaking the test proved it could.",
    date: "2026-12-05",
    dateLabel: "5 December 2026",
    short: "5 Dec 2026",
    category: "Design systems",
    tags: ["accessibility", "design-systems", "testing", "css"],
    minutes: 3,
  },
  {
    slug: "typescript-6-not-7",
    title: "Why this repo pins TypeScript 6 while 7 is the latest release",
    description: "The newest TypeScript is a native rewrite with a different version line, and the Astro and Svelte toolchain has not declared support for it. Peer ranges decided this, not preference.",
    date: "2026-12-05",
    dateLabel: "5 December 2026",
    short: "5 Dec 2026",
    category: "Tooling",
    tags: ["typescript", "astro", "svelte", "dependencies"],
    minutes: 3,
  },
  {
    slug: "vite-8-ships-rolldown",
    title: "Vite 8 ships Rolldown, so rolldown-vite is now a downgrade",
    description: "Reading a dependency tree before installing it turned a planned bundler migration into zero packages, and showed that the opt-in path now pins an older bundler than the default one.",
    date: "2026-12-05",
    dateLabel: "5 December 2026",
    short: "5 Dec 2026",
    category: "Build infrastructure",
    tags: ["vite", "rolldown", "bundlers", "dependencies"],
    minutes: 3,
    featured: true,
  },
];

window.COLOPHON = [
  ["Built with", "Astro 7 with static output, so a published article is plain HTML that depends on no running service. Svelte 5 islands carry the theme switch, search, accounts and comments; nothing else ships as an interactive component."],
  ["Styled with", "Hand-written CSS in cascade layers, compiled by Lightning CSS. Colour, spacing, type and motion are defined once in TypeScript and emitted as custom properties, and the contrast of every text role against every surface it is used on is a build gate rather than a judgement call."],
  ["Set in", "Geist Sans and Geist Mono, subset and self-hosted, under the SIL Open Font License 1.1."],
  ["Written in", "Markdown, rendered through unified, with syntax highlighting by Shiki that carries both themes at once so switching needs no JavaScript."],
  ["Checked by", "Nine gates that all have to pass: lint, formatting, types, build, unit and property tests, size budgets, dependency boundaries, unused code, and browser tests across desktop and phone. Each one was made to fail before it was trusted."],
];

/* The contrast article, verbatim. Syntax classes: k keyword, s string, f function, n number, p property, c comment. */
window.ARTICLE_TOC = [
  ["the-specification-had-a-hole", "The specification had a hole"],
  ["encoding-the-rule", "Encoding the rule instead of remembering it"],
  ["proving-the-gate-works", "Proving the gate works"],
  ["what-does-not-belong", "What does not belong in the gate"],
];

window.ARTICLE_BODY = `
<p>A monochrome design system removes hue as a tool. Everything that would normally be carried by colour has to be carried by grey value, weight and spacing instead. That makes contrast the single most load-bearing property in the palette, and it makes eyeballing it a bad idea.</p>
<h2 id="the-specification-had-a-hole">The specification had a hole</h2>
<p>The palette I was given was precise: nine named light values, eight dark ones, all hex. It named a muted foreground for light mode (<code>#737373</code>) but not for dark mode. The obvious move is to reuse the same grey in both themes, since that is what "muted" means.</p>
<p>Reusing it fails. Against the dark canvas <code>#101010</code>:</p>
<pre tabindex="0" data-lang="text"><code>#737373 on #101010 -&gt; 4.01:1   (AA normal text needs 4.5:1)
#737373 on #171717 -&gt; 3.78:1</code></pre>
<p>Both below the threshold, the second meaningfully so. Nothing about looking at those two swatches suggests a problem. The grey reads as unmistakably muted, which is exactly the job it was given.</p>
<h2 id="encoding-the-rule">Encoding the rule instead of remembering it</h2>
<p>Rather than fix the one value and move on, the relationship goes into a test. First, the pairs that matter are declared as data next to the palette:</p>
<pre tabindex="0" data-lang="ts"><code><span class="k">export const</span> <span class="f">textOnSurface</span> = [
  { <span class="p">text</span>: <span class="s">"fg-primary"</span>, <span class="p">on</span>: <span class="s">"canvas"</span> },
  { <span class="p">text</span>: <span class="s">"fg-secondary"</span>, <span class="p">on</span>: <span class="s">"surface"</span> },
  { <span class="p">text</span>: <span class="s">"fg-muted"</span>, <span class="p">on</span>: <span class="s">"canvas"</span> },
  { <span class="p">text</span>: <span class="s">"fg-muted"</span>, <span class="p">on</span>: <span class="s">"surface"</span> },
  <span class="c">// ...</span>
] <span class="k">as const</span>;</code></pre>
<p>Then a parameterised test walks every pair in both themes and reports the measured ratio in the failure message:</p>
<pre tabindex="0" data-lang="ts"><code><span class="f">it</span>.<span class="f">each</span>(textOnSurface)(<span class="s">"$text on $on clears AA"</span>, ({ text, on }) =&gt; {
  <span class="k">const</span> ratio = <span class="f">contrastRatio</span>(scheme[text], scheme[on]);
  <span class="f">expect</span>(
    ratio,
    <span class="s">\`\${name}: \${text} (\${scheme[text]}) on \${on} measured \${ratio.<span class="f">toFixed</span>(<span class="n">2</span>)}:1\`</span>,
  ).<span class="f">toBeGreaterThanOrEqual</span>(<span class="n">4.5</span>);
});</code></pre>
<p>The message is the important part. A bare "expected 4.01 to be &gt;= 4.5" sends you hunting. Naming both roles and both hex values makes the failure self-explanatory a year later.</p>
<h2 id="proving-the-gate-works">Proving the gate works</h2>
<p>A passing test suite is weak evidence. A test that has never failed might be asserting nothing at all, and parameterised tests are especially prone to this because an empty input array passes silently.</p>
<p>So I broke it on purpose. Setting dark <code>fg-muted</code> back to <code>#737373</code> and re-running:</p>
<pre tabindex="0" data-lang="text"><code>AssertionError: dark: fg-muted (#737373) on canvas (#101010) measured 4.01:1
AssertionError: dark: fg-muted (#737373) on surface (#171717) measured 3.78:1
Tests  2 failed | 36 passed (38)</code></pre>
<p>Two failures, the right two, with the real numbers. Restoring the file returns all 38 to passing. Now the gate has been observed working, which is a different and much stronger claim than "the suite is green".</p>
<p>One detail on restoring: the copy came from a file I had put aside with <code>cp</code>, not from version control. The repository had no commits yet, so <code>git</code> held no copy of anything. A <code>git checkout -- &lt;path&gt;</code> at that moment would have thrown the work away rather than restored it.</p>
<h2 id="what-does-not-belong">What does not belong in the gate</h2>
<p>Borders are the interesting exception. A hairline separator at <code>#E5E5E5</code> on <code>#FAFAFA</code> measures about 1.2:1 and should stay that way, because it is decoration rather than a control boundary. Forcing 3:1 on every border produces the heavy, boxy look that the design is specifically trying to avoid.</p>
<p>So the palette carries two roles: <code>border</code> for separators, which is exempt, and <code>border-strong</code> for boundaries that identify a control, which is tested at 3:1. Getting that distinction into the token names is what lets the test be strict without making the design ugly.</p>
<blockquote><p>An accessibility rule you hold in your head protects only the screens you are looking at today.</p></blockquote>
`;

/* ?theme=dark|light for screenshots; otherwise the OS preference, then the in-page toggle. */
(function () {
  const q = new URLSearchParams(location.search).get("theme");
  if (q === "dark" || q === "light") document.documentElement.dataset.theme = q;
})();
window.toggleTheme = function () {
  const root = document.documentElement;
  const dark = root.dataset.theme
    ? root.dataset.theme === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
};
