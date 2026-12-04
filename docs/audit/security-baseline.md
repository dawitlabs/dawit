# Security baseline

Round 00, 2026-12-04. Production. No destructive testing was performed: every probe below is a
read, a header inspection or a request for a path that should not exist.

## Response headers

Captured in `docs/audit/evidence/headers-apex.txt`.

| Header                       | Value              |
| ---------------------------- | ------------------ |
| `strict-transport-security`  | `max-age=63072000` |
| `content-security-policy`    | **absent**         |
| `x-content-type-options`     | **absent**         |
| `x-frame-options`            | **absent**         |
| `referrer-policy`            | **absent**         |
| `permissions-policy`         | **absent**         |
| `cross-origin-opener-policy` | **absent**         |

### P2: only one security header is set

HSTS is present with a two-year max-age, which is good, but it carries **neither
`includeSubDomains` nor `preload`**, so `blog.dawit.dev` and any future subdomain are not covered.

The absent headers matter in rough proportion to what the site does, and this site renders no user
input, has no forms, no authentication and no cookies it sets itself. So the realistic exposures
are narrow:

- **`x-content-type-options: nosniff`** is the clearest gap. Without it a browser may sniff a
  response as a type the server did not declare.
- **`referrer-policy`** is absent, so Chrome's default `strict-origin-when-cross-origin` applies.
  Acceptable in practice, but it should be declared rather than inherited, especially on a site
  that already honours Global Privacy Control.
- **`x-frame-options` / `frame-ancestors`** absent means the site can be framed. There is nothing to
  clickjack without controls, so this is defence in depth, not an active hole.
- **CSP** is the biggest item and the most delicate: the site uses one `{@html}` block and loads
  fonts from two Google origins, so a policy must allow them or the fonts break. Self-hosting the
  fonts first makes the eventual CSP much tighter, which is why they are sequenced in that order in
  the roadmap.

All of these are set in one place: a `headers` block in Vercel config, or SvelteKit's
`handle` hook. Cheap to add, and worth adding before the site has anything worth attacking.

## Markdown and HTML injection

The content pipeline was traced rather than assumed safe.

- **All content is author-written at build time.** There is no comment system, no CMS, no
  user-submitted content, and no runtime markdown rendering. mdsvex compiles the four `.svx` files
  during the build, so the untrusted-input path that normally justifies sanitisation does not exist.
- `grep -rn "@html" src/` returns **exactly one** site:
  `src/routes/p/[slug]/+page.svelte:37`, the JSON-LD injection.
- That site is correctly protected. `src/lib/seo.ts`:

  ```ts
  /** Escapes `<` so a value can never close the `<script>` tag that carries the payload. */
  export function jsonLd(data: Record<string, unknown>): string {
  	return JSON.stringify(data).replace(/</g, '\\u003c');
  }
  ```

  Escaping `<` is the right mitigation for script-tag breakout in a JSON-LD payload, and the comment
  explains why rather than restating what.

Verdict: no injection vector found. If a comment system or any user-submitted content is ever added,
this conclusion expires immediately, because it rests entirely on every input being author-written.

## Canonical and host-header handling

The directive asked whether deriving canonical URLs from `url.origin` creates a security risk. It
was tested rather than reasoned about.

```
Request with  X-Forwarded-Host: evil.example
  canonical   https://dawit.dev/      unchanged
  og:url      https://dawit.dev/      unchanged
  sitemap loc https://dawit.dev       unchanged
  RSS link    https://dawit.dev       unchanged

Request with  Host: evil.example      -> HTTP 404
```

**Canonical poisoning through a forwarded host is not exploitable on this deployment.** Vercel
resolves the host against the project's attached domains before SvelteKit constructs `url`, and an
unrecognised `Host` never reaches the application at all.

So the `url.origin` pattern is safe _here_, and safe _because of the platform_, not because of the
code. That distinction matters: the same code behind a misconfigured reverse proxy, or on a host
that forwards arbitrary `Host` values, would emit attacker-controlled canonical tags. The residual
real issue is not injection but duplication across legitimately attached origins, covered in
`seo-audit.md`.

Recommendation: configure one trusted production origin explicitly and derive canonical URLs from
it, falling back to `url.origin` only in development. It removes the dependency on platform
behaviour for a correctness property, and it costs a few lines.

## Exposure probes

| Path                                   | Status |
| -------------------------------------- | ------ |
| `/.env`                                | 404    |
| `/.env.local`                          | 404    |
| `/.git/config`                         | 404    |
| `/package.json`                        | 404    |
| `/bun.lock`                            | 404    |
| `/.vercel/project.json`                | 404    |
| `/_app/immutable/entry/start.*.js.map` | 404    |

**No source maps are published.** The production bundle carries no `sourceMappingURL` comment and
the `.map` path 404s, so the TypeScript source is not readable from the browser.

Error responses do not leak internals: `+error.svelte` renders fixed copy, so an unexpected
exception's message never reaches the client.

## Dependencies

```
bun audit: 1 vulnerability (1 moderate)

postcss-selector-parser  <6.1.5   GHSA-rj75-hqrm-r3gf
  moderate: quadratic complexity in flat selector parsing allows CPU exhaustion
  via @tailwindcss/typography > postcss-selector-parser
  via eslint-plugin-svelte > svelte-eslint-parser > postcss-selector-parser
```

Assessed in context rather than relayed at face value: both paths are **devDependencies**, and the
vulnerable parser only ever sees the project's own CSS and Svelte files at build time. No untrusted
selector string reaches it at runtime, and it is not in the shipped bundle. So the advisory is real
and the exposure is not. **P3**, fixed by `bun audit fix`.

## Secrets

- The application declares **zero environment variables**. There is nothing to leak.
- `.env` and `.env.local` exist locally and are confirmed git-ignored.
- No secret appears in any tracked file.

### Credential hygiene, recorded as a standing rule

Two Cloudflare credentials live on this machine and they belong to different identities:

- `~/.config/cloudflare/ph.env` is **Client Reach / work**, and it holds an account-wide Global API
  Key that reaches every zone on that account.
- `.local/cloudflare.env` in the desta project is the **personal** credential, a scoped
  `CLOUDFLARE_API_TOKEN`.

`dawit.dev` is personal, so only the second is authorised for it. This is recorded because the
wrong one was nearly used during the domain work: the filename gives no hint of ownership. The
scoped personal token is also the better instrument on its own merits, since it cannot touch a
client's zones even by mistake.

Recommendation: per-project scoped tokens, never an account-wide key, and the credential's owner
recorded next to it.

## What was not done

- No penetration testing, fuzzing, or load testing. Explicitly out of scope.
- No TLS cipher-suite or protocol-version audit beyond certificate validity.
- No review of Vercel account-level access, 2FA or team permissions.
- `bun audit` reports advisories for declared dependencies only; no SBOM or transitive licence audit.
