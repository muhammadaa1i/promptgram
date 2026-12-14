import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/msw-server";
import { allowWrites } from "@/test/handlers";
import { addComment, deleteComment, listComments } from "./comments";
import { errorBody } from "@/test/error-body";

const comment = {
  id: 1,
  post_id: 5,
  author: { id: 2, username: "bo" },
  body: "Nice",
  created_at: "2026-12-06T10:00:00Z",
  edited_at: null,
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

describe("addComment", () => {
  it("posts the body and reads the stored comment", async () => {
    allowWrites();
    let sent: unknown = null;
    server.use(
      http.post("/api/v1/posts/5/comments", async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(comment, { status: 201 });
      }),
    );
    await expect(addComment(5, " Nice ")).resolves.toEqual(comment);
    expect(sent).toEqual({ body: " Nice " });
  });

  it("raises the field of a 422", async () => {
    allowWrites();
    server.use(
      http.post("/api/v1/posts/5/comments", () =>
        HttpResponse.json(
          errorBody("validation_error", "Too long", { body: "Too long" }),
          { status: 422 },
        ),
      ),
    );
    await expect(addComment(5, "x")).rejects.toMatchObject({
      status: 422,
      field: "body",
    });
  });
});

describe("deleteComment", () => {
  it("deletes and answers nothing", async () => {
    allowWrites();
    server.use(
      http.delete(
        "/api/v1/comments/1",
        () => new HttpResponse(null, { status: 204 }),
      ),
    );
    await expect(deleteComment(1)).resolves.toBeUndefined();
  });

  it("raises a 403", async () => {
    allowWrites();
    server.use(
      http.delete("/api/v1/comments/1", () =>
        HttpResponse.json(errorBody("forbidden", "x"), { status: 403 }),
      ),
    );
    await expect(deleteComment(1)).rejects.toMatchObject({ status: 403 });
  });
});
