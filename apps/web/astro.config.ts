import { unified } from "@astrojs/markdown-remark";
import svelte from "@astrojs/svelte";
import node from "@astrojs/node";
import vercel from "@astrojs/vercel";
import { defineConfig, envField } from "astro/config";
import Icons from "unplugin-icons/vite";

import { createHash } from "node:crypto";

import { labs } from "./integrations/labs.js";
import { LAYER_ORDER_CSS, NOSCRIPT_CSS, THEME_INIT_JS } from "./src/lib/inline-head.js";
import { AVATAR_HOSTS } from "./src/lib/identity.js";
import { syntaxDark, syntaxLight } from "./src/shiki-theme.js";
import { rehypeScrollableRegions } from "./src/rehype/scrollable-regions.js";

/** Lightning CSS encodes browser targets as (major << 16) | (minor << 8). */
const version = (major: number, minor = 0): number => (major << 16) | (minor << 8);

const sha256 = (text: string): `sha256-${string}` =>
  `sha256-${createHash("sha256").update(text, "utf8").digest("base64")}`;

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

  integrations: [svelte(), labs()],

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
      // "on" opens the email and password routes. Advertised only when mail also works.
      EMAIL_PASSWORD_SIGN_IN: envField.enum({
        values: ["on", "off"],
        context: "server",
        access: "secret",
        optional: true,
        default: "off",
      }),
      // Error tracking. Server only; unset means errors go to the function log alone.
      SENTRY_DSN: envField.string({ context: "server", access: "secret", optional: true }),
      // Comma-separated user ids allowed to hide and restore comments.
      MODERATOR_USER_IDS: envField.string({ context: "server", access: "secret", optional: true }),
      /*
       * First-party field Core Web Vitals. Off unless set to "on": the privacy
       * page has to describe the collection before it starts (runbook:
       * docs/runbooks/observability.md).
       */
      PUBLIC_WEB_VITALS: envField.enum({
        values: ["on", "off"],
        context: "client",
        access: "public",
        optional: true,
        default: "off",
      }),
    },
  },

  build: {
    // Small stylesheets are inlined to remove a round trip on first paint;
    // larger ones stay external so they can be cached across pages.
    inlineStylesheets: "auto",
    format: "directory",
  },

  prefetch: { prefetchAll: false, defaultStrategy: "hover" },

  security: {
    checkOrigin: true,
    /*
     * Hash-based, generated by Astro per page: every script and stylesheet
     * Astro emits is listed by its SHA-256, and nothing else runs. Delivered
     * as a <meta> element, because the pages are static files; that also
     * means it cannot be report-only, so the browser suite is the report-only
     * phase: every spec fails on any `securitypolicyviolation` event
     * (tests/e2e/fixtures.ts). `frame-ancestors` cannot be set from a <meta>, so
     * vercel.json sends it as a header alongside X-Frame-Options.
     *
     * The one relaxation is `style-src-attr 'unsafe-inline'`. Shiki colours
     * each token through a `style` attribute holding CSS variables, which no
     * hash can cover. It admits attributes only: no <style> element and no
     * script.
     */
    csp: {
      algorithm: "SHA-256",
      directives: [
        "default-src 'self'",
        `img-src 'self' data: ${AVATAR_HOSTS.map((host) => `https://${host}`).join(" ")}`,
        "font-src 'self'",
        "connect-src 'self'",
        "media-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "manifest-src 'self'",
        "worker-src 'self'",
      ],
      styleDirective: {
        resources: ["'self'", { resource: "'unsafe-inline'", kind: "attribute" }],
        hashes: [sha256(LAYER_ORDER_CSS), sha256(NOSCRIPT_CSS)],
      },
      scriptDirective: { resources: ["'self'"], hashes: [sha256(THEME_INIT_JS)] },
    },
  },

  markdown: {
    // Astro 7 defaults to Satteri, its native Markdown pipeline. The
    // remark/rehype pipeline is opt-in via @astrojs/markdown-remark, and it
    // is what this project needs: the content engine is built on unified.
    processor: unified({
      rehypePlugins: [rehypeScrollableRegions],
    }),
    syntaxHighlight: "shiki",
    shikiConfig: {
      themes: { light: syntaxLight, dark: syntaxDark },
      defaultColor: false,
      wrap: false,
    },
  },

  vite: {
    /*
     * Icons compile to Svelte components at build time, so a mark costs
     * the bytes of its own paths and nothing else. The data packages are
     * devDependencies: `@iconify-json/simple-icons` alone is 4.6 MB and
     * none of it reaches the browser.
     */
    plugins: [Icons({ compiler: "svelte" })],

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
