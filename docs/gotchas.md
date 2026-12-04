# Gotchas

## Better Auth in the server hook made every route answer 500

The `sv create` scaffold puts `handleBetterAuth` in `hooks.server.ts`, and it calls
`auth.api.getSession()` on **every** request. That reaches Drizzle, which reaches Neon, using
`DATABASE_URL`. A fresh scaffold leaves `DATABASE_URL` as the literal placeholder
`postgres://user:password@host:port/db-name`, so the connection throws and SvelteKit answers 500
for every page, including ones that never touch the database. The error does not reach the dev
server log, which only prints `500 GET /`, so it reads like a routing fault.

The blog is markdown on disk and needs neither auth nor a database, so the hook now runs
Paraglide only. `src/lib/server/auth.ts`, the Drizzle schema and the `/demo/better-auth` routes are
untouched on disk and still need a real database to work.

To restore it, set a real `DATABASE_URL` in `.env`, run `bun run db:push`, then put this back:

```ts
import { building } from '$app/env';
import { auth } from '#lib/server/auth.ts';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { sequence } from '@sveltejs/kit/hooks';

const handleBetterAuth: Handle = async ({ event, resolve }) => {
	const session = await auth.api.getSession({ headers: event.request.headers });
	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}
	return svelteKitHandler({ event, resolve, auth, building });
};

export const handle: Handle = sequence(handleParaglide, handleBetterAuth);
```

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
