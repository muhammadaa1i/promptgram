import { afterEach, describe, expect, it, vi } from "vitest";
import { createTokenSource } from "./csrf-token";
import { clearCsrfToken, getCsrfToken, setCsrfToken } from "./csrf";
import type { Transport } from "./types";

const answer = (token: string) =>
  new Response(JSON.stringify({ csrf_token: token }), { status: 200 });

afterEach(() => clearCsrfToken());

describe("createTokenSource", () => {
  it("returns the token in memory without a request", async () => {
    setCsrfToken("known");
    const transport = vi.fn<Transport>();
    await expect(createTokenSource(transport)()).resolves.toBe("known");
    expect(transport).not.toHaveBeenCalled();
  });

  it("fetches one when there is none, and stores it", async () => {
    const transport = vi.fn<Transport>(() => Promise.resolve(answer("new")));
    await expect(createTokenSource(transport)()).resolves.toBe("new");
    expect(transport.mock.calls[0]?.[0]).toBe("/api/v1/auth/csrf");
    expect(getCsrfToken()).toBe("new");
  });

  it("shares one fetch between parallel callers", async () => {
    const transport = vi.fn<Transport>(() => Promise.resolve(answer("one")));
    const token = createTokenSource(transport);
    const all = await Promise.all([token(), token(), token(), token()]);
    expect(all).toEqual(["one", "one", "one", "one"]);
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it("does not remember a failed fetch: the next call asks again", async () => {
    const transport = vi
      .fn<Transport>()
      .mockResolvedValueOnce(new Response("{}", { status: 500 }))
      .mockResolvedValueOnce(answer("later"));
    const token = createTokenSource(transport);
    await expect(token()).rejects.toMatchObject({ status: 500 });
    await expect(token()).resolves.toBe("later");
    expect(transport).toHaveBeenCalledTimes(2);
  });

  it("lets a newer token (login) win over a fetch in flight", async () => {
    let release: (res: Response) => void = () => {};
    const transport: Transport = () =>
      new Promise<Response>((resolve) => {
        release = resolve;
      });
    const pending = createTokenSource(transport)();
    setCsrfToken("from-login");
    release(answer("stale-fetch"));
    await expect(pending).resolves.toBe("from-login");
    expect(getCsrfToken()).toBe("from-login");
  });

  it("passes a 401 on the fetch through as an ApiError", async () => {
    const transport: Transport = () =>
      Promise.resolve(
        new Response(JSON.stringify({ code: "unauthorized", message: "x" }), {
          status: 401,
        }),
      );
    await expect(createTokenSource(transport)()).rejects.toMatchObject({
      status: 401,
      code: "unauthorized",
    });
  });

  it("rejects an answer without a token", async () => {
    const transport: Transport = () =>
      Promise.resolve(new Response("{}", { status: 200 }));
    await expect(createTokenSource(transport)()).rejects.toMatchObject({
      code: "invalid_response",
    });
  });
});
