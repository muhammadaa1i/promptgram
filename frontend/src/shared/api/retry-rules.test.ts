import { afterEach, describe, expect, it } from "vitest";
import { clearCsrfToken, getCsrfToken, setCsrfToken } from "./csrf";
import { ApiError } from "./errors";
import { csrfRetry, DEFAULT_RULES } from "./retry-rules";
import type { HttpRequest } from "./types";

const stale = new ApiError(403, "csrf_failed", "x");
const req = (method: HttpRequest["method"]): HttpRequest => ({
  method,
  path: "/posts",
  options: {},
});

afterEach(() => clearCsrfToken());

describe("csrfRetry", () => {
  it("applies to a write that failed with csrf_failed", () => {
    expect(csrfRetry.applies(stale, req("POST"))).toBe(true);
    expect(csrfRetry.applies(stale, req("DELETE"))).toBe(true);
  });

  it("does not apply to a read", () => {
    expect(csrfRetry.applies(stale, req("GET"))).toBe(false);
  });

  it("does not apply to other errors", () => {
    const other = new ApiError(403, "forbidden", "x");
    expect(csrfRetry.applies(other, req("POST"))).toBe(false);
  });

  it("drops the stored token so the next attempt fetches one", () => {
    setCsrfToken("old");
    csrfRetry.prepare();
    expect(getCsrfToken()).toBeNull();
  });

  it("is the default rule", () => {
    expect(DEFAULT_RULES).toEqual([csrfRetry]);
  });
});
