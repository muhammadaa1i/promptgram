import { describe, expect, it } from "vitest";
import { isRegisterField, registerSchema } from "@/auth/register-schema";

const ok = {
  username: "anna_1",
  email: "anna@example.com",
  password: "12345678",
};
const messages = (v: object) => {
  const r = registerSchema.safeParse({ ...ok, ...v });
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe("registerSchema", () => {
  it("accepts a good form and trims", () => {
    const r = registerSchema.parse({
      ...ok,
      username: " anna ",
      email: " a@b.co ",
    });
    expect(r.username).toBe("anna");
    expect(r.email).toBe("a@b.co");
  });

  it("checks the username", () => {
    expect(messages({ username: "ab" })).toEqual(["Use 3 to 30 characters"]);
    expect(messages({ username: "a".repeat(31) })).toEqual([
      "Use 3 to 30 characters",
    ]);
    expect(messages({ username: "an na" })).toEqual([
      "Letters, digits and _ only",
    ]);
    expect(messages({ username: "a".repeat(30) })).toEqual([]);
  });

  it("checks the email", () => {
    expect(messages({ email: "" })).toContain("Enter your email");
    expect(messages({ email: "nope" })).toEqual(["Enter a valid email"]);
  });

  it("checks the password length, not its content", () => {
    expect(messages({ password: "1234567" })).toEqual([
      "Use 8 to 128 characters",
    ]);
    expect(messages({ password: "x".repeat(129) })).toEqual([
      "Use 8 to 128 characters",
    ]);
    expect(messages({ password: "        " })).toEqual([]);
  });

  it("knows its field names", () => {
    expect(isRegisterField("email")).toBe(true);
    expect(isRegisterField("title")).toBe(false);
    expect(isRegisterField(null)).toBe(false);
  });
});
