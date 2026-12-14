import { describe, expect, it } from "vitest";
import { withFollow } from "./profile-patch";

describe("withFollow", () => {
  it("sets the flag and the count, keeping other fields", () => {
    const old = { username: "bob", follower_count: 1, followed_by_me: false };
    expect(withFollow(old, true, 2)).toEqual({
      username: "bob",
      follower_count: 2,
      followed_by_me: true,
    });
  });

  it("never goes below 0", () => {
    const old = { follower_count: 0, followed_by_me: true };
    expect(withFollow(old, false, -1)).toMatchObject({ follower_count: 0 });
  });

  it("leaves anything else alone", () => {
    expect(withFollow(undefined, true, 1)).toBeUndefined();
    expect(withFollow({ a: 1 }, true, 1)).toEqual({ a: 1 });
  });
});
