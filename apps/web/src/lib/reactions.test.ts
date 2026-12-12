import { afterEach, describe, expect, it, vi } from "vitest";

import { forgetReactions, loadReactions } from "./reactions";

const answer = { counts: { like: 2, useful: 0, disagree: 0 }, mine: [] };
const respond = (ok: boolean) =>
  vi.fn(async () => ({ ok, status: ok ? 200 : 500, json: async () => answer }));

afterEach(() => {
  forgetReactions();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("loadReactions", () => {
  it("asks once however many components want the answer", async () => {
    const fetched = respond(true);
    vi.stubGlobal("fetch", fetched);
    await Promise.all([loadReactions("a"), loadReactions("a"), loadReactions("a")]);
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it("asks again for another article, after a change, and once the answer is old", async () => {
    vi.useFakeTimers();
    const fetched = respond(true);
    vi.stubGlobal("fetch", fetched);
    await loadReactions("a");
    await loadReactions("b");
    expect(fetched).toHaveBeenCalledTimes(2);
    forgetReactions();
    await loadReactions("b");
    expect(fetched).toHaveBeenCalledTimes(3);
    vi.advanceTimersByTime(60_000);
    await loadReactions("b");
    expect(fetched).toHaveBeenCalledTimes(4);
  });

  it("does not keep a failure", async () => {
    vi.stubGlobal("fetch", respond(false));
    await expect(loadReactions("a")).rejects.toThrow("500");
    const fetched = respond(true);
    vi.stubGlobal("fetch", fetched);
    await expect(loadReactions("a")).resolves.toEqual(answer);
  });
});
