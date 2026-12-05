# Security architecture

Authorization is enforced on the server. A hidden control is a UI affordance, never a security
boundary, and any check that exists only in a Svelte component does not exist.

## Round 01 security posture, honestly

The public site is static HTML with no server, no database, no sessions, no user input and no secrets.
Its genuine attack surface today is: supply chain, content injection through the Markdown pipeline,
and whatever the eventual host adds.

That is worth stating plainly rather than claiming hardening that has not been built. What was
actually done this round:

| Measure                             | Status                                                                             |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| No secrets in the repository        | Verified: `.env` is git-ignored, `.env.example` holds only placeholder keys        |
| Dependency surface reduced          | `geist` removed, which also removed Next 16.5.0, React and React DOM               |
| Peer auto-install disabled          | `auto-install-peers=false`, so dependencies cannot arrive silently                 |
| Lockfile committed                  | `pnpm-lock.yaml` pins the full tree                                                |
| Drafts cannot be served             | Filtered out of static output; no route exists to leave unguarded                  |
| Content sanitization                | Not yet needed: all Markdown is first-party. Required before any third-party input |
| Rendered output is first-party only | No third-party script, font, analytics or CDN on the page                          |

## What is deliberately not claimed

No penetration test, dependency vulnerability scan, CSP, rate limiting or authorization check has been
implemented or run. OSV Scanner is in the matrix as `RESEARCHED` and is not installed. None of the
protections listed in the threat model are active, because the components they protect do not exist.

## Diagram 19: Trust boundaries

```mermaid
flowchart TB
    subgraph untrusted["Untrusted"]
        reader["Reader browser"]
        attacker["Unauthenticated client"]
    end

    subgraph edge["Edge (planned)"]
        cdn["CDN cache"]
        worker["Worker: Turnstile, rate limit"]
    end

    subgraph trusted["Trusted server (planned)"]
        api["API: validates every input"]
        authz["OpenFGA check"]
        db[("PostgreSQL")]
    end

    subgraph buildtime["Build time, trusted today"]
        md["First-party Markdown"]
        build["Astro build"]
        static["Static HTML"]
    end

    md --> build --> static
    static --> cdn
    reader --> cdn
    attacker --> cdn
    cdn --> worker
    worker -.-> api
    api -.-> authz
    authz -.-> db

    b1["Boundary 1: anything from a browser is hostile<br/>until validated server-side"]
    b2["Boundary 2: a cached public response must never<br/>contain a private one. Vary and cache keys<br/>are the control"]
    b3["Boundary 3: the build is trusted only because its<br/>input is first-party. The moment content is<br/>accepted from anyone else, sanitization<br/>becomes mandatory"]

    classDef p stroke-dasharray: 5 5
    class worker,api,authz,db p
```

Boundary 3 is the one specific to a publishing platform, and it is the one most easily forgotten:
the build pipeline currently trusts its input because the only author is the owner. Comment rendering,
Markdown import or any third-party content changes that, and `rehype-sanitize` becomes load-bearing.

## Diagram 5: Authentication flow (planned, Round 05)

```mermaid
sequenceDiagram
    participant U as Reader
    participant W as Site
    participant A as Better Auth
    participant G as Google / GitHub
    participant P as PostgreSQL

    U->>W: sign in
    W->>A: start OAuth, state + PKCE
    A-->>U: redirect to provider
    U->>G: authenticate
    G-->>A: callback with code + state
    A->>A: verify state, consume single-use code
    A->>G: exchange code for tokens
    A->>P: find or link account by verified provider id
    Note over A,P: Linking requires a verified email from<br/>the provider. Linking on an unverified<br/>address is the account-takeover path.
    A->>A: issue a NEW session id
    Note over A: Rotating the id on login is what<br/>prevents session fixation.
    A-->>U: Set-Cookie: HttpOnly, Secure,<br/>SameSite=Lax, __Host- prefix
```

Three failure modes get explicit attention because each has produced real breaches elsewhere: OAuth
account linking on an unverified email, session fixation from reusing a pre-login session id, and
cookie scope allowing a subdomain to read a session.

## Diagram 14: Authorization evaluation (planned, Round 05)

```mermaid
flowchart TB
    req["Request: subject, action, resource"] --> route["Route guard: is there a session?"]
    route -->|no| deny1["401"]
    route -->|yes| own["Resolve the resource server-side<br/>from its own id, never a client-sent owner"]
    own --> check["OpenFGA check(subject, relation, object)"]
    check -->|deny| deny2["403, no detail leaked"]
    check -->|allow| rate["Rate limit by subject and route"]
    rate -->|exceeded| deny3["429"]
    rate -->|ok| handler["Handler"]
    handler --> audit["Append to the audit log<br/>for administrative actions"]

    note["Every new route answers three questions before merge:<br/>is it authenticated, is ownership checked server-side,<br/>is it rate limited. A missing answer blocks the route."]
```

The ownership step is deliberately separated from the authorization step. Trusting a client-supplied
owner id and then asking whether that owner may act is how IDOR survives an authorization system.

## Required for every security-sensitive feature

A negative test. Not a test that the permitted case works, but one proving the forbidden case is
rejected: the wrong user, the absent session, the expired token, the other tenant's id, the replayed
request. A feature without one is not finished, and security is never weakened to make a test pass.
