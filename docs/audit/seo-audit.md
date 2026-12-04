# SEO audit

Round 00, 2026-12-04. Production.

## Metadata, checked on all six pages

| Page                         | Title                  | Canonical                 | `og:type` | Description |
| ---------------------------- | ---------------------- | ------------------------- | --------- | ----------- |
| `/`                          | `Dawit Worku`          | `https://dawit.dev/`      | `website` | unique      |
| `/about`                     | `About · Dawit Worku`  | `https://dawit.dev/about` | `profile` | unique      |
| `/p/ses-sendrawemail`        | full headline + suffix | matches path              | `article` | unique      |
| `/p/pathspec-commits`        | full headline + suffix | matches path              | `article` | unique      |
| `/p/the-quota-you-disabled`  | full headline + suffix | matches path              | `article` | unique      |
| `/p/never-move-a-virtualenv` | full headline + suffix | matches path              | `article` | unique      |

Every canonical is absolute, self-referential and correct. Every title and description is unique and
written, not templated from the slug. `og:type` is correctly varied per page kind. This part is done
properly.

Structured data on articles parses and validates:

```
@type           BlogPosting
headline        present
datePublished   present
author.name     Dawit Worku
```

## P1: `twitter:card` promises an image that does not exist

Every page declares:

```html
<meta name="twitter:card" content="summary_large_image" />
```

and **no page has an `og:image` or `twitter:image`**. Six pages checked, zero images found.

So every share on X, LinkedIn, Slack, Discord, iMessage and WhatsApp renders as a bare text card,
and on the platforms that honour `summary_large_image` it renders as a _broken_ large card rather
than falling back to the compact one. The declaration actively makes the result worse than omitting
it would.

Two ways to close it, in increasing order of effort:

1. One static 1200x630 OG image for the whole site. Fixes the broken card immediately.
2. Per-post generated OG images carrying the headline, which is the right answer for a text-first
   publication where the headline _is_ the hook. The headline is already in frontmatter, so this is
   a build-time render, not a runtime service.

Either way the `summary_large_image` declaration should not ship without an image behind it.

## P1: a second complete copy of the site is indexable

`https://blog-eosin-beta-87.vercel.app` was assumed to be behind Vercel Authentication in an
earlier note. That was an inference from the deployment's `deploymentProtection` field and it is
**wrong**. Measured anonymously, with no credentials:

```
GET https://blog-eosin-beta-87.vercel.app/            200
  <link rel="canonical" href="https://blog-eosin-beta-87.vercel.app/">
  <meta property="og:url" content="https://blog-eosin-beta-87.vercel.app/">
GET .../robots.txt    User-agent: *  Allow: /
                      Sitemap: https://blog-eosin-beta-87.vercel.app/sitemap.xml
GET .../sitemap.xml   <loc>https://blog-eosin-beta-87.vercel.app</loc>
                      <loc>https://blog-eosin-beta-87.vercel.app/about</loc>
x-robots-tag:         absent
```

Standard Vercel protection covers preview deployments and generated deployment URLs; the
**production alias is public**. The consequence is a full duplicate of the site that:

- serves every page at HTTP 200 to any crawler,
- **self-canonicalises to itself**, so it does not point back at `dawit.dev`,
- advertises its own sitemap listing its own URLs,
- allows all robots.

This is the direct consequence of deriving every URL from `url.origin`: the code faithfully brands
whichever host it is reached on. It is not a theoretical duplication risk, it is a live second
property competing with the real one.

### Fix: one explicitly configured production origin

```
canonical, og:url, sitemap, RSS and robots all derive from a single configured
production origin, not from the inbound request's host.
```

Then every host serves pages that canonicalise to `dawit.dev`, and the duplicate becomes a set of
alternate hosts pointing at the real one. This is the same change `security-baseline.md` recommends
for a different reason, which is why it is one task and not two.

Belt and braces, available immediately: add `x-robots-tag: noindex` for any host that is not the
production origin.

## `dawit.dev` and `blog.dawit.dev`

### Correction to an earlier claim in this document

An earlier draft of this section stated that `blog.dawit.dev` did not exist. **That was wrong.**
It was asserted from the Vercel project's domain list, which showed only `dawit.dev`,
`www.dawit.dev` and the `.vercel.app` alias, and never checked in DNS. Checked properly:

```
blog.dawit.dev  CNAME  8554494220d0017b.vercel-dns-017.com   (resolved by Cloudflare and Google)
```

Note the CNAME target differs from the apex and `www`, which both point at
`8faf082ffe5b12c4.vercel-dns-017.com`. A different target means a **different Vercel project**.

It was live and serving a complete, separate blog:

