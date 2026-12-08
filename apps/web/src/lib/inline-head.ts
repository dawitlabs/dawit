import { dark, light } from "@blog/design-tokens";

/*
 * The only inline code in the document head, kept here as exact strings.
 *
 * Astro hashes the scripts and styles it bundles, but not `is:inline` ones, so
 * the Content Security Policy would block these. astro.config.ts hashes these
 * same strings into the policy, and BaseLayout renders them with `set:html`,
 * so the bytes that are hashed are the bytes that are sent. Changing one
 * changes its hash in the same build; tooling/checks/csp.mjs proves every
 * inline block on every page is covered.
 */

/** Layer order, pinned ahead of the first stylesheet. See docs/gotchas.md. */
export const LAYER_ORDER_CSS = "@layer tokens, reset, base, layout, components, utilities;";

/**
 * Hides the search trigger when scripting is off: it opens a dialog that
 * scripting drives. Rendered inside <noscript>, so it only ever applies then.
 */
export const NOSCRIPT_CSS = "[data-search-trigger]{display:none}";

/*
 * Applies a stored theme choice before first paint so the page does not flash
 * the other theme. With JavaScript off this never runs and the stylesheet
 * falls back to prefers-color-scheme, which is why the document sets no theme
 * attribute server-side.
 *
 * It also rewrites both theme-color tags, which are matched on the OS setting
 * that a stored choice overrides, so a phone's address bar does not flash the
 * other theme either. Storage can throw when cookies are blocked; the media
 * query covers that case.
 */
export const THEME_INIT_JS = `(()=>{try{const s=localStorage.getItem("theme");if(s==="light"||s==="dark"){document.documentElement.dataset.theme=s;const c=s==="dark"?${JSON.stringify(dark.canvas)}:${JSON.stringify(light.canvas)};for(const m of document.querySelectorAll('meta[name="theme-color"]'))m.setAttribute("content",c)}}catch{}})();`;
