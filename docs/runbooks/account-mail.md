# Turning on account mail (Resend)

Account mail covers two messages: confirm your address, and reset your
password. Until `RESEND_API_KEY` is set the site offers GitHub and Google
sign-in only, and email with a password is not advertised, because a
confirmation link that can never be sent is worse than an absent option.

## What the application needs

Two variables, in `apps/web/.env` locally and in the Vercel project for
Production and Preview:

| Variable            | Notes                                                |
| ------------------- | ---------------------------------------------------- |
| `RESEND_API_KEY`    | A sending-only key is enough; this code never reads. |
| `MAIL_FROM_ADDRESS` | Must be on a domain verified in Resend.              |

Both are required. A key with no sender cannot send, so `hasMail` checks for
both and email sign-in stays unadvertised until they are both present.

The sender used to be derived from `site.url` as `noreply@<hostname>`. That was
wrong in both directions: locally the site URL is `http://localhost:4321`, so
every send was refused as `noreply@localhost`, and in production it named
whichever domain served the site whether or not that domain was a verified
sending identity. The sending identity and the address people read the site at
are two separate facts, and only the first has to exist in Resend.

## Order of work

1. Add the domain in Resend and publish the DKIM and SPF records it gives you.
   Until it verifies, sends from it are refused.
2. Create an API key.
3. Put both values in `apps/web/.env` and in the Vercel project.

Verifying the blog's own domain is a separate step from pointing the blog at
it: the site can be live on a domain that has no sending identity, in which
case `MAIL_FROM_ADDRESS` has to name an address on some other verified domain
until its records are published. Check which domains are verified with
`GET https://api.resend.com/domains` rather than assuming.

## Checking it

A failed send logs one structured line, with no recipient in it:

```
{"event":"mail.send_failed","error":"…","message":"…"}
```

The `error` field tells the common failures apart:

`error` is Resend's own name for the failure. Read `message` with it: the
names are coarse, and `validation_error` in particular covers both a bad key
and an unverified domain.

| `error`               | `message`            | Means                                          |
| --------------------- | -------------------- | ---------------------------------------------- |
| `validation_error`    | `API key is invalid` | The key is wrong. Measured, not guessed.       |
| `validation_error`    | names the domain     | The from domain is not verified yet.           |
| `restricted_api_key`  |                      | The key was created read-only and cannot send. |
| `rate_limit_exceeded` |                      | Resend's own limit, not ours.                  |

Note that a sign-up whose verification email fails still returns 200: Better
Auth creates the account and swallows the send error. The account page's
"send the confirmation again" control is the reader's way out and the surface
where the failure becomes visible to anyone but the logs.
