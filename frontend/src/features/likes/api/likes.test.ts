import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { server } from "@/test/msw-server";
import { allowWrites } from "@/test/handlers";
import { deleteLike, putLike } from "./likes";
import { errorBody } from "@/test/error-body";

describe("likes api", () => {
  it("puts a like and reads the answer", async () => {
    allowWrites();
    server.use(
      http.put("/api/v1/posts/7/like", () =>
        HttpResponse.json({ liked: true, like_count: 4 }),
      ),
    );
    await expect(putLike(7)).resolves.toEqual({ liked: true, like_count: 4 });
  });

  it("deletes a like and reads the answer", async () => {
    allowWrites();
    server.use(
      http.delete("/api/v1/posts/7/like", () =>
        HttpResponse.json({ liked: false, like_count: 3 }),
      ),
    );
    await expect(deleteLike(7)).resolves.toEqual({
      liked: false,
      like_count: 3,
    });
  });

  it("rejects an answer of the wrong shape", async () => {
    allowWrites();
    server.use(
      http.put("/api/v1/posts/7/like", () =>
        HttpResponse.json({ liked: "yes" }),
      ),
    );
    await expect(putLike(7)).rejects.toMatchObject({
      code: "invalid_response",
    });
  });

  it("raises ApiError for a deleted post", async () => {
    allowWrites();
    server.use(
      http.put("/api/v1/posts/7/like", () =>
        HttpResponse.json(errorBody("not_found", "gone"), { status: 404 }),
      ),
    );
    await expect(putLike(7)).rejects.toBeInstanceOf(ApiError);
  });
});
