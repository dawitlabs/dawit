# Security architecture

Authorization is enforced on the server. A hidden control is a UI affordance, never a security
boundary, and any check that exists only in a Svelte component does not exist.

Rewritten 2026-12-08 (R01) to describe the site that exists. The Round 01 version described a static
site with no server, no database and no user input; that stopped being true on 2026-12-06 when
accounts and comments shipped (`7d1f79d`).

## What runs

| Part                                                                                                       | What it is                                                                                    |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Articles, index, tags, about, legal                                                                        | Prerendered HTML on Vercel's CDN. No server code runs for them                                |
| `/api/auth/*`                                                                                              | Better Auth 1.7.29: GitHub and Google OAuth; email and password off unless explicitly enabled |
| `/api/comments`, `reactions`, `library`, `preferences`, `moderation`, `account/delete`, `vitals`, `health` | Astro on-demand endpoints in Vercel Functions (Node)                                          |
| `/account/`                                                                                                | Server-rendered per request, never cached                                                     |
| Data                                                                                                       | Neon Postgres through `pg` and Drizzle; the only store                                        |

## Trust boundaries

```mermaid
flowchart TB
    subgraph untrusted["Untrusted"]
        reader["Reader browser"]
        attacker["Any other client"]
    end

    subgraph edge["Vercel edge"]
        cdn["CDN: prerendered pages<br/>HSTS, nosniff, XFO DENY,<br/>frame-ancestors 'none'"]
    end

    subgraph fn["Vercel Function (Node)"]
        mw["Middleware: request id,<br/>cross-origin write refusal,<br/>body cap, error boundary"]
        auth["Better Auth<br/>origin check, DB-backed rate limit"]
        api["API handlers<br/>zod at the boundary,<br/>session identity, quotas"]
    end

    db[("Neon Postgres<br/>constraints carry the invariants")]
    gh["GitHub / Google OAuth"]
    mail["Resend (not configured)"]
    sentry["Sentry (prepared, off)"]

    reader --> cdn
    attacker --> cdn
    cdn --> mw
    mw --> auth
    mw --> api
    auth --> db
    api --> db
    auth <--> gh
    api -.-> mail
    api -.-> sentry
```

1. **Browser to function.** Everything from a browser is hostile until validated server-side.
2. **Shared cache to private response.** Every response that varies by reader sends
   `Cache-Control: private, no-store`; prerendered pages carry no reader data at all.
3. **User content to other readers.** Comments are Markdown rendered through a sanitizing allowlist
   on write, names are normalised, and avatars are limited to two provider hosts, so nothing one
   reader writes can run, track or impersonate in another reader's browser.
4. **Build to readers.** The build trusts its input because the only author is the owner. The design
   labs are excluded from production builds (`pnpm check:output`).

## Controls, and where each one is enforced

