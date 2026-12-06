import { afterEach, describe, expect, it, vi } from "vitest";
import { clearCsrfToken, setCsrfToken } from "./csrf";
import { createExecute } from "./execute";
import type { HttpRequest, Transport } from "./types";
import { setUnauthorizedHandler } from "./unauthorized";
import { errorBody } from "@/test/error-body";

const CSRF = "/api/v1/auth/csrf";
const body = (code: string, status: number) =>
  new Response(JSON.stringify(errorBody(code, "m")), { status });
const token = (value: string) =>
  new Response(JSON.stringify({ csrf_token: value }), { status: 200 });
const good = () => new Response("{}", { status: 200 });

const read: HttpRequest = { method: "GET", path: "/posts", options: {} };
const write: HttpRequest = { method: "POST", path: "/posts", options: {} };

/** A fake server: answers by url, one answer per call from each queue. */
function server(answers: Record<string, (() => Response)[]>) {
  const calls: { url: string; csrf: string | null }[] = [];
  const transport: Transport = (url, init) => {
    calls.push({ url, csrf: new Headers(init.headers).get("X-CSRF-Token") });
    const next = answers[url]?.shift();
    if (!next) throw new Error(`unexpected call ${url}`);
    return Promise.resolve(next());
  };
  return { transport, calls };
}

afterEach(() => {
  clearCsrfToken();
  setUnauthorizedHandler(null);
});

describe("execute: reads", () => {
  it("sends a GET with no token and no token fetch", async () => {
    const s = server({ "/api/v1/posts": [good] });
    await createExecute(s.transport)(read);
    expect(s.calls).toEqual([{ url: "/api/v1/posts", csrf: null }]);
  });

  it("throws the ApiError of a failed read, no retry", async () => {
    const s = server({ "/api/v1/posts": [() => body("not_found", 404)] });
    await expect(createExecute(s.transport)(read)).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    expect(s.calls).toHaveLength(1);
  });

  it("does not retry a GET even when csrf_failed comes back", async () => {
    const s = server({ "/api/v1/posts": [() => body("csrf_failed", 403)] });
    await expect(createExecute(s.transport)(read)).rejects.toMatchObject({
      code: "csrf_failed",
    });
    expect(s.calls).toHaveLength(1);
  });
});

describe("execute: writes", () => {
  it("fetches a token first, then sends it", async () => {
    const s = server({ [CSRF]: [() => token("t1")], "/api/v1/posts": [good] });
    await createExecute(s.transport)(write);
    expect(s.calls).toEqual([
      { url: CSRF, csrf: null },
      { url: "/api/v1/posts", csrf: "t1" },
    ]);
  });

  it("reuses the token in memory", async () => {
    setCsrfToken("kept");
    const s = server({ "/api/v1/posts": [good] });
    await createExecute(s.transport)(write);
    expect(s.calls).toEqual([{ url: "/api/v1/posts", csrf: "kept" }]);
  });

  it("on csrf_failed gets a new token and retries once", async () => {
    setCsrfToken("stale");
    const s = server({
      "/api/v1/posts": [() => body("csrf_failed", 403), good],
      [CSRF]: [() => token("fresh")],
    });
    await createExecute(s.transport)(write);
    expect(s.calls.map((c) => c.csrf)).toEqual(["stale", null, "fresh"]);
  });

  it("gives up after one retry (no third call)", async () => {
    setCsrfToken("stale");
    const s = server({
      "/api/v1/posts": [
        () => body("csrf_failed", 403),
        () => body("csrf_failed", 403),
      ],
      [CSRF]: [() => token("fresh")],
    });
    await expect(createExecute(s.transport)(write)).rejects.toMatchObject({
      code: "csrf_failed",
    });
    expect(s.calls).toHaveLength(3);
  });

  it("does not retry another 403", async () => {
    setCsrfToken("t");
    const s = server({ "/api/v1/posts": [() => body("forbidden", 403)] });
    await expect(createExecute(s.transport)(write)).rejects.toMatchObject({
      code: "forbidden",
    });
    expect(s.calls).toHaveLength(1);
  });

  it("tells a custom rule list what to retry (OCP)", async () => {
    const prepare = vi.fn();
    const rule = {
      applies: (e: { status: number }) => e.status === 502,
      prepare,
    };
    const s = server({
      "/api/v1/posts": [() => body("x", 502), good],
    });
    await createExecute(s.transport, [rule])(read);
    expect(prepare).toHaveBeenCalledTimes(1);
    expect(s.calls).toHaveLength(2);
  });
});

describe("execute: lost session", () => {
  it("calls the handler once for a 401", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    setCsrfToken("t");
    const s = server({ "/api/v1/posts": [() => body("unauthorized", 401)] });
    await expect(createExecute(s.transport)(write)).rejects.toMatchObject({
      status: 401,
    });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("calls it once when the 401 comes on the retry", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    setCsrfToken("stale");
    const s = server({
      "/api/v1/posts": [
        () => body("csrf_failed", 403),
        () => body("unauthorized", 401),
      ],
      [CSRF]: [() => token("fresh")],
    });
    await expect(createExecute(s.transport)(write)).rejects.toMatchObject({
      status: 401,
    });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("calls it when the token fetch itself is a 401", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    const s = server({ [CSRF]: [() => body("unauthorized", 401)] });
    await expect(createExecute(s.transport)(write)).rejects.toMatchObject({
      status: 401,
    });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("stays quiet for a 401 on /auth/me (visitor)", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    const s = server({ "/api/v1/auth/me": [() => body("unauthorized", 401)] });
    await expect(
      createExecute(s.transport)({ ...read, path: "/auth/me" }),
    ).rejects.toMatchObject({ status: 401 });
    expect(handler).not.toHaveBeenCalled();
  });

  it("does not call it when the network is down", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    const transport: Transport = () => Promise.reject(new TypeError("down"));
    await expect(createExecute(transport)(read)).rejects.toMatchObject({
      code: "network_error",
    });
    expect(handler).not.toHaveBeenCalled();
  });
});

describe("execute: abort", () => {
  it("rethrows an abort that happens on the retry", async () => {
    setCsrfToken("stale");
    const abort = Object.assign(new Error("x"), { name: "AbortError" });
    const answers = [() => Promise.resolve(body("csrf_failed", 403))];
    const transport: Transport = (url) => {
      if (url === CSRF) return Promise.resolve(token("fresh"));
      const next = answers.shift();
      return next ? next() : Promise.reject(abort);
    };
    await expect(createExecute(transport)(write)).rejects.toBe(abort);
  });
});
