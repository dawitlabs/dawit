/**
 * Strips what must never leave the process in a log line or an error event.
 *
 * Keys are matched by name, values by shape. Both, because a secret under an
 * innocent key ("message": "invalid token re_abc...") and an innocent value
 * under a secret key ("password": "x") are each common on their own.
 */

const SECRET_KEY =
  /pass(word)?|secret|token|cookie|authori[sz]ation|api[-_]?key|session|email|e-mail|^ip$|ip[-_]?address|x-forwarded-for|dsn|credential/i;

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const BEARER = /\b(Bearer|Basic)\s+[\w.~+/=-]+/gi;
const RESEND_KEY = /\bre_[A-Za-z0-9_]{8,}/g;
const CONNECTION_STRING = /\b(postgres(?:ql)?|redis|mysql):\/\/[^\s'"]+/gi;
const LONG_HEX_OR_BASE64 = /\b[A-Za-z0-9+/_-]{40,}={0,2}/g;

const MAX_DEPTH = 6;
const MAX_STRING = 2000;

export function redactString(value: string): string {
  return value
    .replace(CONNECTION_STRING, "$1://[redacted]")
    .replace(BEARER, "$1 [redacted]")
    .replace(RESEND_KEY, "[redacted-key]")
    .replace(EMAIL, "[email]")
    .replace(LONG_HEX_OR_BASE64, "[redacted]")
    .slice(0, MAX_STRING);
}

export function redact(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return redactString(value);
  if (value === null || typeof value !== "object") return value;
  if (depth >= MAX_DEPTH) return "[truncated]";
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => redact(item, depth + 1));

  const out: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    out[key] = SECRET_KEY.test(key) ? "[redacted]" : redact(inner, depth + 1);
  }
  return out;
}

/** An error reduced to what is safe to record: its class, a scrubbed message and stack. */
export function describeError(error: unknown): { name: string; message: string; stack?: string } {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: redactString(error.message),
      ...(error.stack ? { stack: redactString(error.stack) } : {}),
    };
  }
  return { name: "NonError", message: redactString(String(error)) };
}
