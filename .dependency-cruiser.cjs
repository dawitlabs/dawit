/** Architecture boundary rules, enforced in CI by `pnpm deps:validate`. */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment: "Circular imports break incremental builds and make ownership unclear.",
      from: {},
      to: { circular: true },
    },
    {
      name: "no-app-to-app",
      severity: "error",
      comment: "Apps are independent deployment units. Shared behaviour belongs in packages/*.",
      from: { path: "^apps/([^/]+)/" },
      to: { path: "^apps/(?!$1)([^/]+)/" },
    },
    {
      name: "packages-must-not-import-apps",
      severity: "error",
      comment: "Dependencies point inward: packages are consumed by apps, never the reverse.",
      from: { path: "^packages/" },
      to: { path: "^apps/" },
    },
    {
      name: "design-tokens-is-a-leaf",
      severity: "error",
      comment:
        "design-tokens is the base of the design system and must depend on no workspace package.",
      from: { path: "^packages/design-tokens/" },
      to: { path: "^(packages|apps|services)/", pathNot: "^packages/design-tokens/" },
    },
    {
      name: "no-dev-deps-in-src",
      severity: "error",
      comment: "Production source must not reach into devDependencies.",
      from: { path: "^(apps|packages)/[^/]+/src/", pathNot: "\\.(test|spec)\\.(ts|js)$" },
      to: { dependencyTypes: ["npm-dev"] },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    /*
     * `.vercel` joins the list for the same reason `dist` is on it: it is
     * build output, not source. The adapter writes bundled vendor chunks
     * there, and cruising them reported ten circular-dependency errors inside
     * Better Auth's own bundle, which is neither this project's code nor
     * anything it can act on.
     */
    exclude: { path: "(node_modules|dist|\\.astro|\\.vercel|coverage|build)" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.base.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default"],
      extensions: [".ts", ".js", ".mjs", ".svelte"],
    },
    reporterOptions: { text: { highlightFocused: true } },
  },
};
