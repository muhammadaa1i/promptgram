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

describe("login, register, logout", () => {
  it("login sends {login, password} and keeps the new token", async () => {
    setCsrfToken("old");
    let sent: unknown = null;
    server.use(
      http.post(`${API}/auth/login`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ user: anna, csrf_token: "new" });
      }),
    );
    const user = await login({ identifier: "ALICE", password: "secret-pass" });
    expect(user).toEqual(anna);
    expect(sent).toEqual({ identifier: "ALICE", password: "secret-pass" });
    expect(getCsrfToken()).toBe("new");
  });

  it("login failure is an ApiError", async () => {
    setCsrfToken("old");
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
  });

  it("register returns the user and keeps the new token", async () => {
    setCsrfToken("old");
    server.use(
      http.post(`${API}/auth/register`, () =>
        HttpResponse.json({ user: anna, csrf_token: "fresh" }, { status: 201 }),
      ),
    );
    const body = { username: "anna", email: "a@b.co", password: "12345678" };
    expect(await register(body)).toEqual(anna);
    expect(getCsrfToken()).toBe("fresh");
  });

  it("register 409 carries the field", async () => {
    setCsrfToken("old");
    server.use(
      http.post(`${API}/auth/register`, () =>
        HttpResponse.json(
          errorBody("conflict", "Username taken", {
            username: "Username taken",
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
  });

  it("logout takes a 204 and drops the dead token", async () => {
    setCsrfToken("old");
    server.use(
      http.post(`${API}/auth/logout`, ({ request }) => {
        expect(request.headers.get("X-CSRFToken")).toBe("old");
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await logout();
    expect(getCsrfToken()).toBeNull();
  });
});
