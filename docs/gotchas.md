# Gotchas

## Better Auth and the database are gone, and why

The `sv create` scaffold put `handleBetterAuth` in `hooks.server.ts`, where it called
`auth.api.getSession()` on **every** request. That reaches Drizzle, which reaches Neon, using
`DATABASE_URL`. A fresh scaffold leaves that variable unset, so the connection threw and SvelteKit
answered 500 for every page, including ones that never touch a database. The error never reached
the dev server log, which printed only `500 GET /`, so it read like a routing fault.

The hook was cut back to Paraglide only, which left `src/lib/server/auth.ts`, the Drizzle schema
and the `/demo/better-auth` routes on disk as dead code. Those routes still imported the database
client, so they threw on import and 500'd for anyone who found the URL, and `robots.txt` allows
every path. On 2026-12-04 they were deleted, along with `src/lib/server/`, `src/env.ts`,
`drizzle.config.ts`, `.env.example`, the `db:*` and `auth:schema` scripts, and five packages:
`better-auth`, `auth`, `drizzle-orm`, `drizzle-kit` and `@neondatabase/serverless`.

The blog is markdown on disk. It needs no database, and now it declares no environment variables
at all, so there is nothing to configure on a host and no secret to leak.

To add auth back, run `bun x sv add better-auth drizzle` rather than rebuilding it by hand: that
regenerates `src/env.ts`, the adapter wiring and the schema in the shapes the current versions
expect. Then keep the session lookup out of the global hook, and read it per route instead.

## Posts are `.svx`, not `.md`

`mdsvex` is configured in `vite.config.ts` without an `extensions` option, and its default is
`['.svx']`. A post saved as `.md` is served as a plain file and never compiled. To allow both, pass
`mdsvex({ extensions: ['.svx', '.md'] })`.

Reading time comes from `@mdsvex/plugin-page-data`, which exposes it as `plugin_data.page.minutes`
on each compiled document. Frontmatter stays untouched on `metadata`.

## `storybook tools test run` cannot start Vitest

`@storybook/addon-vitest` is listed in `package.json` and in `.storybook/main.ts`, but the Vitest
half was never set up: there is no `.storybook/vitest.setup.ts`, and `vite.config.ts` defines only
the `client` and `server` test projects, with no Storybook one. The command fails with a bare
`Error: Failed to start Vitest` and no further detail.

Story files still type-check through `bun run check`, and the components render in the Storybook UI.
Wiring the runner means adding a third project to `test.projects` in `vite.config.ts` using
`@storybook/addon-vitest/vitest-plugin` plus a setup file.

## Storybook does not load `src/app.html`

Fonts linked in `app.html` therefore do not reach stories. `.storybook/preview-head.html` carries
the same Newsreader and Inter links, and `.storybook/preview.ts` imports `src/routes/layout.css`,
so a story renders in the real design rather than in Times New Roman.

## Stopping `bun run dev` can orphan Vite and leave the port held

`bun run dev` spawns `vite` as a child. Killing the `bun` wrapper does not always take the child
with it: Vite keeps running, keeps port 5173, and the next `bun run dev` dies with
`Found another Vite dev process for this project at http://localhost:5173/ (PID …)` from the
`vite:command-lock` plugin, even though the HTTP server is still answering normally.

Find the PID in that error message and kill it directly rather than by command pattern, because a
`pkill -f vite` run from a shell whose own command line contains `vite` matches itself. If the
advisory lock at `node_modules/.vite/lock` ever outlives the process, `--bypass-lock` skips the
check. I did not confirm whether that file clears itself on a clean exit.

## `eslint-plugin-storybook` cannot be enabled under ESLint 10

The scaffold imported it in `eslint.config.js` and never added it to the config array, so the
import sat unused and `eslint .` failed on its own `no-unused-vars` rule. Spreading
`storybook.configs['flat/recommended']` fixes the lint error and replaces it with a `svelte-check`
error: the plugin's `RuleModule` type is not assignable to ESLint 10's `RuleDefinition`, because
its `create(context)` signature expects the old `RuleContext`. The rules run correctly; only the
types disagree.

Enabling it therefore costs a `@ts-expect-error` in `eslint.config.js`. With one real story file
and no play functions, the fifteen rules buy nothing yet, so the import is removed instead. Put it
back with a suppression, or when upstream types catch up, if play functions start appearing.

## TypeScript `include` ignores a dot-prefixed directory

`"include": [".storybook"]` resolves to zero files: TypeScript's glob expansion skips path
segments beginning with a dot. `tsc --showConfig` lists the directory in `include` and no
`.storybook` file in `files`, so it looks like it worked. ESLint's `projectService` then reports
`was not found by the project service` for `.storybook/main.ts` and `.storybook/preview.ts`.

`".storybook/*.ts"` matches. An explicit extension glob is the fix for any dotted directory.
