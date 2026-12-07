# Turning on account mail (Resend)

Account mail covers two messages: confirm your address, and reset your
password. Until `RESEND_API_KEY` is set the site offers GitHub and Google
sign-in only, and email with a password is not advertised, because a
confirmation link that can never be sent is worse than an absent option.

## What the application needs

One variable: `RESEND_API_KEY`, in `apps/web/.env` locally and in the Vercel
project for Production and Preview.

The from address is derived rather than configured. It is
`noreply@<hostname of site.url>`, so in production it is `noreply@dawit.dev`
and that domain has to be verified in Resend.

## Order of work

1. Add the domain in Resend and publish the DKIM and SPF records it gives you.
   Until the domain verifies, sends are refused.
2. Create an API key. A sending-only key is enough; this code never reads.
3. Put it in `apps/web/.env` and in the Vercel project.

While the domain is unverified, Resend still allows sending to the address
that owns the account, which is enough to see the flow work end to end before
DNS propagates.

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
