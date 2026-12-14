import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { allowWrites } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { deleteFollow, putFollow } from "./follows";

const FOLLOW = "/api/v1/users/anna/follow";

describe("follows api", () => {
  it("putFollow PUTs and parses the answer", async () => {
    allowWrites();
    server.use(
      http.put(FOLLOW, () =>
        HttpResponse.json({ following: true, follower_count: 4 }),
      ),
    );
    expect(await putFollow("anna")).toEqual({
      following: true,
      follower_count: 4,
    });
  });

  it("deleteFollow DELETEs", async () => {
    allowWrites();
    server.use(
      http.delete(FOLLOW, () =>
        HttpResponse.json({ following: false, follower_count: 3 }),
      ),
    );
    expect((await deleteFollow("anna")).following).toBe(false);
  });

  it("encodes the username in the path", async () => {
    allowWrites();
    let path = "";
    server.use(
      http.put("/api/v1/users/:name/follow", ({ request }) => {
        path = new URL(request.url, "http://x").pathname;
        return HttpResponse.json({ following: true, follower_count: 1 });
      }),
    );
    await putFollow("a b");
    expect(path).toBe("/api/v1/users/a%20b/follow");
  });
});
