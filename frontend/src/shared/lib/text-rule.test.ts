import { describe, expect, it } from "vitest";
import { textRule } from "./text-rule";

const message = (rule: ReturnType<typeof textRule>, value: string) => {
  const result = rule.safeParse(value);
  return result.success ? null : result.error.issues[0]?.message;
};

describe("textRule", () => {
  const required = textRule("a title", 5, true);
  const optional = textRule("notes", 5, false);

  it("accepts text up to the limit, measured trimmed", () => {
    expect(message(required, "abcde")).toBeNull();
    expect(message(required, "  abcde  ")).toBeNull();
  });

  it("asks for text when required and blank", () => {
    expect(message(required, "")).toBe("Enter a title");
    expect(message(required, " \n ")).toBe("Enter a title");
  });

  it("lets an optional text be empty", () => {
    expect(message(optional, "")).toBeNull();
  });

  it("names the range when too long", () => {
    expect(message(required, "abcdef")).toBe("Use 1 to 5 characters");
    expect(message(optional, "abcdef")).toBe("Use up to 5 characters");
  });

  it("counts characters, not UTF-16 units", () => {
    expect(message(required, "😀😀😀😀😀")).toBeNull();
    expect(message(required, "😀😀😀😀😀😀")).toBe("Use 1 to 5 characters");
  });

  it("rejects a NUL character", () => {
    expect(message(required, "a\u0000b")).toBe(
      "This text has a character that is not allowed",
    );
  });
});
