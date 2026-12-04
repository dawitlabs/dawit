# Domain and infrastructure verification

Round 00, 2026-12-04.

## DNS, checked across independent resolvers

The directive forbids claiming convergence from a handful of requests, so the apex was queried
through four independent recursive resolvers over DNS-over-HTTPS.

| Resolver   | `dawit.dev` A records        |
| ---------- | ---------------------------- |
| Cloudflare | `216.198.79.1`, `64.29.17.1` |
| Google     | `216.198.79.1`, `64.29.17.1` |
| AdGuard    | `216.198.79.1`, `64.29.17.1` |
| DNS.SB     | `216.198.79.1`, `64.29.17.1` |

**Four of four agree**, same two addresses, same order-insensitive set. That is convergence
evidence rather than an inference from one successful page load.

`www.dawit.dev` returns `CNAME 8faf082ffe5b12c4.vercel-dns-017.com` from Cloudflare, Google and
AdGuard. The Quad9 endpoint URL used was wrong and returned no JSON; that is recorded as a failed
probe, not a failed resolver.

A CNAME query on the apex returns NOERROR with no CNAME record, which is correct: Cloudflare
flattens the apex CNAME into A records, so the flattened result is what resolvers see. This is what
allows a CNAME at the apex to coexist with the `MX` record for mail.

## TLS

| Host            | Subject            | Issuer              | Valid from  | Valid to        | SAN             |
| --------------- | ------------------ | ------------------- | ----------- | --------------- | --------------- |
| `dawit.dev`     | `CN=dawit.dev`     | Let's Encrypt `YR2` | 19 Oct 2026 | **17 Jan 2027** | `dawit.dev`     |
| `www.dawit.dev` | `CN=www.dawit.dev` | Let's Encrypt       | 20 Oct 2026 | **18 Jan 2027** | `www.dawit.dev` |

Two separate single-name certificates rather than one with both names. Both valid, neither expired,
both renewed automatically by Vercel. Each certificate covers only its own hostname, which is
correct for this setup and worth knowing: a new subdomain needs its own certificate.

The certificates predate this project's deployment, issued when the domain was attached elsewhere.
Vercel reused them on attachment.

## HTTP and redirects

| Request                  | Result                                                        |
| ------------------------ | ------------------------------------------------------------- |
| `http://dawit.dev/`      | 308 to `https://dawit.dev/`, single hop                       |
| `http://www.dawit.dev/`  | 308 to `https://www.dawit.dev/`, then to the apex: **2 hops** |
| `https://www.dawit.dev/` | 308 to `https://dawit.dev/`                                   |
| `https://dawit.dev/`     | 200, no redirect                                              |

Canonical host is the apex and every other entry point reaches it. The only blemish is the extra
hop on the `www` HTTP entry, noted as P3 in `seo-audit.md`.

## Vercel ownership and deployment identity

| Fact                  | Value                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------ |
| Scope                 | `dawits-projects-866ea979`, "dawit's projects", **hobby** plan                             |
| Project               | `blog`, `prj_8pV8f0podUtH6KB4LJmTmOwKMZ2U`                                                 |
| Attached domains      | `dawit.dev` (primary), `www.dawit.dev` (redirect to apex), `blog-eosin-beta-87.vercel.app` |
| All verified          | yes                                                                                        |
| Production deployment | `dpl_Ath9RSPxJDkGKGb2r5UaLKpLNLQ2`, READY                                                  |
| Deployed commit       | `ab713d8`, branch `blog`, source `cli`                                                     |

A second scope exists on the account, `client-reachs-projects` (pro). Nothing in this work touched
it, and nothing should: it is client infrastructure.

### Edge and function geography

```
x-vercel-id: cdg1::iad1::wxw89-...
```

The request enters Vercel's Paris edge (`cdg1`) and the function executes in US East (`iad1`).
Every page view therefore crosses the Atlantic to render static markdown. This is the clearest
single argument for prerendering: with static output the Paris edge answers directly and `iad1`
never enters the path.

## The 402 responses on `www`, restated honestly

Earlier in this work `www.dawit.dev` returned HTTP 402 once, then 308 on six subsequent requests. At
the time this was attributed to stale DNS caching during propagation.

**That attribution is unproven and is withdrawn.** No evidence was gathered at the time: no
`x-vercel-id` from the 402 response, no resolver trace, no record of which IP served it. A 402 from
Vercel normally indicates a billing or payment state on the owning account, which fits the history
of this domain having been attached to a payment-disabled account, but that is a plausible story
rather than a measurement.

What is actually known: `www` has returned 308 consistently on every request since, and currently
resolves and redirects correctly from three independent resolvers. The cause of the single 402 is
**unknown** and is recorded as unknown.

## `blog.dawit.dev`: found live, then removed on request

Full detail is in `seo-audit.md`. Summary of the infrastructure facts:

- It resolved via `CNAME 8554494220d0017b.vercel-dns-017.com`, a **different project target** from
  the apex and `www`.
- It served a complete separate blog, 9 essays plus a Keystatic admin, giscus comments and a
  Buttondown newsletter, with its own valid certificate issued 23 Oct 2026.
- The owning project is in **neither** of Dawit's two Vercel scopes, so the hostname could not be
  detached from the Vercel side by him at all.

Removed at Dawit's instruction, reaffirmed after the destructive nature was raised. Using the
personal scoped Cloudflare token, with an exact-content assertion before each delete:

```
CNAME  blog.dawit.dev  -> 8554494220d0017b.vercel-dns-017.com      deleted
TXT    _vercel.dawit.dev  "vc-domain-verify=blog.dawit.dev,..."    deleted
```

Zone: 47 records to 45. Verified after: NXDOMAIN from Cloudflare and Google; apex, `www`, the
article routes and `/rss.xml` all still 200 or 308 as before; MX, SPF, DMARC, both DKIM keys, the
Google verification TXT and `adminblog.dawit.dev` all intact.

Deleting the verification token is the part that makes this durable: the external project can no
longer re-verify the hostname even if a CNAME were recreated.

**Not claimed:** global DNS convergence. This machine's resolver still answers `blog.dawit.dev`
from cache, and any resolver that cached the record will until its TTL expires.

### Left alone deliberately

`adminblog.dawit.dev` still resolves, to a third distinct target
(`9e7be86c52492bbd.vercel-dns-017.com`). Only `blog` was asked for, so it was not touched. It is
now most likely an admin panel for a site with no public hostname. It needs a decision, not a
guess.

## Zone hygiene

The zone holds **45 records**, including 14 `vc-domain-verify` TXT values on `_vercel.dawit.dev` for
hostnames such as `pixel`, `meda`, `*.meda`, `design`, `dashboard`, `evt`, `patchly`, `suq`,
`lineup`, `adminlineup` and `etmdb`. Most of these subdomains do not resolve, so the tokens are
stale claims from past projects.

They are harmless but they are also a map of every hostname ever attached, and each one is a
standing invitation for a project to claim that name. Worth a pruning pass, which is explicitly out
of scope for this round and listed in the roadmap instead. **P3.**

## Credentials

`dawit.dev` is personal, so only the personal scoped token at
`/home/dave/dev/projects/desta/.local/cloudflare.env` is authorised for this zone.
`~/.config/cloudflare/ph.env` is Client Reach's and holds an account-wide Global API Key; it was not
used, and must not be, for this domain. See `security-baseline.md`.
