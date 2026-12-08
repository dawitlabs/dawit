import { describe, expect, it } from "vitest";

import { checkHealth, healthResponse } from "./health";

describe("checkHealth", () => {
  it("is ok when the ping resolves", async () => {
    expect(await checkHealth(async () => {})).toEqual({
      status: "ok",
      checks: { database: "ok" },
    });
  });

  it("reports an unconfigured database as degraded", async () => {
    expect(await checkHealth(null)).toEqual({
      status: "degraded",
      checks: { database: "unconfigured" },
    });
  });

  it("reports a refused connection as unavailable, without the error text", async () => {
    const report = await checkHealth(async () => {
      throw new Error("connect ECONNREFUSED 10.0.0.5:5432 password=secret");
    });
    expect(report).toEqual({ status: "degraded", checks: { database: "unavailable" } });
    expect(JSON.stringify(report)).not.toContain("10.0.0.5");
  });

  it("times out a ping that never answers, and aborts it", async () => {
    let aborted = false;
    const started = Date.now();
    const report = await checkHealth(
      (signal) =>
        new Promise(() => {
          signal.addEventListener("abort", () => {
            aborted = true;
          });
        }),
      50,
    );
    expect(report.checks.database).toBe("timeout");
    expect(aborted).toBe(true);
    expect(Date.now() - started).toBeLessThan(1000);
  });
});

describe("healthResponse", () => {
  it("is 200 when ok and 503 when degraded, never cached", async () => {
    const ok = healthResponse({ status: "ok", checks: { database: "ok" } });
    const down = healthResponse({ status: "degraded", checks: { database: "timeout" } });
    expect(ok.status).toBe(200);
    expect(down.status).toBe(503);
    expect(down.headers.get("cache-control")).toContain("no-store");
    expect(await down.json()).toEqual({ status: "degraded", checks: { database: "timeout" } });
  });
});
