import { describe, expect, it } from "vitest";
import { parsePostId, parseUsername } from "@/lib/route-params";

describe("parsePostId", () => {
  it.each(["1", "42", "2147483647"])("accepts %s", (raw) => {
    expect(parsePostId(raw)).toBe(Number(raw));
  });

  it.each([
    undefined,
    "",
    "0",
    "007",
    "-1",
    "1.5",
    "1e3",
    "abc",
    " 1",
    "2147483648",
    "99999999999999999999",
  ])("rejects %s", (raw) => {
    expect(parsePostId(raw)).toBeNull();
  });
});

describe("parseUsername", () => {
  it.each(["abc", "Anna_01", "a".repeat(30)])("accepts %s", (raw) => {
    expect(parseUsername(raw)).toBe(raw);
  });

  it.each([undefined, "", "ab", "a".repeat(31), "bad-name", "a b", "anna!"])(
    "rejects %s",
    (raw) => {
      expect(parseUsername(raw)).toBeNull();
    },
  );
});
