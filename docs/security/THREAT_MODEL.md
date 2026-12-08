# Threat model

Scope: the `dawit.dev` publication. Rewritten 2026-12-08 (R01). The Round 01 model was written for a
static site with no user input; the site has had accounts, comments and a database since 2026-12-06.

Statuses: **Mitigated** (control implemented and covered by a named test), **Partial**, **Open**,
**Deferred** (not built because the component it protects does not exist). Controls are detailed in
`docs/architecture/SECURITY_ARCHITECTURE.md`.

## Assets, ranked

1. Reader personal data: email addresses, sessions, saved articles, reading history.
2. Other readers' words: a comment, and the replies hanging off it.
3. Publication integrity: nobody but the author publishes, edits or unpublishes an article.
4. Account control, the owner's above all, since it is also the moderator.
5. Availability of reading.
6. Credentials: `BETTER_AUTH_SECRET`, OAuth client secrets, the database URL, future Sentry and Resend keys.

## Attack surface today

Articles: static files, no server code. Dynamic: Better Auth's routes, eight API routes and the
account page, in Vercel Functions, against one Postgres database. Third parties: GitHub and Google
(OAuth). Not yet live: Resend, Sentry.

## Threats

### Accounts and sessions

| Threat                       | Mitigation                                                                                                     | Status                                                            |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Credential stuffing          | Email and password off by default; when on, 10 sign-ins a minute per IP, shared across instances, breach check | Mitigated (feature off)                                           |
| Rate limit bypass by scaling | Limits stored in Postgres, not per instance                                                                    | Mitigated (R01, D8)                                               |
| Session theft                | `HttpOnly`, `Secure`, `SameSite=Lax`, TLS with HSTS, no session data in logs                                   | Mitigated                                                         |
| Session fixation             | Better Auth issues a new session on sign-in                                                                    | Mitigated by the library; no project test                         |
| OAuth account takeover       | Linking requires a verified email; state and PKCE by Better Auth                                               | Mitigated by the library; no project test                         |
| Deleted account keeps acting | Writes re-read the account; sessions cascade with the user; deleting browser's cookies cleared                 | Mitigated (R01), up to 5 min of a cached signed-in look elsewhere |

### Writing and authorization

| Threat                                      | Mitigation                                                                      | Status               |
| ------------------------------------------- | ------------------------------------------------------------------------------- | -------------------- |
| Cross-site request forgery                  | Origin refusal in middleware, Better Auth origin check, `checkOrigin`, SameSite | Mitigated (R01 test) |
| Writing as someone else                     | Identity from the session only; strict schemas reject an `authorId` field       | Mitigated (R01 test) |
| Deleting someone else's comment             | Author id in the `WHERE` clause                                                 | Mitigated (test)     |
| Reply attached across articles              | Parent must be visible and on the same article                                  | Mitigated (R01 test) |
| Comment flooding                            | 5 per 10 minutes per reader, atomic                                             | Mitigated (R01 test) |
| Reaction or library write loops             | 60 a minute per reader                                                          | Mitigated (R01)      |
| Unconfirmed accounts speaking               | Comments and reactions need a confirmed address, re-read from the database      | Mitigated (R01 test) |
| Moderation by a non-owner                   | Owner id from the environment, server-side; 404 otherwise                       | Mitigated (R01 test) |
| Deleting an account deletes others' replies | Tombstones, `SET NULL` with a CHECK, `RESTRICT` on parents                      | Mitigated (R01, D4)  |
| Oversized or malformed bodies               | 32 KB cap on declared and read bytes; zod at the boundary                       | Mitigated (R01 test) |

### Content shown to other readers

| Threat                            | Mitigation                                                                     | Status                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Stored XSS in comments            | Sanitizing allowlist on write                                                  | Mitigated (test)                                                                      |
| Script injection by any route     | Hash-based CSP, no `unsafe-inline` or `unsafe-eval` for scripts                | Mitigated (R01, D7; fixture test)                                                     |
| Comment heading hijacks an anchor | Heading ids stripped after rendering                                           | Mitigated (R01, D12; unit test)                                                       |
| Tracking pixel as an avatar       | Two exact HTTPS hosts at write and at render; CSP `img-src` lists the same two | Mitigated (R01, D6; tests)                                                            |
| Impersonation or spoofing by name | Names normalised, bidi overrides removed, capped                               | Partial: lookalike Unicode is allowed, on purpose, to keep real names in every script |
| Abusive comment                   | Owner can hide and restore, audited                                            | Mitigated (R01, D9)                                                                   |
| Clickjacking                      | `X-Frame-Options: DENY` and `frame-ancestors 'none'`                           | Mitigated (headers)                                                                   |

### Privacy

| Threat                                | Mitigation                                                                                          | Status                      |
| ------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------- |
| PII in logs                           | Redaction by key and value shape on every line                                                      | Mitigated (R01 unit tests)  |
| PII in error tracking                 | Server-only Sentry, every collection category off, `beforeSend` scrub; not activated                | Mitigated in code; inactive |
| Request id becomes a tracker          | Random per request, never stored, never a cookie                                                    | Mitigated (R01)             |
| Field vitals identify readers         | Histograms only, no identifiers, hashed address for limits only, off until the privacy page says so | Mitigated in code; inactive |
| No way to leave                       | Self-serve deletion                                                                                 | Mitigated (R01, D5)         |
| A reply email promised and never sent | Setting and promise rendered only when mail is configured                                           | Mitigated (R01, D2)         |

### Infrastructure and supply chain

| Threat                         | Mitigation                                                                                   | Status                                      |
| ------------------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Compromised dependency         | Lockfile, catalog pins, `auto-install-peers=false`, `pnpm audit` and dependency review in CI | Partial: CI prepared, not yet run on GitHub |
| Compromised CI action          | Actions pinned to commit SHAs; read-only token; no secrets in CI                             | Mitigated in config                         |
| Unused secrets widen exposure  | 24 production variables nothing reads (D15); removal proposed in the R01 journal             | Open: needs Dawit                           |
| Database outage                | Reading does not depend on it; `/api/health` reports it                                      | Mitigated                                   |
| Lab pages served to the public | Not in production builds; build fails if they are                                            | Mitigated (R01, D13)                        |
| Secret leakage in a shell      | Never `source` an env file; scripts read values line by line                                 | Mitigated by practice                       |

### Deferred, because the component does not exist

Media uploads, search service, newsletter, AI retrieval and agent execution, analytics and session
replay. The requirements written for them in the Round 01 model still apply when they are built:
sniff file types from bytes, strip EXIF, keep drafts out of any index, treat retrieved text as data,
no agent tool execution, consent before analytics and never as a condition of reading. Git history
of this file has the full Round 01 tables.

## Testing requirement

Every mitigation needs a negative test proving the forbidden case is rejected. R01's are listed in
`docs/engineering-journal/BLOG_APEX_R01.md`. A mitigation without one is an intention.
