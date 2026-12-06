import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/msw-server";
import { listComments } from "./comments";

const comment = {
  id: 1,
  post_id: 5,
  author: { username: "bo" },
  body: "Nice",
  created_at: "2026-12-06T10:00:00Z",
};

describe("listComments", () => {
  it("reads a page", async () => {
    server.use(
      http.get("/api/v1/posts/5/comments", () =>
        HttpResponse.json({ items: [comment], next_cursor: "c2" }),
      ),
    );
    await expect(listComments(5)).resolves.toEqual({
      items: [comment],
      next_cursor: "c2",
    });
  });

  it("sends the cursor", async () => {
    let seen: string | null = null;
    server.use(
      http.get("/api/v1/posts/5/comments", ({ request }) => {
        seen = new URL(request.url).searchParams.get("cursor");
        return HttpResponse.json({ items: [], next_cursor: null });
      }),
    );
    await listComments(5, "abc");
    expect(seen).toBe("abc");
  });

  it("rejects a comment of the wrong shape", async () => {
    server.use(
      http.get("/api/v1/posts/5/comments", () =>
        HttpResponse.json({ items: [{ id: "x" }], next_cursor: null }),
      ),
    );
    await expect(listComments(5)).rejects.toMatchObject({
      code: "invalid_response",
    });
  });
});
