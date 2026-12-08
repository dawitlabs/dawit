import { afterEach, describe, expect, it } from "vitest";

import { reportError, setErrorReporter, type ErrorContext } from "./errors";
import { captureLogs, log, withRequestContext } from "./log";
import { describeError, redact, redactString } from "./redact";

describe("redact", () => {
  it("removes values under secret-looking keys, however deep", () => {
    const out = redact({
      password: "hunter2hunter2",
      nested: { sessionToken: "abc", cookie: "blog.session_token=x", ok: 1 },
      headers: { authorization: "Bearer x", "x-forwarded-for": "203.0.113.9" },
      email: "a@b.co",
      ip: "203.0.113.9",
    });
    expect(JSON.stringify(out)).not.toMatch(
      /hunter2|abc|session_token|Bearer x|203\.0\.113\.9|a@b\.co/,
    );
    expect(out).toMatchObject({ nested: { ok: 1 } });
  });

  it("scrubs secrets by shape inside innocent strings", () => {
    const text = redactString(
      "failed for reader@example.com with re_ABCdef123456789 at postgresql://u:p@host/db, Bearer eyJhbGciOi.payload.sig",
    );
    expect(text).not.toContain("reader@example.com");
    expect(text).not.toContain("re_ABCdef123456789");
    expect(text).not.toContain("u:p@host");
    expect(text).not.toContain("eyJhbGciOi");
    expect(text).toContain("[email]");
  });

  it("describes an error without leaking its message's secrets", () => {
    const described = describeError(new Error("no user someone@example.org"));
    expect(described.name).toBe("Error");
    expect(described.message).toBe("no user [email]");
    expect(describeError("plain").name).toBe("NonError");
  });
});

describe("log", () => {
  let restore: (() => void) | undefined;
  afterEach(() => restore?.());

  it("writes one JSON line with event, level, and the request id in scope", () => {
    const lines: string[] = [];
    restore = captureLogs((_level, line) => lines.push(line));

    withRequestContext({ requestId: "req-1", route: "/api/comments" }, () =>
      log("info", "comment.created", { commentId: "c1", email: "x@y.zz" }),
    );

    const entry = JSON.parse(lines[0] ?? "{}") as Record<string, unknown>;
    expect(entry).toMatchObject({
      level: "info",
      event: "comment.created",
      requestId: "req-1",
      route: "/api/comments",
      commentId: "c1",
      email: "[redacted]",
    });
  });

  it("never throws when the sink fails", () => {
    restore = captureLogs(() => {
      throw new Error("disk full");
    });
    expect(() => log("error", "x")).not.toThrow();
  });
});

describe("reportError", () => {
  let restore: (() => void) | undefined;
  afterEach(() => {
    restore?.();
    setErrorReporter(null);
  });

  it("logs a scrubbed error and forwards it to the reporter", async () => {
    const lines: string[] = [];
    restore = captureLogs((_level, line) => lines.push(line));
    const captured: { error: unknown; context: ErrorContext }[] = [];
    setErrorReporter({ capture: async (error, context) => void captured.push({ error, context }) });

    reportError(new Error("db down for a@b.co"), { event: "comment.write_failed" });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(lines[0]).toContain('"event":"comment.write_failed"');
    expect(lines[0]).not.toContain("a@b.co");
    expect(captured).toHaveLength(1);
  });

  it("does not throw, or reject the caller, when the reporter fails", async () => {
    const lines: string[] = [];
    restore = captureLogs((_level, line) => lines.push(line));
    setErrorReporter({
      capture: async () => {
        throw new Error("sentry unreachable");
      },
    });

    expect(() => reportError(new Error("x"), { event: "x.failed" })).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(lines.some((line) => line.includes("observability.report_failed"))).toBe(true);
  });
});
