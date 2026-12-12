import { unified } from "@astrojs/markdown-remark";
import react from "@astrojs/react";
import svelte from "@astrojs/svelte";
import node from "@astrojs/node";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, envField } from "astro/config";
import icons from "unplugin-icons/vite";

import { syntaxDark, syntaxLight } from "./src/shiki-theme.js";
import { rehypeDiagrams } from "./src/rehype/diagrams.js";
import { rehypeLinkIcons } from "./src/rehype/link-icons.js";
import { rehypeScrollableRegions } from "./src/rehype/scrollable-regions.js";

/** Lightning CSS encodes browser targets as (major << 16) | (minor << 8). */
const version = (major: number, minor = 0): number => (major << 16) | (minor << 8);

export default defineConfig({
  site: process.env["PUBLIC_SITE_URL"] ?? "http://localhost:4321",

  /*
   * Still static. Every page a reader reads is prerendered, so an article is
   * plain HTML that depends on no running service and survives the database
   * being down. The adapter exists for the handful of routes that opt out
   * with `export const prerender = false`: the auth handler and the
   * participation API. Moving the whole site to server rendering to gain a
   * comment box would trade the thing the site is for.
   */
  output: "static",

  /*
   * Vercel in production, Node for `astro preview`.
   *
   * The Vercel adapter writes the Build Output API directory, which
   * `astro preview` cannot serve, so with it in place there is no way to run
   * the browser suite against a real build: the whole suite failed with
   * "preview server stopped responding". The pages, styles and client
   * JavaScript are produced by the same Vite and Lightning CSS pipeline
   * either way, so the suite still tests the minified output that the dev
   * server does not produce, which is where the folded `animation` shorthand
   * went undetected twice. Only the server entrypoint differs.
   */
  adapter: process.env["PREVIEW_ADAPTER"] === "node" ? node({ mode: "standalone" }) : vercel(),

  /*
   * React exists for the vendored Liquid Glass components: the /glass/ lab and
   * the newsletter box at the end of an article. `include` keeps its JSX
   * transform to those folders, so nothing else is compiled as React.
   */
  integrations: [
    svelte(),
    react({
      include: [
        "**/components/liquid-glass/**",
        "**/components/glass-lab/**",
        "**/components/newsletter/**",
        "**/components/comments/*.tsx",
      ],
    }),
  ],

  /*
   * A Content-Security-Policy with a hash for every script and stylesheet
   * Astro emits, so a script that reaches a page any other way does not run.
   * Inline style attributes are allowed: the feed and studio set custom
   * properties through them, and a style attribute cannot run code.
   */
  security: {
    csp: {
      styleDirective: {
        resources: ["'self'", { resource: "'unsafe-inline'", kind: "attribute" }],
      },
    },
  },

  /*
   * Typed and validated at startup rather than read from `process.env` at the
   * point of use. Every one of these is optional, because the reading path has
   * to build and deploy without any of them: a missing `DATABASE_URL` turns
   * participation off and renders no comment UI at all, rather than failing
   * the build or shipping a form that posts nowhere.
   */
  env: {
    schema: {
      PUBLIC_SITE_URL: envField.string({ context: "client", access: "public", optional: true }),
      DATABASE_URL: envField.string({ context: "server", access: "secret", optional: true }),
      BETTER_AUTH_SECRET: envField.string({ context: "server", access: "secret", optional: true }),
      BETTER_AUTH_URL: envField.string({ context: "server", access: "secret", optional: true }),
      GITHUB_CLIENT_ID: envField.string({ context: "server", access: "secret", optional: true }),
      GITHUB_CLIENT_SECRET: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      GOOGLE_CLIENT_ID: envField.string({ context: "server", access: "secret", optional: true }),
      GOOGLE_CLIENT_SECRET: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      RESEND_API_KEY: envField.string({ context: "server", access: "secret", optional: true }),
      MAIL_FROM_ADDRESS: envField.string({ context: "server", access: "public", optional: true }),
      RESEND_AUDIENCE_ID: envField.string({ context: "server", access: "secret", optional: true }),
      ADMIN_EMAILS: envField.string({ context: "server", access: "secret", optional: true }),
      GITHUB_CONTENT_TOKEN: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      GITHUB_CONTENT_BRANCH: envField.string({
        context: "server",
        access: "public",
        optional: true,
      }),
      R2_ACCOUNT_ID: envField.string({ context: "server", access: "secret", optional: true }),
      R2_ACCESS_KEY_ID: envField.string({ context: "server", access: "secret", optional: true }),
      R2_SECRET_ACCESS_KEY: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      R2_BUCKET: envField.string({ context: "server", access: "secret", optional: true }),
      R2_PUBLIC_URL: envField.string({ context: "server", access: "secret", optional: true }),
    },
  },

  build: {
    // Small stylesheets are inlined to remove a round trip on first paint;
    // larger ones stay external so they can be cached across pages.
    inlineStylesheets: "auto",
    format: "directory",
  },

  prefetch: { prefetchAll: true, defaultStrategy: "hover" },

  markdown: {
    // Astro 7 defaults to Satteri, its native Markdown pipeline. The
    // remark/rehype pipeline is opt-in via @astrojs/markdown-remark, and it
    // is what this project needs: the content engine is built on unified.
    processor: unified({
      rehypePlugins: [rehypeDiagrams, rehypeScrollableRegions, rehypeLinkIcons],
    }),
    /* Excluded languages reach the plugins as plain code blocks; a diagram is drawn, not coloured. */
    syntaxHighlight: { type: "shiki", excludeLangs: ["math", "diagram"] },
    shikiConfig: {
      themes: { light: syntaxLight, dark: syntaxDark },
      defaultColor: false,
      wrap: false,
    },
  },

  vite: {
    // Tailwind runs only on stylesheets that import it, which is the /glass/ lab's alone.
    plugins: [icons({ compiler: "svelte" }), tailwindcss()],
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
    build: {
      cssMinify: "lightningcss",
      /*
       * Scripts always ship as files. After a client-side navigation the
       * router waits for a page's inline module scripts by appending a
       * `data:` script, which this site's CSP blocks; with no inline module
       * scripts it never needs to. Other assets keep Vite's 4 kB default.
       */
      assetsInlineLimit: (file: string) => (file.endsWith(".js") ? false : undefined),
    },

    // Opt-in hook for the dev-server benchmark. Vite 8 documents bundledDev
    // as highly experimental and notes that HMR boundaries are computed in
    // the browser rather than on the server, so it stays off by default.
    experimental: {
      bundledDev: process.env["BLOG_BUNDLED_DEV"] === "1",
    },
  },
});
