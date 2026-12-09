import { AsyncLocalStorage } from "node:async_hooks";

import { redact } from "./redact";

export type LogLevel = "debug" | "info" | "warn" | "error";

/**
 * Per-request context, carried implicitly so a log line deep in a module can
 * name the request it belongs to without every function taking a parameter.
 *
 * `requestId` is random per request, is never stored and never set as a
 * cookie, so it correlates the lines of one request and cannot follow a
 * reader from one request to the next.
 */
type RequestContext = { requestId: string; route: string };

const storage = new AsyncLocalStorage<RequestContext>();

export function withRequestContext<T>(context: RequestContext, run: () => T): T {
  return storage.run(context, run);
}

export function currentRequestId(): string | undefined {
  return storage.getStore()?.requestId;
}

type Sink = (level: LogLevel, line: string) => void;

const consoleSink: Sink = (level, line) => {
  // oxlint-disable-next-line no-console -- stdout and stderr are the only log sinks a Vercel function has
  (level === "error" || level === "warn" ? console.error : console.log)(line);
};

let sink: Sink = consoleSink;

/** Test seam: capture lines instead of printing them. Returns the restore function. */
export function captureLogs(capture: Sink): () => void {
  sink = capture;
  return () => {
    sink = consoleSink;
  };
}

/**
 * One structured line per event.
 *
 * `event` is a dotted, stable name (`comment.created`, `health.database_timeout`)
 * so a log search is a key match rather than a guess at prose. Every field is
 * redacted before it is serialised: an email, token, cookie or connection
 * string never reaches the sink, whatever the caller passed.
 */
export function log(level: LogLevel, event: string, fields: Record<string, unknown> = {}): void {
  const context = storage.getStore();
  const line = JSON.stringify({
    level,
    event,
    time: new Date().toISOString(),
    ...(context ? { requestId: context.requestId, route: context.route } : {}),
    ...(redact(fields) as Record<string, unknown>),
  });
  try {
    sink(level, line);
  } catch {
    // A logging failure must never become the request's failure.
  }
}
