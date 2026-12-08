import { waitUntil } from "@vercel/functions";
import { SENTRY_DSN } from "astro:env/server";

import { currentRequestId, log } from "./log";
import { describeError, redact, redactString } from "./redact";

/**
 * The provider-independent error boundary.
 *
 * Callers say what failed and where; whether that goes to stderr only or to
 * an error tracker as well is decided here. Nothing in this file can throw to
 * its caller and nothing waits on the provider: monitoring that fails, or is
 * slow, must never change the response a reader gets.
 */
export type ErrorContext = { event: string } & Record<string, string | number | boolean | null>;

export type ErrorReporter = {
  capture(error: unknown, context: ErrorContext): Promise<void>;
};

let reporter: ErrorReporter | null | undefined;

/** Test seam. Pass `null` to restore the configured reporter. */
export function setErrorReporter(next: ErrorReporter | null): void {
  reporter = next ?? undefined;
}

async function sentryReporter(dsn: string): Promise<ErrorReporter> {
  // Imported only when a DSN is configured, so a deployment without one never loads the SDK.
  const Sentry = await import("@sentry/node");

  Sentry.init({
    dsn,
    environment: process.env["VERCEL_ENV"] ?? "development",
    ...(process.env["VERCEL_GIT_COMMIT_SHA"]
      ? { release: process.env["VERCEL_GIT_COMMIT_SHA"] }
      : {}),
    /*
     * Nothing automatic. Errors are captured where this module is called, so
     * no integration is needed to find them, and every default integration is
     * a way for request data to leave the process that this file did not
     * choose. No tracing, no replay, no breadcrumbs.
     */
    defaultIntegrations: false,
    tracesSampleRate: 0,
    maxBreadcrumbs: 0,
    sendClientReports: false,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      queues: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
    },
    beforeSend(event) {
      delete event.user;
      delete event.request;
      delete event.breadcrumbs;
      if (event.message) event.message = redactString(event.message);
      for (const exception of event.exception?.values ?? []) {
        if (exception.value) exception.value = redactString(exception.value);
        for (const frame of exception.stacktrace?.frames ?? []) delete frame.vars;
      }
      if (event.extra) event.extra = redact(event.extra) as typeof event.extra;
      return event;
    },
  });

  return {
    async capture(error, context) {
      Sentry.withScope((scope) => {
        scope.setTag("event", context.event);
        const requestId = currentRequestId();
        if (requestId) scope.setTag("requestId", requestId);
        scope.setExtras(redact(context) as Record<string, unknown>);
        Sentry.captureException(error);
      });
      await Sentry.flush(2000);
    },
  };
}

async function resolveReporter(): Promise<ErrorReporter | null> {
  if (reporter !== undefined) return reporter;
  reporter = SENTRY_DSN ? await sentryReporter(SENTRY_DSN).catch(() => null) : null;
  return reporter;
}

/**
 * Records an unexpected failure. Always logs; also forwards to the error
 * tracker when one is configured.
 *
 * The forward is handed to `waitUntil`, which on Vercel keeps the function
 * alive until it settles and elsewhere is a no-op, so the response is never
 * held for it.
 */
export function reportError(error: unknown, context: ErrorContext): void {
  const { event, ...fields } = context;
  log("error", event, { ...fields, error: describeError(error) });

  const forward = (async () => {
    try {
      const active = await resolveReporter();
      await active?.capture(error, context);
    } catch (cause) {
      log("warn", "observability.report_failed", { error: describeError(cause) });
    }
  })();

  try {
    waitUntil(forward);
  } catch {
    // Outside a request context there is nothing to extend; the promise still runs.
  }
}
