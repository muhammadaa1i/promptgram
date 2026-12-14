import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { getProfile, listUserPosts } from "./users";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { errorBody } from "@/test/error-body";

const API = "/api/v1";

describe("users api", () => {
  it("getProfile reads /users/{username}", async () => {
    server.use(
      http.get(`${API}/users/anna`, () =>
        HttpResponse.json({
          username: "anna",
          created_at: "2026-12-06T10:00:00Z",
          post_count: 3,
          follower_count: 0,
          following_count: 0,
          followed_by_me: false,
        }),
      ),
    );
    expect((await getProfile("anna")).post_count).toBe(3);
  });

  it("listUserPosts sends the cursor", async () => {
    let cursor: string | null = null;
    server.use(
      http.get(`${API}/users/anna/posts`, ({ request }) => {
        cursor = new URL(request.url).searchParams.get("cursor");
        return HttpResponse.json(makePage([makePost()]));
      }),
    );
    const page = await listUserPosts("anna", "c9");
    expect(cursor).toBe("c9");
    expect(page.items).toHaveLength(1);
  });

  it("encodes the username in the path", async () => {
    let path = "";
    server.use(
      http.get(`${API}/users/:name`, ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json({
          username: "x",
          created_at: "2026-12-06T10:00:00Z",
          post_count: 0,
          follower_count: 0,
          following_count: 0,
          followed_by_me: false,
        });
      }),
    );
    await getProfile("a/b");
    expect(path).toBe("/api/v1/users/a%2Fb");
  });

  it("404 for an unknown user", async () => {
    server.use(
      http.get(`${API}/users/nobody`, () =>
        HttpResponse.json(errorBody("not_found", "x"), { status: 404 }),
      ),
    );
    await expect(getProfile("nobody")).rejects.toMatchObject({ status: 404 });
  });
});
