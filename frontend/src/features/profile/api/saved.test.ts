import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { listSavedPosts } from "./saved";

describe("saved api", () => {
  it("reads /me/bookmarks with the cursor", async () => {
    let cursor: string | null = null;
    server.use(
      http.get("/api/v1/me/bookmarks", ({ request }) => {
        cursor = new URL(request.url).searchParams.get("cursor");
        return HttpResponse.json(makePage([makePost()]));
      }),
    );
    const page = await listSavedPosts("c9");
    expect(cursor).toBe("c9");
    expect(page.items).toHaveLength(1);
  });
});
