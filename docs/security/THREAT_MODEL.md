# Threat model

Scope: the `dawit.dev` publishing platform. This is a design-time threat model written before the
components it covers exist, which is the point: the mitigations are requirements for the rounds that
build them, not descriptions of work already done.

**None of the mitigations marked "planned" is implemented.** The current attack surface is listed
first so the distinction is unmissable.

## Current attack surface, Round 01

Static HTML with no server, no database, no sessions, no user input, no authentication and no secrets.
The genuine risks today:

| Risk                                                | Reality                                                           | Status                                                                                                                                |
| --------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Supply chain: a malicious or compromised dependency | 392 packages, all with build-time code execution                  | Partially mitigated: lockfile committed, `auto-install-peers=false`, dependency count reduced from 409. No vulnerability scanning yet |
| Content injection via the Markdown pipeline         | All content is first-party. unified with no raw-HTML pass-through | Mitigated by the trust assumption, which ends the moment content comes from anyone else                                               |
| Host misconfiguration                               | No host exists                                                    | Out of scope until deployment                                                                                                         |
| Draft or unpublished content exposure               | Drafts are filtered out of the build; no route exists             | Mitigated structurally                                                                                                                |

The honest summary: there is very little to attack, and the main real risk is the one every
JavaScript project has, which is its dependency tree.

## Assets, ranked

1. Reader personal data: email addresses, sessions, reading history, private bookmarks.
2. Unpublished drafts and administrative content.
3. Publication integrity: nobody but the author may publish, edit or unpublish.
4. Account control: the administrative account above all.
5. Availability of reading.
6. Infrastructure credentials and signing keys.
7. Analytics data, which is personal data by aggregation.

## Trust boundaries

1. Browser to edge: everything from a browser is hostile until validated server-side.
2. Edge to origin: a cached public response must never contain a private one.
3. Application to data: every query is parameterized and ownership-checked.
4. Platform to third party: webhooks are signature-verified; outbound credentials are encrypted.
5. Content pipeline: trusted today only because its input is first-party.
6. AI subsystem to published content: a retrieval index may contain only authorized published content.

## Threats and required mitigations

### Authentication and session, Round 05

| Threat                 | Required mitigation                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| Credential stuffing    | Rate limiting per account and per IP, progressive delays, breach-password rejection         |
| Session hijacking      | `HttpOnly`, `Secure`, `SameSite=Lax`, `__Host-` prefix, short TTL with rotation             |
| Session fixation       | A new session id issued on every login. Never reuse a pre-login id                          |
| OAuth account takeover | Link accounts only on a provider-verified email. State and PKCE validated; codes single-use |
| Privilege escalation   | Roles server-side only. A hidden UI control is not a boundary                               |

### Authorization, Round 05

| Threat                       | Required mitigation                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------ |
| IDOR                         | Resolve the resource from its own id server-side; never trust a client-sent owner id             |
| Horizontal escalation        | OpenFGA check on every access, including reads                                                   |
| Authorization service outage | **Fail closed.** A service that cannot answer must deny                                          |
| Over-permissive sync         | Shape tokens minted server-side and scoped to the subject. The client never names its own filter |

### Input and content, Rounds 06 and 07

| Threat                   | Required mitigation                                                              |
| ------------------------ | -------------------------------------------------------------------------------- |
| Stored XSS in comments   | `rehype-sanitize` with an allow-list. Rendered output is never raw user HTML     |
| SQL injection            | Parameterized queries only. Never string-interpolate into SQL                    |
| SSRF via link previews   | Deny private address ranges, no redirect following, timeouts, allow-list schemes |
| Markdown-based injection | No raw HTML pass-through for third-party content                                 |
| Comment spam             | Rate limiting, moderation queue, bot defence at the edge                         |

### Media, Round 10

| Threat                               | Required mitigation                                             |
| ------------------------------------ | --------------------------------------------------------------- |
| Malicious file disguised as an image | Sniff the real type from the bytes. The declared type is a hint |
| Decompression bomb                   | Hard pixel-dimension and byte-size limits before decode         |
| Stored XSS via SVG                   | Never serve user SVG from the application origin                |
| Metadata leakage                     | Strip EXIF, including GPS, on ingest                            |
| Storage exhaustion                   | Per-user quotas; sweep orphaned staging uploads                 |

### Analytics and telemetry, intelligence rounds

| Threat                     | Required mitigation                                                                                                        |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Capturing sensitive input  | **Never capture credentials, tokens, private content or unrestricted keystrokes.** Redact at capture, not in the warehouse |
| Session replay leaking PII | Block-list by default: inputs masked unless explicitly allowed                                                             |
| Consent bypass             | Consent is required for analytics and must never be a precondition for reading                                             |
| Re-identification          | Data minimization, short retention, no cross-site identifiers                                                              |

### AI subsystem, AI rounds

| Threat                                               | Required mitigation                                                                                             |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Draft or private content entering a public index** | Only authorized published content is ever indexed. Enforced on the ingest path, and tested with a negative test |
| Prompt injection via indexed content                 | Treat retrieved content as data, never instructions. No tool execution from retrieved text                      |
| Untrusted code execution in notebooks                | Isolated execution, no network, no host filesystem, resource caps                                               |
| Arbitrary agent tool execution                       | **Disabled.** No agent may invoke arbitrary tools                                                               |
| Prompt log leakage                                   | Do not log sensitive prompts. Redact before storage                                                             |
| Cost exhaustion                                      | Hosted inference requires authorization. GPU provisioning requires explicit authorization                       |
| Fabricated output presented as fact                  | Simulations and model output are labelled distinctly. An LLM score is never the sole proof of correctness       |

### Infrastructure

| Threat                           | Required mitigation                                                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Secret leakage in logs or errors | Never log PII or secrets. Internal errors are never returned to clients                                                      |
| Secret leakage in a shell        | Never `source` an env file to read a value; the shell executes values containing spaces and echoes fragments of live secrets |
| Compromised dependency           | Lockfile committed, `auto-install-peers=false`, vulnerability scanning in the quality round                                  |
| Webhook forgery                  | Verify signatures with timestamp tolerance before parsing the body                                                           |
| Unauthorized deployment          | Deployment requires explicit authorization and is never automatic                                                            |

## Testing requirement

Every mitigation in this document needs a **negative test**: proof that the forbidden case is
rejected, not that the permitted case works. The wrong user, the absent session, the expired token,
another subject's id, the replayed request, the oversized upload, the draft in the index.

A mitigation without a negative test is an intention. Security is never weakened to make a test pass,
and a gate nobody has watched go red is not a gate.
