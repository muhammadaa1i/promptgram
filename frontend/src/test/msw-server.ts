import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { makePost } from "@/test/post-fixtures";

// One server for all tests; each test adds its own handlers with
// `server.use(...)`, written against the shapes of docs/api.md.
// Defaults: an empty feed and a post titled "Post <id>", so a test that only
// lands on "/" or "/posts/5" needs no setup.
export const server = setupServer(
  http.get("/api/v1/posts", () =>
    HttpResponse.json({ items: [], next_cursor: null }),
  ),
  http.get("/api/v1/posts/:id", ({ params }) => {
    const id = Number(params["id"]);
    return HttpResponse.json(makePost({ id, title: `Post ${id}` }));
  }),
);
