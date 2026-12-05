# System architecture

## Reading this document

Round 01 implemented a static publishing pipeline and nothing else. Every diagram below therefore
distinguishes two things, and the distinction is the point:

- **Solid lines and unshaded nodes**: exists and is verified in this repository today.
- **Dashed lines and nodes marked `(planned)`**: designed, scheduled to a round, not built.

Treating a planned box as an implemented one is how an architecture document becomes a lie, so the
legend is enforced in every diagram here.

## The governing constraint

One rule outranks every other decision in this system:

> A cached article must render without the search engine, event broker, analytics pipeline, durable
> execution engine, authorization service, cache, or database being available.

Today that rule holds absolutely, because a published article is a file. The design work in later
rounds is about keeping it true as services arrive, not about re-earning it afterwards.

## Diagram 1: C4 system context

```mermaid
flowchart TB
    reader["Public reader<br/>no account"]
    member["Registered reader<br/>(planned)"]
    publisher["Publisher / administrator<br/>Dawit"]

    subgraph platform["dawit.dev platform"]
        site["Public publishing site<br/>Astro 7 + Svelte 5"]
        studio["Publishing studio<br/>(planned)"]
    end

    cdn["CDN<br/>(planned)"]
    oauth["Google / GitHub OAuth<br/>(planned)"]
    email["Transactional email<br/>(planned)"]
    r2["Object storage<br/>(planned)"]

    reader --> cdn
    cdn --> site
    publisher --> site
    member -.-> site
    publisher -.-> studio
    studio -.-> r2
    studio -.-> email
    member -.-> oauth

    classDef planned stroke-dasharray: 5 5
    class member,studio,cdn,oauth,email,r2 planned
```

Round 01 reality: the publisher writes Markdown, the build produces HTML, a reader reads it. There is
no account system, no studio and no CDN yet.

## Diagram 2: C4 container architecture

```mermaid
flowchart TB
    subgraph built["Built today"]
        web["apps/web<br/>Astro 7 static output<br/>5 pages, 15.46 kB JS gzip"]
        tokens["packages/design-tokens<br/>token source + CSS generator"]
    end

    subgraph planned["Planned containers"]
        api["apps/api<br/>Hono + Effect + oRPC<br/>(Round 03)"]
        studio2["apps/studio<br/>Svelte publishing studio<br/>(Round 06)"]
        edge["apps/edge<br/>Workers + Durable Objects<br/>(Round 12)"]
        pg[("PostgreSQL<br/>authoritative store<br/>(Round 04)")]
        electric["Electric<br/>partial sync<br/>(Round 07)"]
        nats["NATS JetStream<br/>(Round 08)"]
        restate["Restate<br/>durable execution<br/>(Round 09)"]
        searchsvc["services/search<br/>Rust + Tantivy<br/>(Round 11)"]
        dragonfly[("Dragonfly<br/>cache + rate limits<br/>(Round 15)")]
        fga["OpenFGA<br/>(Round 05)"]
    end

    tokens --> web
    web -.-> api
    studio2 -.-> api
    api -.-> pg
    api -.-> fga
    api -.-> dragonfly
    pg -.-> electric
    electric -.-> studio2
    api -.-> nats
    nats -.-> restate
    restate -.-> searchsvc
    restate -.-> pg
    edge -.-> api

    classDef p stroke-dasharray: 5 5
    class api,studio2,edge,pg,electric,nats,restate,searchsvc,dragonfly,fga p
```

`packages/design-tokens` and `apps/web` are the only two workspace packages that exist. Packages are
created when they acquire a responsibility, not to match a folder diagram.

## Diagram 3: Application component architecture, as built

```mermaid
flowchart LR
    subgraph content["Content"]
        md["src/content/articles/*.md"]
        schema["content.config.ts<br/>zod frontmatter schema"]
    end

    subgraph pipeline["Build pipeline"]
        unified["unified processor<br/>@astrojs/markdown-remark"]
        rehype["rehypeScrollableRegions<br/>local plugin"]
        shiki["Shiki<br/>dual monochrome themes"]
        lcss["Lightning CSS<br/>nesting downlevel + minify"]
        rolldown["Rolldown 1.3.4<br/>via Vite 8"]
    end

    subgraph output["Static output"]
        html["5 HTML pages"]
        css["CSS 3.94 kB gzip"]
        js["JS 15.46 kB gzip"]
        rss["rss.xml"]
    end

    md --> schema --> unified --> rehype --> shiki --> html
    lcss --> css
    rolldown --> js
    md --> rss
```

Every arrow in this diagram runs on every build and is covered by a passing assertion.

## Diagram 4: Public article request path

```mermaid
sequenceDiagram
    participant R as Reader
    participant CDN as CDN (planned)
    participant O as Origin / static host
    R->>CDN: GET /writing/vite-8-ships-rolldown/
    alt cached
        CDN-->>R: 200 HTML (no origin contact)
    else cold
        CDN->>O: GET same path
        O-->>CDN: 200 static HTML
        CDN-->>R: 200 HTML
    end
    R->>R: Parse HTML, render article
    Note over R: Article is fully readable here.<br/>917 words asserted present with JS disabled.
    R->>CDN: GET /_astro/*.css, /fonts/Geist-Variable.woff2
    R->>CDN: GET /_astro/ThemeToggle.js (15.46 kB total gzip)
    R->>R: Theme toggle hydrates (enhancement only)
```

The ordering is the architecture: text is readable before any JavaScript is requested, and the only
JavaScript on the page is an enhancement whose absence costs a feature, not the content.

## Diagram 20: Dependency relationships and enforced boundaries

```mermaid
flowchart TB
    subgraph apps["apps/"]
        web["@blog/web"]
    end
    subgraph pkgs["packages/"]
        dt["@blog/design-tokens"]
    end
    root["root tooling<br/>oxlint, knip, depcruise,<br/>size-limit, playwright"]

    dt --> web
    root -. gates .-> web
    root -. gates .-> dt

    note["Enforced by .dependency-cruiser.cjs:<br/>no circular imports<br/>no app to app imports<br/>packages must not import apps<br/>design-tokens is a leaf<br/>no devDependencies in src"]
```

These five rules are machine-checked, not conventions: `pnpm deps:validate` cruised 16 modules with
zero violations. Dependencies point inward, and `design-tokens` depends on no workspace package, which
is what lets it be the base of the design system.
