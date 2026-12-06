import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./errors";
import {
  isSessionLost,
  notifyIfSessionLost,
  setUnauthorizedHandler,
} from "./unauthorized";

const unauthorized = new ApiError(401, "unauthorized", "x");

afterEach(() => setUnauthorizedHandler(null));

describe("isSessionLost", () => {
  it("is true for a 401 on any path but /auth/me", () => {
    expect(isSessionLost("/posts", unauthorized)).toBe(true);
    expect(isSessionLost("/posts/3", unauthorized)).toBe(true);
  });

  it("is false on /auth/me (that 401 means visitor)", () => {
    expect(isSessionLost("/auth/me", unauthorized)).toBe(false);
  });

  it("is false for a bad login and for other errors", () => {
    const bad = new ApiError(401, "invalid_credentials", "x");
    expect(isSessionLost("/auth/login", bad)).toBe(false);
    expect(isSessionLost("/posts", new ApiError(403, "forbidden", "x"))).toBe(
      false,
    );
    expect(
      isSessionLost("/posts", new ApiError(500, "internal_error", "x")),
    ).toBe(false);
  });
});

describe("notifyIfSessionLost", () => {
  it("calls the registered handler once for a lost session", () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    notifyIfSessionLost("/posts", unauthorized);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("does not call it for /auth/me", () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    notifyIfSessionLost("/auth/me", unauthorized);
    expect(handler).not.toHaveBeenCalled();
  });

  it("is safe with no handler", () => {
    expect(() => notifyIfSessionLost("/posts", unauthorized)).not.toThrow();
  });

  it("calls the newest handler, and none after it is unset", () => {
    const first = vi.fn();
    const second = vi.fn();
    setUnauthorizedHandler(first);
    setUnauthorizedHandler(second);
    notifyIfSessionLost("/posts", unauthorized);
    setUnauthorizedHandler(null);
    notifyIfSessionLost("/posts", unauthorized);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
