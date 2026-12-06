import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { deleteMessage } from "./delete-message";

describe("deleteMessage", () => {
  it("says it is not yours on a 403", () => {
    const err = new ApiError(403, "forbidden", "x");
    expect(deleteMessage(err, "post", "posts")).toBe(
      "You can only delete your own posts.",
    );
    expect(deleteMessage(err, "file", "files")).toBe(
      "You can only delete your own files.",
    );
  });

  it("says it failed for anything else", () => {
    expect(
      deleteMessage(new ApiError(500, "internal_error", "x"), "comment", "x"),
    ).toBe("Could not delete the comment. Try again.");
    expect(deleteMessage(new Error("boom"), "file", "files")).toBe(
      "Could not delete the file. Try again.",
    );
  });
});
