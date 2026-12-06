import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { toPostError } from "./to-post-error";

const api = (
  status: number,
  code: ConstructorParameters<typeof ApiError>[1],
  field: string | null = null,
) =>
  new ApiError(status, code, "server text", {
    fields: field === null ? {} : { [field]: "field text" },
  });

describe("toPostError", () => {
  it("puts a 422 under the input it names", () => {
    expect(toPostError(api(422, "validation_error", "title"), 0)).toEqual({
      kind: "fields",
      errors: [{ field: "title", message: "field text" }],
    });
  });

  it("puts a 422 on several inputs under each of them", () => {
    const err = new ApiError(422, "validation_error", "Invalid", {
      fields: { prompt: "too short", title: "is required" },
    });
    expect(toPostError(err, 0)).toEqual({
      kind: "fields",
      errors: [
        { field: "prompt", message: "too short" },
        { field: "title", message: "is required" },
      ],
    });
  });

  it("shows a 422 about an unknown field above the form", () => {
    expect(toPostError(api(422, "validation_error", "cursor"), 0)).toEqual({
      kind: "form",
      message: "server text",
    });
  });

  it("tells a 403 and a 404 apart from other errors", () => {
    expect(toPostError(api(403, "forbidden"), 0)).toEqual({
      kind: "forbidden",
    });
    expect(toPostError(api(404, "not_found"), 0)).toEqual({ kind: "gone" });
  });

  it("counts the wait of a 429, and shows nothing when it is over", () => {
    const err = api(429, "rate_limited");
    expect(toPostError(err, 12)).toEqual({
      kind: "form",
      message: "Too many requests. Try again in 12 s.",
    });
    expect(toPostError(err, 0)).toEqual({ kind: "form", message: null });
  });

  it("names a network failure and hides the rest", () => {
    expect(toPostError(api(0, "network_error"), 0)).toEqual({
      kind: "form",
      message: "Cannot reach the server. Try again.",
    });
    expect(toPostError(api(500, "internal_error"), 0)).toEqual({
      kind: "form",
      message: "Something went wrong. Try again.",
    });
    expect(toPostError(new Error("x"), 0)).toEqual({
      kind: "form",
      message: "Something went wrong. Try again.",
    });
  });
});
