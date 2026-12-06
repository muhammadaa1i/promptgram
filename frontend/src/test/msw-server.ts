import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

// One server for all tests; each test adds its own handlers with
// `server.use(...)`, written against the shapes of docs/api.md.
// Default: an empty feed, so a test that only lands on "/" needs no setup.
export const server = setupServer(
  http.get("/api/v1/posts", () =>
    HttpResponse.json({ items: [], next_cursor: null }),
  ),
);
