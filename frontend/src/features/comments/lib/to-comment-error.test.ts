import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE, NETWORK_MESSAGE } from "@/shared/lib/error-messages";
import { toCommentError } from "./to-comment-error";

describe("toCommentError", () => {
  it("puts a 422 on body under the box", () => {
    const err = new ApiError(422, "validation_error", "Invalid", {
      fields: { body: "Too long" },
    });
    expect(toCommentError(err, 0)).toEqual({
      kind: "field",
      message: "Too long",
    });
  });

  it("puts a 422 on another field above the form", () => {
    const err = new ApiError(422, "validation_error", "Odd", {
      fields: { x: "?" },
    });
    expect(toCommentError(err, 0)).toEqual({ kind: "form", message: "Odd" });
  });

  it("says gone for a 404", () => {
    expect(toCommentError(new ApiError(404, "not_found", "x"), 0)).toEqual({
      kind: "gone",
    });
  });

  it("counts the wait of a 429 down to nothing", () => {
    const err = new ApiError(429, "rate_limited", "x", { retryAfter: 5 });
    expect(toCommentError(err, 5)).toEqual({
      kind: "form",
      message: "Too many comments. Try again in 5 s.",
    });
    expect(toCommentError(err, 0)).toEqual({ kind: "form", message: null });
  });

  it("names a network failure and falls back to the generic text", () => {
    expect(toCommentError(new ApiError(0, "network_error", "x"), 0)).toEqual({
      kind: "form",
      message: NETWORK_MESSAGE,
    });
    expect(toCommentError(new ApiError(500, "internal_error", "x"), 0)).toEqual(
      { kind: "form", message: GENERIC_MESSAGE },
    );
    expect(toCommentError(new Error("x"), 0)).toEqual({
      kind: "form",
      message: GENERIC_MESSAGE,
    });
  });
});
