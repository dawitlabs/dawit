# Observability and incidents

What the site records about itself, how to turn on what is prepared but off, and what to do when
something breaks. Written for R01 (2026-12-08).

Reading never depends on any of this. Articles are prerendered files on Vercel's CDN; the
middleware, the health check, error tracking and field vitals run only on the on-demand routes
(`/api/*`, `/account/`).

## What exists

| Piece                 | Where                                          | State on 2026-12-08                                   |
| --------------------- | ---------------------------------------------- | ----------------------------------------------------- |
| Structured logs       | `apps/web/src/lib/server/observability/log.ts` | **On** wherever the code runs                         |
| Error boundary        | `observability/errors.ts`, `src/middleware.ts` | **On**; forwards to Sentry only when `SENTRY_DSN` set |
| Sentry (server only)  | `@sentry/node` 11.24.0, imported lazily        | **Prepared, not activated.** No account created       |
| Health check          | `GET /api/health`                              | **Built**, not yet deployed                           |
| Field Core Web Vitals | `/api/vitals`, `src/lib/vitals.ts`             | **Prepared, off** (`PUBLIC_WEB_VITALS` unset)         |
| Uptime monitor        | none                                           | Not set up (needs an account; see activation)         |

## Structured logs

One JSON line per event on stdout or stderr, which is what Vercel's function logs keep.

```json
{
  "level": "warn",
  "event": "health.degraded",
  "time": "2026-12-08T22:41:03.112Z",
  "requestId": "7d0c…",
  "route": "/api/health",
  "database": "timeout"
}
```

- `event` is a stable dotted name. Search by it, not by prose.
- `requestId` is random per request, returned as the `x-request-id` response header, never stored
  and never set as a cookie. It joins the lines of one request and cannot follow a reader across
  requests.
- Every field passes through `redact()` first: keys that look like secrets or personal data
  (`password`, `token`, `cookie`, `session`, `email`, `ip`, `authorization`, `dsn`, …) are replaced,
  and values that look like an email address, a Resend key, a bearer token or a connection string are
  scrubbed wherever they appear. Covered by `observability.test.ts`.

Events in use:

| Event                                         | Level      | Meaning                                                      |
| --------------------------------------------- | ---------- | ------------------------------------------------------------ |
| `http.unhandled_error`                        | error      | A route threw; the reader got a generic 500 with a requestId |
| `http.server_error`                           | error      | A response left with status 500 or above                     |
| `http.cross_origin_write_refused`             | warn       | A write with a foreign `Origin` was refused (403)            |
| `health.degraded`                             | warn       | `/api/health` answered 503; `database` says why              |
| `mail.misconfigured`                          | warn       | Mail variables are present but unusable (which part only)    |
| `mail.skipped` / `attempted` / `accepted`     | info       | One send's path; `accepted` carries Resend's message id      |
| `mail.rejected` / `mail.provider_unreachable` | warn/error | Resend refused the message, or could not be reached          |
| `comment.reply_notification`                  | info       | Outcome of a reply email: skipped reason, accepted, failed   |
| `notify_reply.failed`                         | error      | The notification code itself threw                           |
| `account.deleted` / `account.delete_failed`   | info/error | A deletion committed, or rolled back                         |
| `moderation.applied` / `moderation.refused`   | info/warn  | A hide or restore, or a non-owner's attempt                  |
| `observability.report_failed`                 | warn       | The error tracker could not be reached; the request was fine |

Reading them: `vercel logs <deployment-url>` or the project's Logs tab, filtered on the event name.

## Error tracking (Sentry)

Prepared and tested locally; **no Sentry account exists and nothing is sent.**

Design, all enforced in `errors.ts`:

- Server only. No browser SDK on any page and no session replay. `pnpm check:output` fails the build
  if `@sentry/browser`, the browser SDK's signature, `rrweb` or `replayIntegration` appears in any
  built file.
- Loaded lazily, and only when `SENTRY_DSN` is set. A deployment without it never imports the SDK.
- `defaultIntegrations: false`, `tracesSampleRate: 0`, no breadcrumbs, no client reports.
- `dataCollection` turns off user info, cookies, headers, bodies, query parameters, database query
  data, queue arguments, GraphQL and AI payloads.
- `beforeSend` deletes `user`, `request` and `breadcrumbs`, scrubs every exception message, drops
  stack-frame local variables and redacts extras.
- Forwarding runs through `waitUntil` and never throws. A slow or failing tracker cannot change a
  response (`observability.test.ts`, "does not throw, or reject the caller, when the reporter fails").

Free tier, read from https://sentry.io/pricing/ on 2026-12-08: the Developer plan includes 5,000
errors a month, one user and a 30-day lookback. The page lists per-error pricing for additional usage
and does **not** say whether a Developer account drops or bills events past the quota. Confirm that in
the Sentry account settings before relying on it.

### Activating it (needs Dawit)

1. Create a Sentry project on the Developer plan (Node platform). Do not add a payment method unless
   you decide to.
2. Set the spend cap or confirm there is none to exceed. See the open question above.
3. In Vercel, set `SENTRY_DSN` for Production (and Preview if wanted). It is a secret.
4. Redeploy. On a preview, call a route that fails (for example `/api/health` with a wrong
   `DATABASE_URL` on that preview only does not throw; a thrown error is needed, so use a temporary
   preview-only route or check the next real error), then confirm in Sentry: a readable stack, the
   `event` and `requestId` tags, and no email, cookie, header or body anywhere in the event JSON.
