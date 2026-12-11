import { describe, expect, it } from "vitest";

import { trustedAvatar } from "./avatar";

describe("trustedAvatar", () => {
  it("keeps the providers' own avatar URLs", () => {
    const github = "https://avatars.githubusercontent.com/u/1?v=4";
    const google = "https://lh3.googleusercontent.com/a/abc=s96-c";
    expect(trustedAvatar(github)).toBe(github);
    expect(trustedAvatar(google)).toBe(google);
  });

  it("drops anything a user could point at their own server", () => {
    for (const image of [
      "https://attacker.example/p.gif",
      "http://avatars.githubusercontent.com/u/1",
      "https://avatars.githubusercontent.com.attacker.example/p.gif",
      "https://attacker.example/?avatars.githubusercontent.com",
      "javascript:alert(1)",
      "not a url",
      "",
    ]) {
      expect(trustedAvatar(image)).toBeNull();
    }
    expect(trustedAvatar(null)).toBeNull();
  });
});
