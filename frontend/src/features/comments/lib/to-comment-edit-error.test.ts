import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE, NETWORK_MESSAGE } from "@/shared/lib/error-messages";
import {
  FORBIDDEN_MESSAGE,
  GONE_MESSAGE,
  toCommentEditError,
} from "./to-comment-edit-error";

describe("toCommentEditError", () => {
  it("puts a validation error on body under the box", () => {
    const err = new ApiError(400, "validation_error", "Invalid", {
      fields: { body: "Too long" },
    });
    expect(toCommentEditError(err, 0)).toEqual({
      kind: "field",
      message: "Too long",
    });
  });

  it("puts a validation error on another field above the box", () => {
    const err = new ApiError(422, "validation_error", "Odd", {
      fields: { x: "?" },
    });
    expect(toCommentEditError(err, 0)).toEqual({
      kind: "form",
      message: "Odd",
    });
  });

  it("calls a 403 stale: not the author", () => {
    const err = new ApiError(403, "forbidden", "no");
    expect(toCommentEditError(err, 0)).toEqual({
      kind: "stale",
      message: FORBIDDEN_MESSAGE,
    });
  });

  it("does not call a CSRF 403 stale", () => {
    const err = new ApiError(403, "csrf_failed", "token");
    expect(toCommentEditError(err, 0)).toEqual({
      kind: "form",
      message: GENERIC_MESSAGE,
    });
  });

  it("calls a 404 stale: the comment is gone", () => {
    expect(toCommentEditError(new ApiError(404, "not_found", "x"), 0)).toEqual({
      kind: "stale",
      message: GONE_MESSAGE,
    });
  });

  it("counts the wait of a 429 down to nothing", () => {
    const err = new ApiError(429, "rate_limited", "slow");
    expect(toCommentEditError(err, 5)).toEqual({
      kind: "form",
      message: "Too many edits. Try again in 5 s.",
    });
    expect(toCommentEditError(err, 0)).toEqual({ kind: "form", message: null });
  });

  it("says the network is down", () => {
    const err = new ApiError(0, "network_error", "x");
    expect(toCommentEditError(err, 0)).toEqual({
      kind: "form",
      message: NETWORK_MESSAGE,
    });
  });

  it("says something went wrong for anything else", () => {
    expect(toCommentEditError(new Error("boom"), 0)).toEqual({
      kind: "form",
      message: GENERIC_MESSAGE,
    });
    expect(
      toCommentEditError(new ApiError(500, "internal_error", "x"), 0),
    ).toEqual({ kind: "form", message: GENERIC_MESSAGE });
  });
});
