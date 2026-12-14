import { describe, expect, it } from "vitest";
import {
  feedKey,
  followingFeedKey,
  meKey,
  postKey,
  userKey,
  userPostsKey,
} from "./query-keys";

describe("query keys", () => {
  it("match the table in docs/frontend.md", () => {
    expect(meKey).toEqual(["me"]);
    expect(feedKey).toEqual(["feed"]);
    expect(followingFeedKey).toEqual(["feed", "following"]);
    expect(postKey(5)).toEqual(["post", 5]);
    expect(userKey("anna")).toEqual(["user", "anna"]);
    expect(userPostsKey("anna")).toEqual(["user", "anna", "posts"]);
  });

  it("ignore the case of a username, like the API", () => {
    expect(userKey("ANNA")).toEqual(userKey("anna"));
    expect(userPostsKey("Anna")).toEqual(userPostsKey("anna"));
  });
});
