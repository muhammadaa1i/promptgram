import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { makePost } from "@/test/post-fixtures";

// One server for all tests; each test adds its own handlers with
// `server.use(...)`, written against the shapes of docs/api.md.
// Defaults: an empty feed, no comments, a post titled "Post <id>" and a member with no
// posts, so a test that only lands on "/", "/posts/5" or "/u/anna" needs no
// setup.
export const server = setupServer(
  http.get("/api/v1/posts", () =>
    HttpResponse.json({ items: [], next_cursor: null }),
  ),
  http.get("/api/v1/posts/:id", ({ params }) => {
    const id = Number(params["id"]);
    return HttpResponse.json(makePost({ id, title: `Post ${id}` }));
  }),
  http.get("/api/v1/posts/:id/comments", () =>
    HttpResponse.json({ items: [], next_cursor: null }),
  ),
  http.get("/api/v1/users/:username", ({ params }) =>
    HttpResponse.json({
      username: params["username"],
      created_at: "2026-01-02T10:00:00Z",
      post_count: 0,
      follower_count: 0,
      following_count: 0,
      followed_by_me: false,
    }),
  ),
  http.get("/api/v1/users/:username/posts", () =>
    HttpResponse.json({ items: [], next_cursor: null }),
  ),
);
