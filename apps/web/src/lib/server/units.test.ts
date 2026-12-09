import { describe, expect, it } from "vitest";

import { isFreshSession, FRESH_SESSION_SECONDS } from "./account";
import { renderCommentBody } from "./comments";
import { mailCapabilityFor } from "./mail";
import { addressKey } from "./rate-limit";
import {
  bucketFor,
  MIN_SAMPLES_FOR_PERCENTILE,
  normaliseRoute,
  p75FromBuckets,
  vitalsPayload,
} from "./vitals";

describe("comment rendering", () => {
  it("strips heading ids so a comment cannot take over an article's anchor", async () => {
    const html = await renderCommentBody("#### Install\n\n##### Usage");
    expect(html).toContain("<h4>Install</h4>");
    expect(html).toContain("<h5>Usage</h5>");
    expect(html).not.toMatch(/\bid=/);
  });

  it("still drops script, handlers and javascript: links", async () => {
    const html = await renderCommentBody(
      "<script>alert(1)</script><img src=x onerror=alert(1)> [x](javascript:alert(1))",
    );
    expect(html).not.toMatch(/<script|onerror|javascript:|<img/i);
  });
});

describe("mail capability", () => {
  it.each([
    [undefined, undefined, "disabled"],
    ["", "", "disabled"],
    ["re_abcdefgh123", "noreply@dawit.dev", "configured"],
    ["re_abcdefgh123", undefined, "misconfigured"],
    [undefined, "noreply@dawit.dev", "misconfigured"],
    ["sk_live_notresend", "noreply@dawit.dev", "misconfigured"],
    ["re_abcdefgh123", "not an address", "misconfigured"],
  ] as const)("key %s, sender %s is %s", (key, sender, expected) => {
    expect(mailCapabilityFor(key, sender)).toBe(expected);
  });
});

describe("account deletion freshness", () => {
  it("accepts a recent sign-in and refuses an old one", () => {
    const now = new Date("2026-12-08T12:00:00Z");
    expect(isFreshSession(new Date(now.getTime() - 60_000), now)).toBe(true);
    expect(isFreshSession(new Date(now.getTime() - (FRESH_SESSION_SECONDS + 1) * 1000), now)).toBe(
      false,
    );
  });
});

describe("rate-limit address keys", () => {
  it("never contains the address and changes every day", () => {
    const today = addressKey("203.0.113.9", new Date("2026-12-08T10:00:00Z"));
    expect(today).not.toContain("203");
    expect(addressKey("203.0.113.9", new Date("2026-12-08T23:00:00Z"))).toBe(today);
    expect(addressKey("203.0.113.9", new Date("2026-12-09T01:00:00Z"))).not.toBe(today);
  });
});

describe("field vitals", () => {
  const published = new Set(["contrast-as-a-build-gate"]);

  it("keeps known routes, collapses tags and folds everything else", () => {
    expect(normaliseRoute("/", published)).toBe("/");
    expect(normaliseRoute("/writing/contrast-as-a-build-gate/", published)).toBe(
      "/writing/contrast-as-a-build-gate/",
    );
    expect(normaliseRoute("/writing/not-published/", published)).toBe("other");
    expect(normaliseRoute("/tags/css/", published)).toBe("/tags/[tag]/");
    expect(normaliseRoute("/about/?ref=newsletter&email=a@b.c", published)).toBe("/about/");
    expect(normaliseRoute("/no/such/page", published)).toBe("other");
  });

  it("buckets values where the thresholds sit", () => {
    expect(bucketFor("INP", 180)).toBe(200);
    expect(bucketFor("INP", 201)).toBe(250);
    expect(bucketFor("LCP", 2400)).toBe(2500);
    expect(bucketFor("LCP", 99_000)).toBe(30_000);
    expect(bucketFor("CLS", 0.093)).toBe(100);
    expect(bucketFor("CLS", 0)).toBe(10);
  });

  it("will not report a percentile from too few samples", () => {
    expect(p75FromBuckets([{ bucket: 200, count: MIN_SAMPLES_FOR_PERCENTILE - 1 }])).toEqual({
      status: "insufficient",
      samples: MIN_SAMPLES_FOR_PERCENTILE - 1,
    });
    expect(
      p75FromBuckets([
        { bucket: 100, count: 60 },
        { bucket: 400, count: 40 },
      ]),
    ).toEqual({ status: "ok", p75: 400, samples: 100 });
  });

  it("rejects payloads with extra fields, unknown metrics or absurd values", () => {
    const ok = { path: "/", metrics: [{ name: "LCP", value: 1200 }] };
    expect(vitalsPayload.safeParse(ok).success).toBe(true);
    expect(vitalsPayload.safeParse({ ...ok, userId: "x" }).success).toBe(false);
    expect(
      vitalsPayload.safeParse({ path: "/", metrics: [{ name: "FID", value: 1 }] }).success,
    ).toBe(false);
    expect(
      vitalsPayload.safeParse({ path: "/", metrics: [{ name: "LCP", value: -1 }] }).success,
    ).toBe(false);
    expect(vitalsPayload.safeParse({ path: "/", metrics: [] }).success).toBe(false);
  });
});
