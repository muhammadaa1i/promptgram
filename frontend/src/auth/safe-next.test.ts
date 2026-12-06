import { describe, expect, it } from "vitest";
import { loginPath } from "@/auth/login-path";
import { safeNext } from "@/auth/safe-next";

describe("safeNext", () => {
  it.each([
    "/",
    "/posts/5",
    "/posts/5/edit",
    "/u/anna",
    "/posts/5?x=1#top",
    "/loginx",
  ])("follows %s", (raw) => {
    expect(safeNext(raw)).toBe(raw);
  });

  it.each([
    null,
    undefined,
    "",
    "posts/5",
    "//evil.com",
    "///evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "/\\evil.com",
    "/\t/evil.com",
    "/ /evil.com",
    "/a\nb",
    "/login",
    "/login?next=/x",
    "/register#x",
    "/" + "a".repeat(600),
  ])("falls back to / for %j", (raw) => {
    expect(safeNext(raw)).toBe("/");
  });
});

describe("loginPath", () => {
  it("adds the encoded next", () => {
    expect(loginPath("/posts/5?x=1")).toBe("/login?next=%2Fposts%2F5%3Fx%3D1");
  });

  it("leaves the feed out", () => {
    expect(loginPath("/")).toBe("/login");
  });
});
