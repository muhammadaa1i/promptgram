import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { deleteCommentMessage } from "./comment-message";

describe("deleteCommentMessage", () => {
  it("says only your own comments for a 403", () => {
    const err = new ApiError(403, "forbidden", "x");
    expect(deleteCommentMessage(err)).toBe(
      "You can only delete your own comments.",
    );
  });

  it("asks to try again otherwise", () => {
    const text = "Could not delete the comment. Try again.";
    expect(deleteCommentMessage(new ApiError(500, "internal_error", "x"))).toBe(
      text,
    );
    expect(deleteCommentMessage(new Error("x"))).toBe(text);
  });
});