| Concern                    | Control                                                                                                                                                                                                                                                                | Where                                                    | Tested by                                                                                |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Identity                   | Taken from the session cookie on every request, never from a body or query                                                                                                                                                                                             | `participation.ts` `getViewer`                           | e2e `participation.spec.ts`                                                              |
| Session cookie             | `HttpOnly`, `Secure` on HTTPS (`__Secure-` prefix), `SameSite=Lax`, 30-day session, 5-minute signed cookie cache                                                                                                                                                       | `auth.ts`                                                | e2e sign-in flows                                                                        |
| Deleted or stale accounts  | Every write re-reads the user row; a deleted account's cached cookie cannot write                                                                                                                                                                                      | `authorizeWrite`                                         | e2e `hardening.spec.ts` (deletion)                                                       |
| Cross-site writes          | (1) middleware refuses an unsafe method with a foreign or `null` Origin, or `Sec-Fetch-Site: cross-site`; (2) Better Auth's origin check on its routes; (3) Astro `checkOrigin` for form content types; (4) `SameSite=Lax`                                             | `middleware.ts`, `http.ts`, `auth.ts`, `astro.config.ts` | unit `http.test.ts`, e2e cross-origin POST                                               |
| Input                      | zod `strictObject` at every route: unknown fields, malformed JSON and bad slugs are 400                                                                                                                                                                                | each route                                               | e2e `hardening.spec.ts`                                                                  |
| Body size                  | 32 KB for every API body, enforced on declared length and on bytes actually read (chunked included); 2 KB for vitals; 1 KB for forms                                                                                                                                   | `http.ts`                                                | unit, e2e (40 KB comment, 413)                                                           |
| Ownership                  | Author id in the `WHERE` clause of every delete; a miss is 404 either way                                                                                                                                                                                              | `comments.ts`                                            | e2e cross-user delete                                                                    |
| Cross-article replies      | Parent must be visible and on the same article                                                                                                                                                                                                                         | `createComment`                                          | DB test, e2e                                                                             |
| Stored XSS                 | `rehype-sanitize` allowlist on write; heading ids stripped so a comment cannot hijack an article anchor                                                                                                                                                                | `comments.ts`                                            | unit, e2e XSS spec                                                                       |
| Content Security Policy    | Hash-based, per page: `default-src 'self'`, no `unsafe-inline` or `unsafe-eval` for scripts or styles, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, images from self and two avatar hosts. One relaxation: `style-src-attr 'unsafe-inline'` for Shiki | `astro.config.ts`, `inline-head.ts`, `vercel.json`       | `pnpm check:csp`, every e2e spec fails on a violation, injected-script fixture           |
| Avatars and names          | HTTPS, exact hosts `avatars.githubusercontent.com` and `lh3.googleusercontent.com`; names NFC, control and bidi-override characters removed, 64 graphemes                                                                                                              | `identity.ts`, Better Auth `databaseHooks`, render path  | unit `identity.test.ts`, DB test, e2e                                                    |
| Profile writes             | Better Auth `/update-user`, `/delete-user` and `/change-email` disabled                                                                                                                                                                                                | `auth.ts` `disabledPaths`                                | e2e (404)                                                                                |
| Rate limits, auth          | Better Auth, stored in Postgres (`rate_limit`), atomic conditional increment; sign-in 10, sign-up 6, reset 5, verification 5, session reads 120 a minute                                                                                                               | `auth.ts`                                                | e2e (sign-up backoff in the harness)                                                     |
| Rate limits, application   | One-statement upsert per key and window in `request_quota`: comments 5 per 10 min, reactions and library 60 a minute, preferences 20, moderation 60, deletion 5 an hour, vitals 30 a minute per hashed address                                                         | `rate-limit.ts`                                          | DB test (25 concurrent, exactly 5 allowed), e2e (8 concurrent posts, exactly 5 accepted) |
| Moderation                 | Owner-only by user id from the environment; hide and restore in one transaction with an audit row; a non-owner gets 404                                                                                                                                                | `moderation.ts`                                          | DB test, e2e                                                                             |
| Account deletion           | Typed confirmation, sign-in within 30 minutes, one transaction, tombstones, cookies cleared                                                                                                                                                                            | `account.ts`                                             | DB test, e2e                                                                             |
| Error disclosure           | Generic messages to clients with a request id; details only in logs, redacted                                                                                                                                                                                          | `middleware.ts`, `log.ts`                                | unit                                                                                     |
| Secrets in logs and events | Key-name and value-shape redaction on every log line and Sentry event; Sentry server-only with every data-collection category off                                                                                                                                      | `redact.ts`, `errors.ts`                                 | unit                                                                                     |
| Passwords (when enabled)   | 12 characters minimum, breached-password rejection by k-anonymity                                                                                                                                                                                                      | `auth.ts`                                                | not exercised while the feature is off                                                   |

## Known limits

- **CSP cannot be report-only.** Static pages carry it as a `<meta>` element, which browsers do not
  accept in report-only mode, and `<meta>` cannot set `frame-ancestors` (sent as a header in
  `vercel.json` instead). The browser suite is the report-only phase: it fails on any violation.
- **The cookie cache.** A deleted reader's browser on another device may still render as signed in
  for up to five minutes, because the session is cached in a signed cookie. It cannot write anything
  (every write re-reads the account), and its private lists come back empty because the rows were
  deleted with the account. The deleting browser's own cookies are cleared at once.
- **Body caps on Better Auth's routes** rely on the declared length check in middleware and on
  Vercel's 4.5 MB platform limit; Better Auth reads its own bodies.
- **No bot defence** beyond rate limits. Turnstile or Vercel BotID is deferred until abuse is seen.

## Required for every security-sensitive change

A negative test proving the forbidden case is rejected: the wrong user, the absent session, the
foreign origin, the oversized body, the other article's parent, the replayed request. A feature
without one is not finished, and security is never weakened to make a test pass.
