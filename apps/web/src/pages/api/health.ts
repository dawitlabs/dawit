import type { APIRoute } from "astro";

import { getDatabase, pingDatabase } from "../../lib/server/db";
import { checkHealth, healthResponse } from "../../lib/server/health";
import { log } from "../../lib/server/observability/log";

export const prerender = false;

/**
 * `GET /api/health`: 200 when the API can reach its database, 503 when it
 * cannot. The body names the state and nothing else: no host, no version, no
 * error text, nothing a stranger could use to learn the infrastructure.
 */
export const GET: APIRoute = async () => {
  const report = await checkHealth(getDatabase() ? () => pingDatabase() : null);
  if (report.status !== "ok") {
    log("warn", "health.degraded", { database: report.checks.database });
  }
  return healthResponse(report);
};
