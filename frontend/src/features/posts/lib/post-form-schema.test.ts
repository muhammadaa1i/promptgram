import { describe, expect, it } from "vitest";
import { postFormSchema } from "./post-form-schema";

const ok = { title: "T", prompt: "P", model: "M", description: "" };
const messageFor = (over: Partial<typeof ok>, field: string) => {
  const res = postFormSchema.safeParse({ ...ok, ...over });
  if (res.success) return null;
  return res.error.issues.find((i) => i.path[0] === field)?.message ?? null;
};

describe("postFormSchema", () => {
  it("accepts the smallest post and empty description", () => {
    expect(postFormSchema.safeParse(ok).success).toBe(true);
  });

  it("keeps the text as typed, spaces and line breaks included", () => {
    const typed = {
      ...ok,
      title: " T ",
      prompt: "  a\n\n  b  ",
      description: " n ",
    };
    expect(postFormSchema.parse(typed)).toEqual(typed);
  });

  it.each(["title", "prompt"] as const)(
    "needs %s, and blanks do not count",
    (field) => {
      expect(messageFor({ [field]: "" }, field)).toMatch(/Enter/);
      expect(messageFor({ [field]: " \n\t " }, field)).toMatch(/Enter/);
    },
  );

  it("lets the model stay empty", () => {
    expect(messageFor({ model: "" }, "model")).toBeNull();
    expect(messageFor({ model: "  " }, "model")).toBeNull();
  });

  it.each([
    ["title", 120],
    ["prompt", 10000],
    ["model", 60],
    ["description", 2000],
  ] as const)("%s allows %i characters and not one more", (field, max) => {
    expect(messageFor({ [field]: "a".repeat(max) }, field)).toBeNull();
    expect(messageFor({ [field]: "a".repeat(max + 1) }, field)).toContain(
      String(max),
    );
  });

  it("counts the trimmed text, like the API", () => {
    const padded = ` ${"a".repeat(120)} `;
    expect(messageFor({ title: padded }, "title")).toBeNull();
  });

  it("counts characters, not UTF-16 units (an emoji is one)", () => {
    expect(messageFor({ model: "😀".repeat(60) }, "model")).toBeNull();
    expect(messageFor({ model: "😀".repeat(61) }, "model")).not.toBeNull();
  });

  it("refuses a NUL character, which the API rejects", () => {
    expect(messageFor({ prompt: "a\u0000b" }, "prompt")).toMatch(/not allowed/);
  });
});
