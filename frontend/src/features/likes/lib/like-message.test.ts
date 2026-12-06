import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { GENERIC_MESSAGE } from "@/shared/lib/error-messages";
import {
  LIKE_FAILED_MESSAGE,
  LIKE_GONE_MESSAGE,
  likeMessage,
} from "./like-message";

describe("likeMessage", () => {
  it("says a deleted post is gone", () => {
    const error = new ApiError(404, "not_found", "x");
    expect(likeMessage(error)).toBe(LIKE_GONE_MESSAGE);
  });

  it("says the like was not saved for a server or network failure", () => {
    expect(likeMessage(new ApiError(500, "internal_error", "x"))).toBe(
      LIKE_FAILED_MESSAGE,
    );
    expect(likeMessage(new ApiError(503, "db_unavailable", "x"))).toBe(
      LIKE_FAILED_MESSAGE,
    );
    expect(likeMessage(new ApiError(0, "network_error", "x"))).toBe(
      LIKE_FAILED_MESSAGE,
    );
  });

  it("falls back to the generic text", () => {
    expect(likeMessage(new ApiError(403, "forbidden", "x"))).toBe(
      GENERIC_MESSAGE,
    );
    expect(likeMessage(new Error("x"))).toBe(GENERIC_MESSAGE);
    expect(likeMessage("x")).toBe(GENERIC_MESSAGE);
  });
});
