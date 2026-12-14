import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { allowWrites } from "@/test/handlers";
import { errorBody } from "@/test/error-body";
import { server } from "@/test/msw-server";
import { deleteBookmark, putBookmark } from "./bookmarks";

const URL = "/api/v1/posts/5/bookmark";

describe("putBookmark", () => {
  it("sends PUT and reads the answer", async () => {
    allowWrites();
    server.use(http.put(URL, () => HttpResponse.json({ bookmarked: true })));
    await expect(putBookmark(5)).resolves.toEqual({ bookmarked: true });
  });

  it("rejects an answer of the wrong shape", async () => {
    allowWrites();
    server.use(http.put(URL, () => HttpResponse.json({ bookmarked: "yes" })));
    await expect(putBookmark(5)).rejects.toMatchObject({
      code: "invalid_response",
    });
  });

  it("raises the API error", async () => {
    allowWrites();
    server.use(
      http.put(URL, () =>
        HttpResponse.json(errorBody("not_found", "gone"), { status: 404 }),
      ),
    );
    await expect(putBookmark(5)).rejects.toMatchObject({ status: 404 });
  });
});

describe("deleteBookmark", () => {
  it("sends DELETE and reads the answer", async () => {
    allowWrites();
    server.use(
      http.delete(URL, () => HttpResponse.json({ bookmarked: false })),
    );
    await expect(deleteBookmark(5)).resolves.toEqual({ bookmarked: false });
  });
});
