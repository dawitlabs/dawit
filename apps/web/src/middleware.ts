import { defineMiddleware } from "astro:middleware";

import { site } from "./site";
import { isCrossOriginWrite, isDeclaredTooLarge, json } from "./lib/server/http";
import { reportError } from "./lib/server/observability/errors";
import { log, withRequestContext } from "./lib/server/observability/log";

const SITE_ORIGIN = new URL(site.url).origin;

/**
 * Runs for on-demand routes only: the API and the account page. A
 * prerendered article never reaches this code at request time, so nothing
 * here can make reading slower or take it down.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();

  const requestId = crypto.randomUUID();
  const route = context.routePattern;
  const isApi = context.url.pathname.startsWith("/api/");

  return withRequestContext({ requestId, route }, async () => {
    if (isApi && isCrossOriginWrite(context.request, SITE_ORIGIN)) {
      log("warn", "http.cross_origin_write_refused", { method: context.request.method });
      return json({ error: "Cross-origin request refused.", reason: "cross-origin" }, 403, {
        "x-request-id": requestId,
      });
    }

    if (isApi && isDeclaredTooLarge(context.request)) {
      return json({ error: "That request is too large.", reason: "too-large" }, 413, {
        "x-request-id": requestId,
      });
    }

    let response: Response;
    try {
      response = await next();
    } catch (error) {
      reportError(error, { event: "http.unhandled_error", method: context.request.method });
      response = isApi
        ? json({ error: "Something went wrong on our side.", requestId }, 500)
        : new Response("Something went wrong on our side. Reading is unaffected.", {
            status: 500,
            headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
          });
    }

    if (response.status >= 500) {
      log("error", "http.server_error", {
        status: response.status,
        method: context.request.method,
      });
    }

    /*
     * A redirect or a Response built by a library can carry immutable
     * headers; the id is a convenience, not worth failing the request over.
     */
    try {
      response.headers.set("x-request-id", requestId);
    } catch {
      return response;
    }
    return response;
  });
});
