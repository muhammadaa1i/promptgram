import { http, HttpResponse } from "msw";
import { server } from "@/test/msw-server";
import { errorBody } from "@/test/error-body";

// Answer shapes of docs/api.md.
export const anna = {
  id: 1,
  username: "anna",
  email: "anna@example.com",
  created_at: "2026-12-06T10:00:00Z",
};

/** GET /auth/me: a member (default) or a visitor (null = 401). */
export function useSession(user: typeof anna | null = anna) {
  server.use(
    http.get("/api/v1/auth/me", () =>
      user
        ? HttpResponse.json(user)
        : HttpResponse.json(errorBody("unauthorized", "Log in first"), {
            status: 401,
          }),
    ),
  );
}

/** GET /auth/csrf, which the first write of a test asks for. */
export function allowWrites() {
  server.use(
    http.get("/api/v1/auth/csrf", () =>
      HttpResponse.json({ csrf_token: "test-token" }),
    ),
  );
}
