import { unified } from "@astrojs/markdown-remark";
import svelte from "@astrojs/svelte";
import { defineConfig } from "astro/config";

import { monochromeDark, monochromeLight } from "./src/shiki-monochrome.js";
import { rehypeScrollableRegions } from "./src/rehype/scrollable-regions.js";

/** Lightning CSS encodes browser targets as (major << 16) | (minor << 8). */
const version = (major: number, minor = 0): number => (major << 16) | (minor << 8);

export default defineConfig({
  site: process.env["PUBLIC_SITE_URL"] ?? "http://localhost:4321",

  // The public reading path is prerendered: a cached article is plain HTML and
  // depends on no running service. Round 03 adds a server adapter for the
  // studio and API without moving the public path off static output.
  output: "static",

  integrations: [svelte()],

  build: {
    // Small stylesheets are inlined to remove a round trip on first paint;
    // larger ones stay external so they can be cached across pages.
    inlineStylesheets: "auto",
    format: "directory",
  },

  prefetch: { prefetchAll: false, defaultStrategy: "hover" },

  markdown: {
    // Astro 7 defaults to Satteri, its native Markdown pipeline. The
    // remark/rehype pipeline is opt-in via @astrojs/markdown-remark, and it
    // is what this project needs: the content engine is built on unified.
    processor: unified({
      rehypePlugins: [rehypeScrollableRegions],
    }),
    syntaxHighlight: "shiki",
    shikiConfig: {
      themes: { light: monochromeLight, dark: monochromeDark },
      defaultColor: false,
      wrap: false,
    },
  },

  vite: {
    css: {
      transformer: "lightningcss",
      lightningcss: {
        // Firefox gained native nesting in 117, so targeting 113 makes
        // Lightning CSS compile nesting away and ship a flat fallback.
        targets: {
          chrome: version(111),
          firefox: version(113),
          safari: version(16, 4),
          edge: version(111),
        },
      },
    },
    build: { cssMinify: "lightningcss" },

    // Opt-in hook for the dev-server benchmark. Vite 8 documents bundledDev
    // as highly experimental and notes that HMR boundaries are computed in
    // the browser rather than on the server, so it stays off by default.
    experimental: {
      bundledDev: process.env["BLOG_BUNDLED_DEV"] === "1",
    },
  },
});