| Property       | Value                                                                            |
| -------------- | -------------------------------------------------------------------------------- |
| Status         | HTTP/2 200, valid TLS (`CN=blog.dawit.dev`, issued 23 Oct 2026)                  |
| Title          | `Dawit`, description "Essays ..."                                                |
| Content        | 9 essays plus `/about`, `/privacy`, `/terms`, `/series`, `/topics`, `/subscribe` |
| Stack          | static, `data-theme="light"`, Keystatic CMS at `/admin/`                         |
| Integrations   | giscus comments, Buttondown newsletter, YouTube nocookie embeds                  |
| Headers        | full CSP, `permissions-policy`, `last-modified` 23 Nov 2026                      |
| Search Console | verified via `google-site-verification`                                          |
| Owning project | **in neither of Dawit's Vercel scopes**                                          |

So there were two live blogs by the same author on one registrable domain, both indexable, both
self-canonicalising, with the older one better equipped (comments, newsletter, theme, CSP) and
outside his control to administer.

### Resolved on 2026-12-04: the subdomain was removed on request

Dawit instructed its removal and reaffirmed when the destructive nature was raised. Since the
serving project sits outside both of his Vercel scopes, he could not detach the hostname there, so
DNS was the only available lever and the complete remedy.

Deleted from the `dawit.dev` Cloudflare zone, using the **personal** scoped token, each after an
exact-content assertion:

```
CNAME  blog.dawit.dev   -> 8554494220d0017b.vercel-dns-017.com   deleted
TXT    _vercel.dawit.dev   "vc-domain-verify=blog.dawit.dev,..."  deleted
```

Zone went from 47 records to 45. Removing the verification token matters as much as the CNAME: it
stops that external project re-verifying the hostname even if a record reappeared.

Verified afterwards: `blog.dawit.dev` returns **NXDOMAIN** from Cloudflare and Google. `dawit.dev`,
`www.dawit.dev`, the article routes and `/rss.xml` all still answer, and the MX, SPF, DMARC, DKIM,
Google verification and `adminblog.dawit.dev` records were left untouched.

Not claimed: global convergence. This laptop's own resolver still answers from cache, so the
hostname keeps loading locally until its TTL expires, and any resolver that cached it will do the
same. Two independent public resolvers returning NXDOMAIN is the authoritative state.

`adminblog.dawit.dev` still resolves and was deliberately left alone, since only `blog` was asked
for. It is almost certainly the Keystatic admin for the site just removed, so it is now an admin
panel for a front end that no longer has a hostname. Worth a decision.

### Domain strategy

With the subdomain gone the question is settled by circumstance, and the conclusion is the one that
was recommended anyway:

| Option                             | Verdict                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------- |
| Everything on the apex `dawit.dev` | **current state and recommended.** All authority on one host                                |
| Reintroduce `blog.dawit.dev`       | splits authority and recreates the duplicate. No reason while the apex serves only the blog |

If the apex later becomes a portfolio or product home, the subdomain becomes worth revisiting, with
301s from each `/p/*` URL.

## Crawlability

| Check                     | Result                                                  |
| ------------------------- | ------------------------------------------------------- |
| `robots.txt`              | 200, `Allow: /`, correct sitemap URL                    |
| `sitemap.xml`             | 200, 6 URLs, all 200, correct origin                    |
| `rss.xml`                 | 200, `application/xml`, 4 items                         |
| Redirect chains from apex | none, `/` is 200 direct                                 |
| `http://dawit.dev`        | 308 to HTTPS, single hop                                |
| `http://www.dawit.dev`    | 308 to `https://www.dawit.dev` then to apex: **2 hops** |
| 404 handling              | true 404 with `noindex`, no soft 404                    |
| Orphan pages              | none, every page is linked from `/` or the footer       |
| `lang` attribute          | present                                                 |

### P3: the `www` HTTP redirect takes two hops

`http://www.dawit.dev` upgrades to HTTPS on `www` first, then redirects to the apex. Pointing the
HTTP `www` entry straight at `https://dawit.dev/` saves a round trip. Minor, and only on the `www`
HTTP entry point.

## Paraglide and `hreflang`

Four locales are configured in the Paraglide setup and **no translated content exists**. The
`deLocalizeUrl` reroute hook is wired. Nothing emits `hreflang`, which is correct: emitting
`hreflang` for locales with no content would be worse than emitting none.

Recorded so a later round does not "fix" the missing `hreflang` before the translations exist.

## Not verified

- No Google Search Console or Bing Webmaster data. Indexing status, impressions, actual crawl
  behaviour and any existing manual action are all unknown. **Nothing here predicts rankings.**
- Structured data was validated by parsing it, not by submitting it to Google's Rich Results Test.
- Whether the previous owner's content on this domain left any indexed URLs or penalties.
