import { describe, expect, it } from "vitest";
import { isSessionEnded, SESSION_ENDED_STATE } from "@/auth/session-ended";

describe("isSessionEnded", () => {
  it("is true for the state the watcher sets", () => {
    expect(isSessionEnded(SESSION_ENDED_STATE)).toBe(true);
  });

  it.each([null, undefined, "x", 1, {}, { sessionEnded: "yes" }])(
    "is false for %j",
    (state) => {
      expect(isSessionEnded(state)).toBe(false);
    },
  );
});
