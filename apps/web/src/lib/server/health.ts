/**
 * Health of the dynamic side of the site: the API and the database behind it.
 *
 * Reading is not part of this. Articles are prerendered files on a CDN and
 * depend on nothing here, so a 503 from this check means "comments and
 * accounts are down", never "the site is down".
 */

type DatabaseState = "ok" | "unconfigured" | "unavailable" | "timeout";

export type HealthReport = {
  status: "ok" | "degraded";
  checks: { database: DatabaseState };
};

/** Short enough to answer a probe quickly, long enough for a cold Neon compute to wake. */
const DATABASE_TIMEOUT_MS = 2500;

export type Ping = (signal: AbortSignal) => Promise<void>;

/**
 * Pings the database once, bounded by `timeoutMs`.
 *
 * `ping` is null when no database is configured, which is reported as its own
 * state: a production deployment that has lost its connection string should
 * page someone, and "unconfigured" says why without saying anything about the
 * infrastructure.
 */
export async function checkHealth(
  ping: Ping | null,
  timeoutMs = DATABASE_TIMEOUT_MS,
): Promise<HealthReport> {
  const database = await checkDatabase(ping, timeoutMs);
  return { status: database === "ok" ? "ok" : "degraded", checks: { database } };
}

async function checkDatabase(ping: Ping | null, timeoutMs: number): Promise<DatabaseState> {
  if (!ping) return "unconfigured";

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve("timeout");
    }, timeoutMs);
  });

  try {
    return await Promise.race([ping(controller.signal).then(() => "ok" as const), timedOut]);
  } catch {
    return "unavailable";
  } finally {
    clearTimeout(timer);
  }
}

export function healthResponse(report: HealthReport): Response {
  return new Response(JSON.stringify(report), {
    status: report.status === "ok" ? 200 : 503,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store, max-age=0",
    },
  });
}
