import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { fetchMe, login, logout, register } from "./auth";
import { clearCsrfToken, getCsrfToken, setCsrfToken } from "@/shared/api/csrf";
import { ApiError } from "@/shared/api/errors";
import { anna, useSession } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { errorBody } from "@/test/error-body";

const API = "/api/v1";

afterEach(() => clearCsrfToken());

describe("fetchMe", () => {
  it("returns the member", async () => {
    useSession();
    expect(await fetchMe()).toEqual(anna);
  });

  it("returns null for a visitor (401)", async () => {
    useSession(null);
    expect(await fetchMe()).toBeNull();
  });

  it("throws on a server failure instead of reading it as logged out", async () => {
    server.use(
      http.get(`${API}/auth/me`, () =>
        HttpResponse.json(errorBody("internal_error", "boom"), { status: 500 }),
      ),
    );
    await expect(fetchMe()).rejects.toMatchObject({ status: 500 });
  });
});

/** GET /auth/csrf: counts the calls and hands out t1, t2, ... */
function serveCsrf(status = 200) {
  let calls = 0;
  server.use(
    http.get(`${API}/auth/csrf`, () => {
      calls += 1;
      return status === 200
        ? HttpResponse.json({ csrf_token: `t${calls}` })
        : HttpResponse.json(errorBody("internal_error", "boom"), { status });
    }),
  );
  return () => calls;
}

describe("login, register, logout", () => {
  it("login sends {identifier, password}, then fetches a new token", async () => {
    setCsrfToken("old");
    const csrfCalls = serveCsrf();
    let sent: unknown = null;
    server.use(
      http.post(`${API}/auth/login`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(anna);
      }),
    );
    const user = await login({ identifier: "ALICE", password: "secret-pass" });
    expect(user).toEqual(anna);
    expect(sent).toEqual({ identifier: "ALICE", password: "secret-pass" });
    expect(csrfCalls()).toBe(1);
    expect(getCsrfToken()).toBe("t1");
  });

  it("login failure is an ApiError and keeps the token", async () => {
    setCsrfToken("old");
    const csrfCalls = serveCsrf();
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json(
          errorBody("invalid_credentials", "Wrong login or password"),
          { status: 401 },
        ),
      ),
    );
    const err = await login({ identifier: "a", password: "b" }).catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ code: "invalid_credentials" });
    expect(getCsrfToken()).toBe("old");
    expect(csrfCalls()).toBe(0);
  });

  it("login still works when the new token cannot be fetched", async () => {
    setCsrfToken("old");
    serveCsrf(500);
    server.use(http.post(`${API}/auth/login`, () => HttpResponse.json(anna)));
    await expect(
      login({ identifier: "anna", password: "secret-pass" }),
    ).resolves.toEqual(anna);
    expect(getCsrfToken()).toBeNull();
  });

  it("register returns the user, then fetches a new token", async () => {
    setCsrfToken("old");
    const csrfCalls = serveCsrf();
    server.use(
      http.post(`${API}/auth/register`, () =>
        HttpResponse.json(anna, { status: 201 }),
      ),
    );
    const body = { username: "anna", email: "a@b.co", password: "12345678" };
    expect(await register(body)).toEqual(anna);
    expect(csrfCalls()).toBe(1);
    expect(getCsrfToken()).toBe("t1");
  });

  it("register 409 carries the field and fetches no token", async () => {
    setCsrfToken("old");
    const csrfCalls = serveCsrf();
    server.use(
      http.post(`${API}/auth/register`, () =>
        HttpResponse.json(
          errorBody("conflict", "Already exists", {
            username: "is already taken",
          }),
          { status: 409 },
        ),
      ),
    );
    const body = { username: "anna", email: "a@b.co", password: "12345678" };
    await expect(register(body)).rejects.toMatchObject({
      status: 409,
      field: "username",
    });
    expect(csrfCalls()).toBe(0);
    expect(getCsrfToken()).toBe("old");
  });

  it("logout takes a 204, then fetches a token for the new visit", async () => {
    setCsrfToken("old");
    const csrfCalls = serveCsrf();
    server.use(
      http.post(`${API}/auth/logout`, ({ request }) => {
        expect(request.headers.get("X-CSRFToken")).toBe("old");
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await logout();
    expect(csrfCalls()).toBe(1);
    expect(getCsrfToken()).toBe("t1");
  });
});
