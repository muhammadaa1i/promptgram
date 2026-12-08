import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { request, requestVoid, setUnauthorizedHandler } from "./client";
import { clearCsrfToken, setCsrfToken } from "./csrf";
import { ApiError } from "./errors";
import { server } from "@/test/msw-server";
import { errorBody } from "@/test/error-body";

const API = "/api/v1";
const anything = z.object({ ok: z.boolean() });

function failWith(path: string, status: number, body: unknown, init = {}) {
  server.use(
    http.get(`${API}${path}`, () =>
      HttpResponse.json(body as never, { status, ...init }),
    ),
  );
}

afterEach(() => {
  clearCsrfToken();
  setUnauthorizedHandler(null);
});

describe("error mapping", () => {
  it("maps {error: {code, message, fields}} onto ApiError", async () => {
    failWith(
      "/x",
      409,
      errorBody("conflict", "Already exists", {
        username: "is already taken",
      }),
    );
    const err = await request("GET", "/x", anything).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({
      status: 409,
      code: "conflict",
      message: "Already exists",
      fields: { username: "is already taken" },
      field: "username",
      retryAfter: null,
    });
  });

  it("keeps every field of a 422, the first one as `field`", async () => {
    failWith(
      "/x",
      422,
      errorBody("validation_error", "Invalid", {
        title: "is required",
        prompt: "is too short",
      }),
    );
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      fields: { title: "is required", prompt: "is too short" },
      field: "title",
    });
  });

  it("has no fields when the answer names none", async () => {
    failWith("/x", 500, errorBody("internal_error", "boom"));
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      fields: {},
      field: null,
    });
  });

  it("falls back to the status for the old flat body", async () => {
    failWith("/x", 404, { code: "not_found", message: "gone" });
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      status: 404,
      code: "not_found",
      message: "Request failed (404)",
    });
  });

  it("falls back to the status when a field reason is not text", async () => {
    failWith("/x", 422, {
      error: { code: "validation_error", message: "x", fields: { a: 1 } },
    });
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      status: 422,
      code: "unknown",
      fields: {},
    });
  });

  it("reads Retry-After on a 429", async () => {
    failWith("/x", 429, errorBody("rate_limited", "slow down"), {
      headers: { "Retry-After": "42" },
    });
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      code: "rate_limited",
      retryAfter: 42,
    });
  });

  it("maps the 413 JSON of nginx and of the api", async () => {
    failWith(
      "/x",
      413,
      errorBody("payload_too_large", "Request body is too large"),
    );
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      status: 413,
      code: "payload_too_large",
    });
  });

  it.each([
    [415, "unsupported_file_type"],
    [413, "file_too_large"],
    [409, "attachment_limit"],
  ] as const)("keeps the upload code %i %s", async (status, code) => {
    failWith("/x", status, errorBody(code, "no"));
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      status,
      code,
    });
  });

  it("still knows a 413 whose body is not ours", async () => {
    server.use(
      http.get(
        `${API}/x`,
        () => new HttpResponse("<h1>413</h1>", { status: 413 }),
      ),
    );
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      status: 413,
      code: "payload_too_large",
    });
  });

  it("turns an unknown code into 'unknown'", async () => {
    failWith("/x", 418, errorBody("teapot", "no"));
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      status: 418,
      code: "unknown",
    });
  });

  it("builds an error from the status when the body is not ours", async () => {
    server.use(
      http.get(
        `${API}/x`,
        () => new HttpResponse("<h1>502</h1>", { status: 502 }),
      ),
    );
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      status: 502,
      code: "internal_error",
    });
  });

  it("reports a network failure as status 0", async () => {
    server.use(http.get(`${API}/x`, () => HttpResponse.error()));
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      status: 0,
      code: "network_error",
    });
  });

  it("rejects an answer that does not match the schema", async () => {
    server.use(http.get(`${API}/x`, () => HttpResponse.json({ ok: "yes" })));
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      status: 200,
      code: "invalid_response",
    });
  });

  it("rejects a success answer that is not JSON", async () => {
    server.use(http.get(`${API}/x`, () => new HttpResponse("hello")));
    await expect(request("GET", "/x", anything)).rejects.toMatchObject({
      code: "invalid_response",
    });
  });

  it("lets an abort through unchanged", async () => {
    server.use(http.get(`${API}/x`, () => HttpResponse.json({ ok: true })));
    const controller = new AbortController();
    controller.abort();
    const err = await request("GET", "/x", anything, {
      signal: controller.signal,
    }).catch((e: unknown) => e);
    expect(err).not.toBeInstanceOf(ApiError);
  });
});

describe("lost session", () => {
  const unauthorized = errorBody("unauthorized", "Log in");

  it("calls the handler on a 401 from a normal call", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    failWith("/posts", 401, unauthorized);
    await expect(request("GET", "/posts", anything)).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(handler).toHaveBeenCalledOnce();
  });

  it("does not call it for /auth/me (401 = visitor)", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    failWith("/auth/me", 401, unauthorized);
    await expect(request("GET", "/auth/me", anything)).rejects.toMatchObject({
      status: 401,
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it("does not call it for a failed login", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    setCsrfToken("t");
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json(
          errorBody("invalid_credentials", "Wrong login or password"),
          { status: 401 },
        ),
      ),
    );
    await expect(
      requestVoid("POST", "/auth/login", { body: {} }),
    ).rejects.toMatchObject({ code: "invalid_credentials" });
    expect(handler).not.toHaveBeenCalled();
  });
});

describe("no content", () => {
  it("accepts a 204 without a schema", async () => {
    setCsrfToken("t");
    server.use(
      http.delete(
        `${API}/comments/1`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );
    await expect(requestVoid("DELETE", "/comments/1")).resolves.toBeUndefined();
  });
});
