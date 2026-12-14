import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import {
  createPost,
  deletePost,
  getPost,
  listPosts,
  updatePost,
} from "./posts";
import { allowWrites } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { errorBody } from "@/test/error-body";

const API = "/api/v1";

describe("listPosts", () => {
  it("asks for the first page without a cursor", async () => {
    let url = "";
    server.use(
      http.get(`${API}/posts`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(makePage([makePost()], "c1"));
      }),
    );
    const page = await listPosts();
    expect(new URL(url).search).toBe("");
    expect(page.next_cursor).toBe("c1");
    expect(page.items[0]?.title).toBe("Summarise a paper");
  });

  it("sends the cursor as given", async () => {
    let cursor: string | null = null;
    server.use(
      http.get(`${API}/posts`, ({ request }) => {
        cursor = new URL(request.url).searchParams.get("cursor");
        return HttpResponse.json(makePage([]));
      }),
    );
    await listPosts("a b+c");
    expect(cursor).toBe("a b+c");
  });

  it("sends following=1 only for the following feed", async () => {
    let search = "";
    server.use(
      http.get(`${API}/posts`, ({ request }) => {
        search = new URL(request.url).search;
        return HttpResponse.json(makePage([]));
      }),
    );
    await listPosts(undefined, undefined, true);
    expect(search).toBe("?following=1");
    await listPosts("c1", undefined, false);
    expect(search).toBe("?cursor=c1");
  });

  it("fails with invalid_response when the shape is wrong", async () => {
    server.use(http.get(`${API}/posts`, () => HttpResponse.json({ items: 1 })));
    await expect(listPosts()).rejects.toMatchObject({
      code: "invalid_response",
    });
  });
});

describe("getPost", () => {
  it("returns the post", async () => {
    server.use(
      http.get(`${API}/posts/7`, () => HttpResponse.json(makePost({ id: 7 }))),
    );
    expect((await getPost(7)).id).toBe(7);
  });

  it("throws not_found for an unknown id", async () => {
    server.use(
      http.get(`${API}/posts/9`, () =>
        HttpResponse.json(errorBody("not_found", "x"), { status: 404 }),
      ),
    );
    const err = await getPost(9).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 404, code: "not_found" });
  });
});

describe("writes", () => {
  it("createPost sends the body exactly as given", async () => {
    allowWrites();
    let sent: unknown = null;
    server.use(
      http.post(`${API}/posts`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(makePost({ id: 2 }), { status: 201 });
      }),
    );
    const body = { title: " t ", prompt: "  p\n", model: "m", description: "" };
    expect((await createPost(body)).id).toBe(2);
    expect(sent).toEqual(body);
  });

  it("updatePost sends only the patch", async () => {
    allowWrites();
    let sent: unknown = null;
    server.use(
      http.patch(`${API}/posts/4`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(makePost({ id: 4, title: "new" }));
      }),
    );
    expect((await updatePost(4, { title: "new" })).title).toBe("new");
    expect(sent).toEqual({ title: "new" });
  });

  it("deletePost takes a 204", async () => {
    allowWrites();
    server.use(
      http.delete(
        `${API}/posts/4`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );
    await expect(deletePost(4)).resolves.toBeUndefined();
  });

  it("a 403 on edit is an ApiError forbidden", async () => {
    allowWrites();
    server.use(
      http.patch(`${API}/posts/4`, () =>
        HttpResponse.json(errorBody("forbidden", "no"), { status: 403 }),
      ),
    );
    await expect(updatePost(4, { title: "x" })).rejects.toMatchObject({
      status: 403,
      code: "forbidden",
    });
  });
});