5. Source maps: not uploaded yet. The Vercel adapter bundles the server, so stacks point at the bundle.
   Uploading needs `@sentry/cli` (`sentry sourcemaps inject` then `upload` on `.vercel/output/functions`)
   and a `SENTRY_AUTH_TOKEN` in the build environment, per
   https://docs.sentry.io/platforms/javascript/guides/node/sourcemaps/uploading/cli.md. Deferred: it adds
   a build-time secret and a dependency, and is worth doing once real events show the stacks are not
   readable enough as they are.

## Health check

`GET /api/health`

| Body                                                         | Status | Meaning                                            |
| ------------------------------------------------------------ | ------ | -------------------------------------------------- |
| `{"status":"ok","checks":{"database":"ok"}}`                 | 200    | The API can reach Postgres                         |
| `{"status":"degraded","checks":{"database":"timeout"}}`      | 503    | No answer within 2.5 s                             |
| `{"status":"degraded","checks":{"database":"unavailable"}}`  | 503    | Connection refused, malformed URL, auth failure, … |
| `{"status":"degraded","checks":{"database":"unconfigured"}}` | 503    | No `DATABASE_URL` on this deployment               |

- One `select 1` per call, no table touched. `Cache-Control: no-store`.
- No host, version, error text or stack in the body.
- A 503 means comments, reactions, the library and accounts are down. Reading is not affected.
- States are tested in `health.test.ts` (unit) and `hardening.db.test.ts` (a real Postgres, a refused
  port, a malformed URL and a server that accepts and never answers).

There is no separate readiness endpoint: the function has no warm-up state worth reporting apart from
the database, and liveness is implied by any answer at all.

Monitoring: point an uptime monitor at `https://dawit.dev/api/health` every 5 minutes, alerting on
two consecutive non-200s. Sentry's free plan includes one uptime monitor (pricing page, 2026-12-08);
any other free monitor works too. Not set up.

## Field Core Web Vitals

Prepared and **off**. Turning it on changes what the privacy page has to say, so it waits for Dawit.

What it does when `PUBLIC_WEB_VITALS=on` at build time:

- Every page loads `web-vitals` 6.2.3 (first-party, bundled; no third-party request) and, when the
  page is hidden, sends one beacon to `/api/vitals`: the path and the LCP, INP and CLS values.
- No cookie is read or written. No identifier, user agent string, query string or referrer is sent
  by the script.
- The server validates the payload strictly (`vitalsPayload`), caps it at 2 KB, rate limits 30 a
  minute per daily-salted hash of the address (the address itself is never stored), folds the path
  into a known route (published articles by slug, tag pages into one route, everything else into
  `other`), and adds one to a histogram bucket for that day. Individual samples are never stored.
- Retention: 90 days, pruned on write.

Reading percentiles (p75, the Core Web Vitals threshold):

```sql
select route, metric, sum(count) as samples
from web_vital_bucket
where day >= current_date - 28
group by route, metric
order by route, metric;
```

`p75FromBuckets()` in `src/lib/server/vitals.ts` computes p75 from the buckets and refuses to answer
below 50 samples. With three articles and little traffic expect "insufficient" for weeks; that is the
honest result, not a fault.

### Activating it (needs Dawit)

1. Approve the privacy wording below and add it to `/privacy/` under "Reading".
2. Set `PUBLIC_WEB_VITALS=on` for Production in Vercel and redeploy.
3. Check one article's network panel: one `POST /api/vitals` with a 204 when the tab is hidden, no
   cookie on it.

Proposed privacy wording: "To see whether pages load quickly for real readers, each page reports
three timing numbers (how long the main content took to appear, how quickly the page responded to a
tap or key, and how much the layout moved) to this site's own server when you leave it. They are
added to daily totals per page. Nothing identifies you: no cookie, no identifier, no address is kept
with them, and the totals are deleted after 90 days."

## Incidents

### `/api/health` is 503

1. Read the `database` value.
   - `unconfigured`: the deployment lost `DATABASE_URL`. Check the Vercel env for Production; redeploy.
   - `unavailable` or `timeout`: check Neon's status page and the project's compute state. A suspended
     compute normally wakes within the 2.5 s budget; repeated timeouts are a real outage.
2. Confirm reading still works (`curl -sI https://dawit.dev/writing/` is 200). It should; it does not
   touch the database.
3. If Neon is down, wait it out: nothing else depends on it. If the connection string rotated, update
   the env var and redeploy.

### Errors spike

1. Filter function logs on `http.unhandled_error`; take one `requestId` and read every line for it.
2. If a deploy introduced it, roll back with Vercel's Instant Rollback on the previous production
   deployment, then fix forward on a branch.

### Mail

`mail.rejected` names Resend's error class (for example `validation_error` for an unverified sending
domain, `invalid_api_key`). `mail.accepted` means Resend took the message, not that it arrived:
delivery, bounces and complaints need Resend webhooks, which are not consumed yet.

### A reader reports abuse in a comment

Hide it (owner only): sign in, open the article, press Hide on the comment. That writes
`status = 'hidden'` and an audit row in `moderation_action`. Restore is on the same comment. SQL
fallback in `docs/runbooks/data-migrations.md`.
