# 0007. Run svelte-check alongside astro check

Date: 2026-12-05. Status: accepted.

## Context

`astro check` is Astro's type checker and was the project's only type gate. It reported
`0 errors, 0 warnings`.

## Decision

`apps/web`'s typecheck script runs `astro check && svelte-check --fail-on-warnings`.

## Consequences

The reason is a measured hole, not a preference. A deliberate type error was injected into
`ThemeToggle.svelte`:

```ts
const bad: Theme = 42;
```

`astro check` exited **0**. It does not type-check `.svelte` files. `svelte-check` caught it
immediately with `Type '42' is not assignable to type 'Theme'`, and after the error was removed
reported `726 files, 0 errors`.

Every line of Svelte in the project was unchecked while a green gate reported success. Since all
interactive behaviour will live in Svelte, that hole would have grown with the codebase.

Two process lessons came out of this. A gate nobody has watched fail is not a gate: this was found by
breaking the thing the gate watches. And restoring the file needed care, because after `cd apps/web` a
plain `cd ..` landed in `apps/`, so a relative `cp` restore silently failed and left the injected
error in place. The restore was redone with absolute paths and verified byte-identical.
