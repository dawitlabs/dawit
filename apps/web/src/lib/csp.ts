import { createHash } from "node:crypto";

/**
 * The CSP source for an inline block's exact text.
 *
 * Astro hashes the scripts and styles it bundles, but not `is:inline` or
 * `set:html` blocks, so a component rendering one registers its hash through
 * `Astro.csp` from the same string it renders. Hashing the rendered string
 * rather than pasting a hash keeps the two from drifting apart.
 */
export const cspHash = (content: string): `sha256-${string}` =>
  `sha256-${createHash("sha256").update(content).digest("base64")}`;
