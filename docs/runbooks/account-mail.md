# Turning on account mail (Resend)

Account mail covers three messages: confirm your address, reset your password,
and tell a commenter someone replied. Production has no mail configured
(2026-12-08), so the site offers GitHub and Google sign-in only and promises no
email anywhere.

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

## Turning on email and password sign-in

Mail working is not enough on its own. Email and password sign-in stays off until
`EMAIL_PASSWORD_SIGN_IN=on` is also set, and that waits until the whole lifecycle has been checked
on a preview deployment with a real inbox:

1. Sign up; the confirmation email arrives; the link confirms the address and signs you in.
2. Sign out; sign in with the password.
3. "Forgotten your password?"; the reset email arrives; the link sets a new password; the old one no
   longer works.
4. A breached password (for example `password123456`) is refused at sign-up.
5. Comment as the new account; confirm it is refused before the address is confirmed.

Only then set the flag for Production. Until both are set the sign-in page offers GitHub and Google
only, and nothing anywhere promises an email.

## What the server knows about mail (R01)

| State                        | How it is known                                                          | What the site does                                                             |
| ---------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Disabled                     | Neither variable set                                                     | Offers nothing that needs mail                                                 |
| Misconfigured                | A value present but unusable (no `re_` key, not an address, one missing) | Same as disabled; logs `mail.misconfigured` naming which part, never the value |
| Configured                   | Both present and well formed                                             | Offers the reply-email setting                                                 |
| Provider reachable, accepted | `mail.accepted` with Resend's message id                                 | Counts it as sent                                                              |
| Provider rejected            | `mail.rejected` with Resend's error name and message                     | The reply is stored anyway; no retry                                           |
| Provider unreachable         | `mail.provider_unreachable`                                              | Same                                                                           |
| Delivered                    | **Not known.** Needs Resend's delivery webhooks                          | Nothing claims delivery                                                        |

Reply notifications are sent once per newly created reply. A retried submission returns the existing
comment and does not mail anyone again. Tested with a mocked provider in `hardening.db.test.ts`:
accepted, rejected, unreachable, opted out, unconfirmed, self-reply and a deleted parent. No real
email was sent in R01.

## Checking it

A rejected send logs one structured line, with no recipient in it:

```
{"level":"warn","event":"mail.rejected","kind":"verification","reason":"validation_error","detail":"…"}
```

`reason` is Resend's own name for the failure. Read `detail` with it: the names are coarse, and
`validation_error` in particular covers both a bad key and an unverified domain.

| `reason`              | `detail`             | Means                                          |
| --------------------- | -------------------- | ---------------------------------------------- |
| `validation_error`    | `API key is invalid` | The key is wrong. Measured, not guessed.       |
| `validation_error`    | names the domain     | The from domain is not verified yet.           |
| `restricted_api_key`  |                      | The key was created read-only and cannot send. |
| `rate_limit_exceeded` |                      | Resend's own limit, not ours.                  |

Note that a sign-up whose verification email fails still returns 200: Better
Auth creates the account and swallows the send error. The account page's
"send the confirmation again" control is the reader's way out and the surface
where the failure becomes visible to anyone but the logs.
