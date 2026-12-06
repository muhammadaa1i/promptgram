import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { request, requestVoid, setUnauthorizedHandler } from "@/api/client";
import { clearCsrfToken, getCsrfToken, setCsrfToken } from "@/api/csrf";
import { ApiError } from "@/api/errors";
import { server } from "@/test/msw-server";

const API = "/api/v1";
const anything = z.object({ ok: z.boolean() });

afterEach(() => {
  clearCsrfToken();
  setUnauthorizedHandler(null);
});

// Headers arrive at once, the body never finishes: the caller is "in the
// middle of reading" when the abort comes.
function stalledBody(status: number) {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode("{"));
    },
  });
  return new HttpResponse(stream, {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function abortWhileReading(status: number): Promise<unknown> {
  server.use(http.get(`${API}/x`, () => stalledBody(status)));
  const controller = new AbortController();
  const pending = request("GET", "/x", anything, {
    signal: controller.signal,
  }).catch((e: unknown) => e);
  await new Promise((resolve) => setTimeout(resolve, 50));
  controller.abort();
  return pending;
}

describe("abort while the body is read", () => {
  it("passes the abort on from a success body", async () => {
    const err = await abortWhileReading(200);
    expect(err).not.toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ name: "AbortError" });
  });

  it("passes the abort on from an error body, no lost session", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    const err = await abortWhileReading(401);
    expect(err).not.toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ name: "AbortError" });
    expect(handler).not.toHaveBeenCalled();
  });
});

describe("token fetch overlapping a new session", () => {
  it("keeps the token an auth answer stored meanwhile", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const sent: (string | null)[] = [];
    server.use(
      http.get(`${API}/auth/csrf`, async () => {
        await gate;
        return HttpResponse.json({ csrf_token: "old" });
      }),
      http.post(`${API}/posts`, ({ request: req }) => {
        sent.push(req.headers.get("X-CSRF-Token"));
        return HttpResponse.json({ ok: true });
      }),
    );
    const write = request("POST", "/posts", anything, { body: {} });
    await new Promise((resolve) => setTimeout(resolve, 20));
    setCsrfToken("from-login"); // a login answer lands first
    release();
    await write;
    expect(sent).toEqual(["from-login"]);
    expect(getCsrfToken()).toBe("from-login");
  });

  it("does not store a fetch that a logout made obsolete", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.get(`${API}/auth/csrf`, async () => {
        await gate;
        return HttpResponse.json({ csrf_token: "old" });
      }),
      http.post(`${API}/posts`, () => HttpResponse.json({ ok: true })),
    );
    const write = request("POST", "/posts", anything, { body: {} });
    await new Promise((resolve) => setTimeout(resolve, 20));
    clearCsrfToken(); // logout
    release();
    await write;
    expect(getCsrfToken()).toBeNull();
  });
});

describe("401 while getting the token", () => {
  it("tells the lost-session handler", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    server.use(
      http.get(`${API}/auth/csrf`, () =>
        HttpResponse.json(
          { code: "unauthorized", message: "Log in" },
          { status: 401 },
        ),
      ),
    );
    await expect(
      request("POST", "/posts", anything, { body: {} }),
    ).rejects.toMatchObject({ status: 401 });
    expect(handler).toHaveBeenCalledOnce();
  });
});

describe("requestVoid wants a 204", () => {
  it.each([200, 201])("rejects a %i answer", async (status) => {
    setCsrfToken("t");
    server.use(
      http.delete(`${API}/posts/1`, () =>
        HttpResponse.json({ deleted: true }, { status }),
      ),
    );
    await expect(requestVoid("DELETE", "/posts/1")).rejects.toMatchObject({
      status,
      code: "invalid_response",
    });
  });
});
