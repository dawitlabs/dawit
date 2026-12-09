import { cpSync, existsSync, globSync, readFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

import type { AstroIntegration } from "astro";

const LABS = new URL("../src/labs/", import.meta.url);
const PUBLIC = fileURLToPath(new URL("./public/", LABS));

const TYPES: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

/**
 * The rejected design prototypes (`/studio/`) and the motion library lab
 * (`/motion/`): pages in `src/labs/`, their static files in
 * `src/labs/public/`.
 *
 * Routed only for `astro dev` or a build run with `BLOG_LABS=1`. A production
 * build does not contain them at all, which is the only exclusion a crawler,
 * a cache or a curious reader cannot get around; robots.txt and noindex only
 * ask. `tooling/checks/production-output.mjs` proves it on every build.
 */
export function labs(): AstroIntegration {
  let enabled = false;

  return {
    name: "blog-labs",
    hooks: {
      "astro:config:setup": ({ command, injectRoute }) => {
        enabled = command === "dev" || process.env["BLOG_LABS"] === "1";
        if (!enabled) return;

        for (const file of globSync("**/*.astro", { cwd: fileURLToPath(LABS) })) {
          const route = file.replace(/(^|\/)index\.astro$/, "").replace(/\.astro$/, "");
          injectRoute({
            pattern: `/${route}`,
            entrypoint: new URL(file, LABS),
            prerender: true,
          });
        }
      },

      "astro:server:setup": ({ server }) => {
        if (!enabled) return;
        server.middlewares.use((request, response, next) => {
          const path = normalize(decodeURIComponent((request.url ?? "").split("?")[0] ?? ""));
          const file = join(PUBLIC, path);
          if (!path.startsWith("/studio/") || !file.startsWith(PUBLIC) || !existsSync(file)) {
            next();
            return;
          }
          response.setHeader("content-type", TYPES[extname(file)] ?? "application/octet-stream");
          response.end(readFileSync(file));
        });
      },

      "astro:build:done": ({ dir }) => {
        if (enabled) cpSync(PUBLIC, fileURLToPath(dir), { recursive: true });
      },
    },
  };
}
