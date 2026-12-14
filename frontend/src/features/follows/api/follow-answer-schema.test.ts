import { describe, expect, it } from "vitest";
import { followAnswerSchema } from "./follow-answer-schema";

describe("follow answer schema", () => {
  it("parses the answer", () => {
    const a = { following: true, follower_count: 3 };
    expect(followAnswerSchema.parse(a)).toEqual(a);
  });

  it("refuses a missing flag or a negative count", () => {
    expect(followAnswerSchema.safeParse({ follower_count: 1 }).success).toBe(
      false,
    );
    expect(
      followAnswerSchema.safeParse({ following: true, follower_count: -1 })
        .success,
    ).toBe(false);
  });
});
