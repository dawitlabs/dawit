# Deployment architecture

Nothing is deployed. No hosting account is configured, no domain has been registered or modified, and
no paid resource exists. This document records the intended topology and the conditions that must be
met before anything is published.

## Authorization gates

These are hard gates, not preferences:

| Action                             | Requires                                                            |
| ---------------------------------- | ------------------------------------------------------------------- |
| Register or modify `dawit.dev`     | Explicit authorization. Not done, not attempted                     |
| Provision any paid resource        | Explicit authorization, with the price read from the provider first |
| Deploy to production               | Explicit authorization. Never automatic                             |
| Run a migration against production | Explicit confirmation, and a rollback path                          |
| Provision GPU inference            | Explicit authorization                                              |

An important finding on the domain: an earlier audit established that `dawit.dev` already resolves and
is attached to an existing project, and that `blog.dawit.dev` resolved via CNAME to a different target
serving a complete blog. **The first task of any deployment round is to determine what currently
serves that hostname**, not to assume it is available. Overwriting a live DNS record would be a
destructive change to something already running.

## Diagram 17: Deployment topology (intended)

```mermaid
flowchart TB
    subgraph edge["Edge"]
        cdn["CDN: static assets, cached HTML"]
        wrk["Worker: rate limiting, bot defence, redirects"]
        do["Durable Objects: presence, live preview"]
    end

    subgraph origin["Origin"]
        static["Prerendered site"]
        api["API: Hono + Effect"]
    end

    subgraph stateful["Stateful services"]
        pg[("PostgreSQL + PITR")]
        obj[("Object storage: media, Parquet")]
        srch["Search service"]
        broker["NATS JetStream"]
        wf["Restate"]
    end

    cdn --> static
    wrk --> api
    api --> pg
    api --> obj
    api --> srch
    api --> broker
    broker --> wf
    do --> api

    classDef p stroke-dasharray: 5 5
    class cdn,wrk,do,static,api,pg,obj,srch,broker,wf p
```

Every node is dashed. None of it exists.

## Diagram 16: Edge request handling (intended)

```mermaid
flowchart TB
    r["Request"] --> type{"Path"}
    type -->|"static asset"| hit["Immutable cache, hashed filename, 1 year"]
    type -->|"article HTML"| artcache{"Cached and fresh?"}
    type -->|"/api/*"| worker["Worker"]

    artcache -->|yes| serve["Serve from edge"]
    artcache -->|no| revalidate["Fetch from origin, cache by tag"]

    worker --> bot{"Bot signals?"}
    bot -->|suspicious| challenge["Challenge"]
    bot -->|ok| rl{"Within rate limit?"}
    rl -->|no| tooMany["429 with Retry-After"]
    rl -->|yes| fwd["Forward to API"]

    note["Authenticated responses are never edge-cached.<br/>Cache keys must not include a session cookie,<br/>which is how a private response ends up in a<br/>shared cache."]
```

Astro's build already produces the two cache classes this depends on: hashed immutable assets under
`/_astro/` and HTML that must be revalidated. `inlineStylesheets: "auto"` means the critical CSS for
small pages ships inside the HTML, so the first paint needs no second request.

## Quality gates before any deploy

Already implemented and passing locally. They are the gate, and their exit codes are what is checked,
never grepped output:

```
pnpm lint          oxlint, exit 0
pnpm fmt:check     oxfmt, exit 0
pnpm typecheck     tsc + astro check + svelte-check, 0 errors
pnpm build         astro build, exit 0
pnpm test          vitest, 44 passed
pnpm size          size-limit, 15.46 kB JS / 3.98 kB CSS
pnpm deps:validate dependency-cruiser, 0 violations
pnpm knip          knip, 0 unused
pnpm test:e2e      playwright, 33 passed
```

`pnpm verify` chains all nine with `&&`, so a failure anywhere stops the chain and the exit
code is the gate.

CI will run these on pull requests when a remote exists. There is no remote and no CI workflow yet,
because writing a workflow file for a repository that has never had a commit is writing fiction.

## Environment configuration

`PUBLIC_SITE_URL` is the only variable, used for canonical URLs and the RSS feed. It defaults to
`http://localhost:4321`. `.env.example` documents it; `.env` is git-ignored and contains no secrets
because there is nothing yet to hold a secret for.

When secrets do arrive, the rule from the lessons file applies: never `source` an env file to read one
value, because the shell executes values containing spaces and leaks fragments of live secrets into
the terminal. Grep the single key, or hand the file to the runtime.
