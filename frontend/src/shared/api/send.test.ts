import { describe, expect, it, vi } from "vitest";
import { send } from "./send";
import type { HttpRequest, Transport } from "./types";

const ok = () => Promise.resolve(new Response("{}", { status: 200 }));
const get: HttpRequest = { method: "GET", path: "/posts", options: {} };

function sentWith(req: HttpRequest, csrf: string | null) {
  const transport = vi.fn<Transport>(ok);
  return send(transport, req, csrf).then(() => {
    const call = transport.mock.calls[0];
    if (!call) throw new Error("transport was not called");
    return call;
  });
}

describe("send", () => {
  it("sends Accept, same-origin credentials and the built URL", async () => {
    const [url, init] = await sentWith(
      { ...get, options: { query: { limit: 5 } } },
      null,
    );
    expect(url).toBe("/api/v1/posts?limit=5");
    expect(init.method).toBe("GET");
    expect(init.credentials).toBe("same-origin");
    expect(new Headers(init.headers).get("Accept")).toBe("application/json");
  });

  it("sets the CSRF header only when a token is given", async () => {
    const [, withToken] = await sentWith(get, "tok");
    const [, without] = await sentWith(get, null);
    expect(new Headers(withToken.headers).get("X-CSRF-Token")).toBe("tok");
    expect(new Headers(without.headers).has("X-CSRF-Token")).toBe(false);
  });

  it("sends a JSON body with its content type", async () => {
    const [, init] = await sentWith(
      { method: "POST", path: "/posts", options: { body: { a: 1 } } },
      "t",
    );
    expect(init.body).toBe('{"a":1}');
    expect(new Headers(init.headers).get("Content-Type")).toBe(
      "application/json",
    );
  });

  it("leaves the content type to the browser for FormData", async () => {
    const [, init] = await sentWith(
      { method: "POST", path: "/x", options: { body: new FormData() } },
      "t",
    );
    expect(new Headers(init.headers).has("Content-Type")).toBe(false);
  });

  it("forwards the abort signal", async () => {
    const signal = new AbortController().signal;
    const [, init] = await sentWith({ ...get, options: { signal } }, null);
    expect(init.signal).toBe(signal);
  });

  it("turns a failed fetch into a network_error", async () => {
    const transport: Transport = () => Promise.reject(new TypeError("down"));
    await expect(send(transport, get, null)).rejects.toMatchObject({
      status: 0,
      code: "network_error",
    });
  });

  it("lets an abort of its own call pass through unchanged", async () => {
    const ctrl = new AbortController();
    ctrl.abort();
    const abort = new DOMException("aborted", "AbortError");
    const transport: Transport = () => Promise.reject(abort);
    await expect(
      send(transport, { ...get, options: { signal: ctrl.signal } }, null),
    ).rejects.toBe(abort);
  });

  it("recognises an abort by its name, with or without a signal", async () => {
    const abort = Object.assign(new Error("x"), { name: "AbortError" });
    const transport: Transport = () => Promise.reject(abort);
    await expect(send(transport, get, null)).rejects.toBe(abort);
  });
});
